import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../../core/data.service';
import { ToastService } from '../../../core/toast.service';
import { Deporte, Seccion, Taller } from '../../../shared/models';
import { StatCard } from '../../../shared/stat-card/stat-card';
import { Badge } from '../../../shared/badge/badge';
import { Modal } from '../../../shared/modal/modal';
import { Icon } from '../../../shared/icon/icon';

@Component({
  selector: 'app-admin-talleres',
  imports: [FormsModule, StatCard, Badge, Modal, Icon],
  templateUrl: './talleres.html',
  styleUrl: './talleres.scss',
})
export class AdminTalleres {
  data = inject(DataService);
  private toast = inject(ToastService);

  deportes: Deporte[] = ['Futbol', 'Handball', 'Tenis', 'Baloncesto', 'Voleibol', 'Yoga', 'Crossfit', 'Gimnasia'];
  jornadas = ['Manana', 'Tarde', 'Noche', 'Manana y Tarde'];

  talleres = this.data.talleres;
  cupos = (t: Taller) => t.secciones.reduce((s, x) => s + x.cupos, 0);
  inscritos = (t: Taller) => t.secciones.reduce((s, x) => s + x.inscritos, 0);
  pct = (t: Taller) => Math.round((this.inscritos(t) / this.cupos(t)) * 100);
  lleno = (t: Taller) => this.inscritos(t) >= this.cupos(t);

  totalInscritos = computed(() => this.talleres().reduce((s, t) => s + this.inscritos(t), 0));
  cuposLibres = computed(() => this.talleres().reduce((s, t) => s + this.cupos(t) - this.inscritos(t), 0));
  completos = computed(() => this.talleres().filter((t) => this.lleno(t)).length);

  lista = signal<Taller | null>(null);
  filtroLista = signal('');
  alumnosFiltrados = computed(() => {
    const q = this.filtroLista().toLowerCase();
    return (this.lista()?.alumnos ?? []).filter((a) => a.toLowerCase().includes(q));
  });

  abierto = signal(false);
  enviado = signal(false);
  form: Taller = this.vacio();

  vacio(): Taller {
    return { id: 0, nombre: '', deporte: 'Futbol', jornada: 'Tarde', recintoId: 1, profesor: '', secciones: [{ id: 'A', dias: '', hora: '', cupos: 20, inscritos: 0 }], alumnos: [] };
  }

  nuevo() {
    this.form = this.vacio();
    this.enviado.set(false);
    this.abierto.set(true);
  }

  editar(t: Taller) {
    this.form = structuredClone(t);
    this.enviado.set(false);
    this.abierto.set(true);
  }

  agregarSeccion() {
    const id = String.fromCharCode(65 + this.form.secciones.length);
    this.form.secciones = [...this.form.secciones, { id, dias: '', hora: '', cupos: 20, inscritos: 0 }];
  }

  quitarSeccion(s: Seccion) {
    if (s.inscritos > 0) return;
    this.form.secciones = this.form.secciones.filter((x) => x !== s);
  }

  errores() {
    return {
      nombre: !this.form.nombre.trim() ? 'Ingresa un nombre' : '',
      profesor: !this.form.profesor.trim() ? 'Ingresa el profesor a cargo' : '',
      secciones: this.form.secciones.some((s) => !s.dias.trim() || !s.hora.trim() || !s.cupos || s.cupos < s.inscritos)
        ? 'Completa dias, horario y cupos (no menos que los inscritos)'
        : '',
    };
  }

  guardar() {
    this.enviado.set(true);
    const e = this.errores();
    if (e.nombre || e.profesor || e.secciones) return;
    const esNuevo = !this.form.id;
    if (esNuevo) this.form.id = Math.max(...this.talleres().map((t) => t.id)) + 1;
    this.data.guardarTaller({ ...this.form, recintoId: Number(this.form.recintoId) });
    this.abierto.set(false);
    this.toast.mostrar(esNuevo ? `Taller "${this.form.nombre}" creado` : `Taller "${this.form.nombre}" actualizado`);
  }
}
