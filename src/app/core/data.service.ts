import { Injectable, computed, inject, signal } from '@angular/core';
import { Bloqueo, Celda, EstadoIncidencia, EstadoRecinto, Evento, Incidencia, Recinto, Reserva, Taller } from '../shared/models';
import { LIMITE_HORAS_SEMANA, RECINTOS, TALLERES, generarBloqueos, generarEventos, generarIncidencias, generarReservas } from '../shared/mock-data';
import { HORAS, hoyIso, iso, lunesDe, desdeIso, sumarDias, yaPaso } from './fechas';
import { SessionService } from './session.service';

@Injectable({ providedIn: 'root' })
export class DataService {
  private session = inject(SessionService);

  readonly recintos = signal<Recinto[]>(structuredClone(RECINTOS));
  readonly talleres = signal<Taller[]>(structuredClone(TALLERES));
  readonly reservas = signal<Reserva[]>(generarReservas());
  readonly bloqueos = signal<Bloqueo[]>(generarBloqueos());
  readonly incidencias = signal<Incidencia[]>(generarIncidencias());
  readonly eventos = signal<Evento[]>(generarEventos());
  readonly misTalleres = signal<Array<{ tallerId: number; seccionId: string }>>([]);
  readonly interesEventos = signal<number[]>([]);

  readonly limiteSemanal = LIMITE_HORAS_SEMANA;

  readonly misReservas = computed(() => {
    const rut = this.session.usuario()?.rut;
    return this.reservas()
      .filter((r) => r.rut === rut)
      .sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora));
  });

  readonly proximaReserva = computed(() =>
    this.misReservas()
      .filter((r) => (r.estado === 'Confirmada' || r.estado === 'Pendiente') && !yaPaso(r.fecha, r.hora))
      .sort((a, b) => (a.fecha + `${a.hora}`.padStart(2, '0')).localeCompare(b.fecha + `${b.hora}`.padStart(2, '0')))[0],
  );

  readonly misIncidencias = computed(() => {
    const nombre = this.session.usuario()?.nombre;
    return this.incidencias()
      .filter((i) => i.alumno === nombre)
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  });

  recinto(id: number): Recinto | undefined {
    return this.recintos().find((r) => r.id === id);
  }

  nombreRecinto(id: number): string {
    return this.recinto(id)?.nombre ?? 'Recinto';
  }

  horasUsadasSemana(fecha: string = hoyIso()): number {
    const lunes = iso(lunesDe(desdeIso(fecha)));
    const domingo = iso(sumarDias(desdeIso(lunes), 6));
    return this.misReservas().filter(
      (r) => (r.estado === 'Confirmada' || r.estado === 'Pendiente' || r.estado === 'Finalizada') && r.fecha >= lunes && r.fecha <= domingo,
    ).length;
  }

  grilla(recintoId: number, lunes: Date): Celda[][] {
    const rut = this.session.usuario()?.rut;
    const recinto = this.recinto(recintoId);
    const activas = this.reservas().filter((r) => r.recintoId === recintoId && r.estado !== 'Cancelada');
    const bloqueos = this.bloqueos().filter((b) => b.recintoId === recintoId);
    return HORAS.map((h) =>
      Array.from({ length: 7 }, (_, d) => {
        const fecha = iso(sumarDias(lunes, d));
        const reserva = activas.find((r) => r.fecha === fecha && r.hora === h);
        if (reserva && reserva.rut === rut) return { fecha, hora: h, estado: 'mireserva', reserva } as Celda;
        if (recinto?.estado !== 'Disponible' || bloqueos.some((b) => b.fecha === fecha && b.hora === h)) return { fecha, hora: h, estado: 'mantenimiento' } as Celda;
        if (reserva) return { fecha, hora: h, estado: yaPaso(fecha, h) ? 'pasado' : 'reservado' } as Celda;
        if (yaPaso(fecha, h)) return { fecha, hora: h, estado: 'pasado' } as Celda;
        return { fecha, hora: h, estado: 'libre' } as Celda;
      }),
    );
  }

  crearReserva(recintoId: number, fecha: string, hora: number): Reserva {
    const u = this.session.usuario()!;
    const reserva: Reserva = { id: this.siguienteId('DAE', this.reservas().map((r) => r.id)), alumno: u.nombre, rut: u.rut, recintoId, fecha, hora, estado: 'Pendiente' };
    this.reservas.update((l) => [reserva, ...l]);
    return reserva;
  }

  cambiarEstadoReserva(id: string, estado: Reserva['estado'], motivo?: string) {
    this.reservas.update((l) => l.map((r) => (r.id === id ? { ...r, estado, motivo: motivo ?? r.motivo } : r)));
  }

  guardarRecinto(datos: Omit<Recinto, 'id'> & { id?: number }) {
    if (datos.id) {
      this.recintos.update((l) => l.map((r) => (r.id === datos.id ? ({ ...r, ...datos } as Recinto) : r)));
    } else {
      const id = Math.max(...this.recintos().map((r) => r.id)) + 1;
      this.recintos.update((l) => [...l, { ...datos, id } as Recinto]);
    }
  }

  cambiarEstadoRecinto(id: number, estado: EstadoRecinto) {
    this.recintos.update((l) => l.map((r) => (r.id === id ? { ...r, estado } : r)));
  }

  guardarTaller(taller: Taller) {
    if (this.talleres().some((t) => t.id === taller.id)) {
      this.talleres.update((l) => l.map((t) => (t.id === taller.id ? taller : t)));
    } else {
      this.talleres.update((l) => [...l, taller]);
    }
  }

  inscribir(tallerId: number, seccionId: string, nombre: string) {
    this.talleres.update((l) =>
      l.map((t) =>
        t.id === tallerId
          ? { ...t, alumnos: [...t.alumnos, nombre], secciones: t.secciones.map((s) => (s.id === seccionId ? { ...s, inscritos: s.inscritos + 1 } : s)) }
          : t,
      ),
    );
    this.misTalleres.update((l) => [...l, { tallerId, seccionId }]);
  }

  crearIncidencia(datos: { recintoId: number; descripcion: string; fecha: string; evidencia?: string } & Pick<Incidencia, 'categoria' | 'prioridad' | 'confianza'>): Incidencia {
    const u = this.session.usuario()!;
    const inc: Incidencia = {
      id: this.siguienteId('INC', this.incidencias().map((i) => i.id)),
      alumno: u.nombre,
      recintoId: datos.recintoId,
      descripcion: datos.descripcion,
      fecha: datos.fecha,
      estado: 'Pendiente',
      evidencia: datos.evidencia,
      historial: [{ fecha: datos.fecha, estado: 'Pendiente', comentario: 'Reporte recibido' }],
      categoria: datos.categoria,
      prioridad: datos.prioridad,
      confianza: datos.confianza,
    };
    this.incidencias.update((l) => [inc, ...l]);
    return inc;
  }

  cambiarEstadoIncidencia(id: string, estado: EstadoIncidencia, comentario: string) {
    const ahora = new Date();
    const fecha = `${iso(ahora)}T${`${ahora.getHours()}`.padStart(2, '0')}:${`${ahora.getMinutes()}`.padStart(2, '0')}`;
    this.incidencias.update((l) =>
      l.map((i) => (i.id === id ? { ...i, estado, historial: [...i.historial, { fecha, estado, comentario: comentario || 'Cambio de estado' }] } : i)),
    );
  }

  toggleInteres(id: number) {
    this.interesEventos.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  }

  private siguienteId(prefijo: string, ids: string[]): string {
    const max = Math.max(0, ...ids.map((x) => Number(x.split('-')[1]) || 0));
    return `${prefijo}-${`${max + 1}`.padStart(3, '0')}`;
  }
}
