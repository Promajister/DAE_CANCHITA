import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../../core/data.service';
import { SessionService } from '../../../core/session.service';
import { ToastService } from '../../../core/toast.service';
import { Taller } from '../../../shared/models';
import { Badge } from '../../../shared/badge/badge';
import { Icon } from '../../../shared/icon/icon';

@Component({
  selector: 'app-estudiante-talleres',
  imports: [FormsModule, Badge, Icon],
  templateUrl: './talleres.html',
  styleUrl: './talleres.scss',
})
export class EstudianteTalleres {
  data = inject(DataService);
  private session = inject(SessionService);
  private toast = inject(ToastService);
  private formRef = viewChild<ElementRef<HTMLElement>>('formulario');

  nombre = this.session.usuario()?.nombre ?? '';
  correo = this.session.usuario()?.correo ?? '';
  tallerId = signal<number | null>(null);
  seccionId = signal<string>('');
  enviado = signal(false);

  talleres = this.data.talleres;
  libres = (t: Taller) => t.secciones.reduce((s, x) => s + x.cupos - x.inscritos, 0);
  inscrito = (t: Taller) => this.data.misTalleres().some((m) => m.tallerId === t.id);

  taller = computed(() => this.talleres().find((t) => t.id === this.tallerId()) ?? null);
  secciones = computed(() => this.taller()?.secciones ?? []);

  misTalleres = computed(() =>
    this.data.misTalleres().map((m) => {
      const t = this.talleres().find((x) => x.id === m.tallerId)!;
      return { taller: t, seccion: t.secciones.find((s) => s.id === m.seccionId)! };
    }),
  );

  errores() {
    return {
      nombre: !this.nombre.trim() ? 'Ingresa tu nombre' : '',
      correo: !/^[^\s@]+@(campus\.cl|alumnos\.uta\.cl)$/i.test(this.correo.trim()) ? 'Usa tu correo institucional (@campus.cl)' : '',
      taller: !this.tallerId() ? 'Selecciona un taller' : '',
      seccion: !this.seccionId() ? 'Selecciona un horario' : '',
    };
  }

  elegirTaller(id: number | null) {
    this.tallerId.set(id ? Number(id) : null);
    const disponibles = this.secciones().filter((s) => s.inscritos < s.cupos);
    this.seccionId.set(disponibles.length === 1 ? disponibles[0].id : '');
  }

  desdeTarjeta(t: Taller) {
    this.elegirTaller(t.id);
    this.formRef()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  enviar() {
    this.enviado.set(true);
    const e = this.errores();
    if (e.nombre || e.correo || e.taller || e.seccion) return;
    const t = this.taller()!;
    if (this.inscrito(t)) {
      this.toast.mostrar(`Ya estas inscrito en ${t.nombre}`, 'error');
      return;
    }
    this.data.inscribir(t.id, this.seccionId(), this.nombre.trim());
    this.toast.mostrar(`Inscripcion a ${t.nombre} enviada`);
    this.limpiar();
  }

  limpiar() {
    this.tallerId.set(null);
    this.seccionId.set('');
    this.enviado.set(false);
  }
}
