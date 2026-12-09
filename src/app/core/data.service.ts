import { Injectable, WritableSignal, computed, inject, signal } from '@angular/core';
import { Bloqueo, Celda, EstadoIncidencia, EstadoRecinto, Evento, Incidencia, Recinto, Reserva, Taller } from '../shared/models';
import { LIMITE_HORAS_SEMANA, RECINTOS, TALLERES, generarBloqueos, generarEventos, generarIncidencias, generarReservas } from '../shared/mock-data';
import { ApiService, ErrorApi } from './api.service';
import { HORAS, hoyIso, iso, lunesDe, desdeIso, sumarDias, yaPaso } from './fechas';
import { SessionService } from './session.service';
import { ToastService } from './toast.service';

/** Formas en que la API devuelve los datos (se normalizan a los modelos del frontend). */
type ReservaApi = Omit<Reserva, 'motivo'> & { motivo: string | null };
type IncidenciaApi = Omit<Incidencia, 'evidencia' | 'categoria' | 'prioridad' | 'confianza'> & {
  evidencia: string | null;
  categoria: Incidencia['categoria'] | null;
  prioridad: Incidencia['prioridad'] | null;
  confianza: number | null;
};
type TallerApi = Omit<Taller, 'secciones'> & { inscrito: string | null; secciones: Taller['secciones'] };
type EventoApi = Evento & { meInteresa: boolean };
type OcupacionApi = { bloques: Array<Pick<Reserva, 'id' | 'recintoId' | 'fecha' | 'hora' | 'estado'>>; ultimoCorrelativo: number };

/**
 * Estado de la aplicacion en signals.
 *
 * Los datos se cargan desde la API NestJS despues del login. Las acciones se envian al servidor:
 * reservar y reportar esperan su respuesta (ID real); el resto se aplica en pantalla y se confirma
 * en el servidor. Si el servidor rechaza algo, se muestra su mensaje y se recargan los datos reales.
 * Solo en las pruebas unitarias (environment sin apiUrl) se usan los datos de ejemplo en memoria.
 */
@Injectable({ providedIn: 'root' })
export class DataService {
  private session = inject(SessionService);
  private api = inject(ApiService);
  private toast = inject(ToastService);

  readonly modoApi = this.api.activa;
  /** true mientras se descargan los datos desde la API. */
  readonly cargando = signal(false);

  readonly recintos = signal<Recinto[]>(this.modoApi ? [] : structuredClone(RECINTOS));
  readonly talleres = signal<Taller[]>(this.modoApi ? [] : structuredClone(TALLERES));
  readonly reservas = signal<Reserva[]>(this.modoApi ? [] : generarReservas());
  readonly bloqueos = signal<Bloqueo[]>(this.modoApi ? [] : generarBloqueos());
  readonly incidencias = signal<Incidencia[]>(this.modoApi ? [] : generarIncidencias());
  readonly eventos = signal<Evento[]>(this.modoApi ? [] : generarEventos());
  readonly misTalleres = signal<Array<{ tallerId: number; seccionId: string }>>([]);
  readonly interesEventos = signal<number[]>([]);

  readonly limiteSemanal = LIMITE_HORAS_SEMANA;

  /** Ultimo correlativo DAE emitido por el servidor (para mostrar el ID de la proxima solicitud). */
  private ultimoCorrelativo = 0;

  constructor() {
    if (this.modoApi && this.session.token()) void this.cargar();
  }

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

  // ---------------------------------------------------------------- API

  /** Descarga todos los datos que el usuario conectado puede ver. */
  async cargar(): Promise<void> {
    if (!this.modoApi) return;
    const esAdmin = this.session.usuario()?.rol === 'admin';
    this.cargando.set(true);
    try {
      const [recintos, bloqueos, reservas, ocupacion, talleres, incidencias, eventos] = await Promise.all([
        this.api.get<Recinto[]>('recintos'),
        this.api.get<Bloqueo[]>('bloqueos'),
        this.api.get<ReservaApi[]>('reservas'),
        esAdmin ? Promise.resolve(null) : this.api.get<OcupacionApi>('reservas/ocupacion'),
        this.api.get<TallerApi[]>('talleres'),
        this.api.get<IncidenciaApi[]>('incidencias'),
        this.api.get<EventoApi[]>('eventos'),
      ]);
      const propias = reservas.map(normalizarReserva);
      // El estudiante solo recibe sus reservas; los bloques de otros llegan anonimos para pintar la grilla
      const ajenas: Reserva[] = (ocupacion?.bloques ?? [])
        .filter((b) => !propias.some((p) => p.id === b.id))
        .map((b) => ({ ...b, alumno: '', rut: '' }));
      this.ultimoCorrelativo = ocupacion?.ultimoCorrelativo ?? 0;

      this.recintos.set(recintos);
      this.bloqueos.set(bloqueos.map(({ recintoId, fecha, hora }) => ({ recintoId, fecha, hora })));
      this.reservas.set([...propias, ...ajenas]);
      this.talleres.set(talleres.map(normalizarTaller));
      this.misTalleres.set(talleres.filter((t) => t.inscrito).map((t) => ({ tallerId: t.id, seccionId: t.inscrito! })));
      this.incidencias.set(incidencias.map(normalizarIncidencia));
      this.eventos.set(eventos.map(({ meInteresa, ...e }) => e as Evento));
      this.interesEventos.set(eventos.filter((e) => e.meInteresa).map((e) => e.id));
    } catch (e) {
      this.falla(e);
    } finally {
      this.cargando.set(false);
    }
  }

  /** Envia una accion al servidor; si falla, avisa y vuelve a los datos reales. */
  private sincronizar<T>(peticion: () => Promise<T>, alConfirmar?: (respuesta: T) => void) {
    if (!this.modoApi) return;
    peticion()
      .then((r) => alConfirmar?.(r))
      .catch((e) => {
        this.falla(e);
        void this.cargar();
      });
  }

  private falla(e: unknown) {
    const err = ErrorApi.desde(e);
    if (err.status === 401) {
      this.session.cerrar();
      this.toast.mostrar('Tu sesion expiro. Vuelve a ingresar', 'error');
      location.assign('/');
      return;
    }
    this.toast.mostrar(err.message, 'error');
  }

  // ---------------------------------------------------------------- consultas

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

  // ---------------------------------------------------------------- acciones

  /**
   * Solicita una reserva y espera la respuesta del servidor (ID real y reglas RF-05 validadas alla).
   * Si el servidor la rechaza, recarga los datos y lanza un ErrorApi con su mensaje.
   */
  async solicitarReserva(recintoId: number, fecha: string, hora: number): Promise<Reserva> {
    if (!this.modoApi) return this.crearReserva(recintoId, fecha, hora);
    try {
      const r = normalizarReserva(await this.api.post<ReservaApi>('reservas', { recintoId, fecha, hora }));
      this.ultimoCorrelativo = Math.max(this.ultimoCorrelativo, Number(r.id.split('-')[1]) || 0);
      this.reservas.update((l) => [r, ...l.filter((x) => x.id !== r.id)]);
      return r;
    } catch (e) {
      void this.cargar();
      throw ErrorApi.desde(e);
    }
  }

  /** Reporta una incidencia y espera al servidor, que la clasifica con IA y asigna el ID. */
  async reportarIncidencia(
    datos: { recintoId: number; descripcion: string; fecha: string; evidencia?: string } & Pick<Incidencia, 'categoria' | 'prioridad' | 'confianza'>,
  ): Promise<Incidencia> {
    if (!this.modoApi) return this.crearIncidencia(datos);
    const { recintoId, descripcion, fecha, evidencia } = datos;
    const inc = normalizarIncidencia(await this.api.post<IncidenciaApi>('incidencias', { recintoId, descripcion, fecha, evidencia }));
    this.incidencias.update((l) => [inc, ...l]);
    return inc;
  }

  /** Version inmediata (optimista) usada por el asistente conversacional. */
  crearReserva(recintoId: number, fecha: string, hora: number): Reserva {
    const u = this.session.usuario()!;
    const id = this.siguienteId('DAE', this.reservas().map((r) => r.id), this.ultimoCorrelativo);
    const reserva: Reserva = { id, alumno: u.nombre, rut: u.rut, recintoId, fecha, hora, estado: 'Pendiente' };
    this.reservas.update((l) => [reserva, ...l]);
    this.sincronizar(
      () => this.api.post<ReservaApi>('reservas', { recintoId, fecha, hora }),
      (r) => {
        this.ultimoCorrelativo = Math.max(this.ultimoCorrelativo, Number(r.id.split('-')[1]) || 0);
        this.reemplazar(this.reservas, id, normalizarReserva(r));
        if (r.id !== id) this.toast.mostrar(`Tu solicitud quedo registrada como ${r.id}`, 'info');
      },
    );
    return reserva;
  }

  cambiarEstadoReserva(id: string, estado: Reserva['estado'], motivo?: string) {
    this.reservas.update((l) => l.map((r) => (r.id === id ? { ...r, estado, motivo: motivo ?? r.motivo } : r)));
    const esAdmin = this.session.usuario()?.rol === 'admin';
    const ruta =
      estado === 'Confirmada' ? 'aprobar' : estado === 'Pendiente' ? 'reactivar' : esAdmin ? 'rechazar' : 'cancelar';
    this.sincronizar(
      () => this.api.patch<ReservaApi>(`reservas/${id}/${ruta}`, motivo ? { motivo } : {}),
      (r) => this.reemplazar(this.reservas, id, normalizarReserva(r)),
    );
  }

  guardarRecinto(datos: Omit<Recinto, 'id'> & { id?: number }) {
    const { id: idExistente, nombre, tipo, deportes, capacidad, estado, img, ubicacion } = datos;
    const cuerpo = { nombre, tipo, deportes, capacidad, estado, img, ubicacion };
    let id = idExistente;
    if (idExistente) {
      this.recintos.update((l) => l.map((r) => (r.id === idExistente ? ({ ...r, ...datos } as Recinto) : r)));
    } else {
      id = Math.max(0, ...this.recintos().map((r) => r.id)) + 1;
      this.recintos.update((l) => [...l, { ...datos, id } as Recinto]);
    }
    this.sincronizar(
      () => (idExistente ? this.api.patch<Recinto>(`recintos/${idExistente}`, cuerpo) : this.api.post<Recinto>('recintos', cuerpo)),
      (r) => this.recintos.update((l) => l.map((x) => (x.id === id ? r : x))),
    );
  }

  cambiarEstadoRecinto(id: number, estado: EstadoRecinto) {
    this.recintos.update((l) => l.map((r) => (r.id === id ? { ...r, estado } : r)));
    this.sincronizar(() => this.api.patch<Recinto>(`recintos/${id}/estado`, { estado }));
  }

  guardarTaller(taller: Taller) {
    const existe = this.talleres().some((t) => t.id === taller.id);
    if (existe) {
      this.talleres.update((l) => l.map((t) => (t.id === taller.id ? taller : t)));
    } else {
      this.talleres.update((l) => [...l, taller]);
    }
    const { nombre, deporte, jornada, recintoId, profesor } = taller;
    const cuerpo = { nombre, deporte, jornada, recintoId, profesor, secciones: taller.secciones.map(({ id, dias, hora, cupos }) => ({ id, dias, hora, cupos })) };
    this.sincronizar(
      () => (existe ? this.api.put<TallerApi>(`talleres/${taller.id}`, cuerpo) : this.api.post<TallerApi>('talleres', cuerpo)),
      (t) => this.talleres.update((l) => l.map((x) => (x.id === taller.id ? normalizarTaller(t) : x))),
    );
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
    this.sincronizar(
      () => this.api.post<TallerApi>(`talleres/${tallerId}/inscripcion`, { seccion: seccionId }),
      (t) => this.talleres.update((l) => l.map((x) => (x.id === tallerId ? normalizarTaller(t) : x))),
    );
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
    // El servidor vuelve a clasificar la incidencia con el mismo modelo de IA
    this.sincronizar(
      () => this.api.post<IncidenciaApi>('incidencias', { recintoId: datos.recintoId, descripcion: datos.descripcion, fecha: datos.fecha, evidencia: datos.evidencia }),
      (r) => {
        this.reemplazar(this.incidencias, inc.id, normalizarIncidencia(r));
        if (r.id !== inc.id) this.toast.mostrar(`Tu reporte quedo registrado como ${r.id}`, 'info');
      },
    );
    return inc;
  }

  cambiarEstadoIncidencia(id: string, estado: EstadoIncidencia, comentario: string) {
    const ahora = new Date();
    const fecha = `${iso(ahora)}T${`${ahora.getHours()}`.padStart(2, '0')}:${`${ahora.getMinutes()}`.padStart(2, '0')}`;
    this.incidencias.update((l) =>
      l.map((i) => (i.id === id ? { ...i, estado, historial: [...i.historial, { fecha, estado, comentario: comentario || 'Cambio de estado' }] } : i)),
    );
    this.sincronizar(
      () => this.api.patch<IncidenciaApi>(`incidencias/${id}/estado`, { estado, comentario: comentario || undefined }),
      (r) => this.reemplazar(this.incidencias, id, normalizarIncidencia(r)),
    );
  }

  toggleInteres(id: number) {
    this.interesEventos.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
    this.sincronizar(() => this.api.post(`eventos/${id}/interes`));
  }

  private reemplazar<T extends { id: string }>(lista: WritableSignal<T[]>, idLocal: string, nuevo: T) {
    lista.update((l) => l.map((x) => (x.id === idLocal ? nuevo : x)));
  }

  private siguienteId(prefijo: string, ids: string[], minimo = 0): string {
    const max = Math.max(minimo, ...ids.map((x) => Number(x.split('-')[1]) || 0));
    return `${prefijo}-${`${max + 1}`.padStart(3, '0')}`;
  }
}

function normalizarReserva(r: ReservaApi): Reserva {
  const { id, alumno, rut, recintoId, fecha, hora, estado, motivo } = r;
  return { id, alumno, rut, recintoId, fecha, hora, estado, motivo: motivo ?? undefined };
}

function normalizarIncidencia(i: IncidenciaApi): Incidencia {
  const { id, alumno, recintoId, descripcion, fecha, estado, historial } = i;
  return {
    id, alumno, recintoId, descripcion, fecha, estado, historial,
    evidencia: i.evidencia ?? undefined,
    categoria: i.categoria ?? undefined,
    prioridad: i.prioridad ?? undefined,
    confianza: i.confianza ?? undefined,
  };
}

function normalizarTaller(t: TallerApi): Taller {
  const { id, nombre, deporte, jornada, recintoId, profesor, alumnos } = t;
  return { id, nombre, deporte, jornada, recintoId, profesor, alumnos: alumnos ?? [], secciones: t.secciones.map(({ id, dias, hora, cupos, inscritos }) => ({ id, dias, hora, cupos, inscritos })) };
}
