import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../../core/data.service';
import { ToastService } from '../../../core/toast.service';
import { Deporte, EstadoRecinto, Recinto, TipoRecinto } from '../../../shared/models';
import { StatCard } from '../../../shared/stat-card/stat-card';
import { Badge } from '../../../shared/badge/badge';
import { Modal } from '../../../shared/modal/modal';
import { Icon } from '../../../shared/icon/icon';

type Form = { id?: number; nombre: string; tipo: TipoRecinto; capacidad: number | null; estado: EstadoRecinto; deportes: Deporte[]; ubicacion: string; img: string };

@Component({
  selector: 'app-admin-recintos',
  imports: [FormsModule, StatCard, Badge, Modal, Icon],
  templateUrl: './recintos.html',
  styleUrl: './recintos.scss',
})
export class Recintos {
  private data = inject(DataService);
  private toast = inject(ToastService);

  tipos: TipoRecinto[] = ['Cancha Exterior', 'Cancha Interior', 'Gimnasio Interior'];
  estados: EstadoRecinto[] = ['Disponible', 'Mantenimiento', 'Bloqueado'];
  deportes: Deporte[] = ['Futbol', 'Handball', 'Tenis', 'Baloncesto', 'Voleibol', 'Yoga', 'Crossfit', 'Gimnasia'];

  busqueda = signal('');
  filtroEstado = signal<'Todos' | EstadoRecinto>('Todos');

  recintos = this.data.recintos;
  total = computed(() => this.recintos().length);
  disponibles = computed(() => this.recintos().filter((r) => r.estado === 'Disponible').length);
  mantencion = computed(() => this.recintos().filter((r) => r.estado === 'Mantenimiento').length);
  bloqueados = computed(() => this.recintos().filter((r) => r.estado === 'Bloqueado').length);

  filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const e = this.filtroEstado();
    return this.recintos().filter(
      (r) => (e === 'Todos' || r.estado === e) && (!q || `${r.nombre} ${r.tipo} ${r.deportes.join(' ')}`.toLowerCase().includes(q)),
    );
  });

  abierto = signal(false);
  enviado = signal(false);
  form: Form = this.vacio();
  confirmar = signal<Recinto | null>(null);

  vacio(): Form {
    return { nombre: '', tipo: 'Cancha Exterior', capacidad: null, estado: 'Disponible', deportes: [], ubicacion: '', img: 'img/recintos/cancha-futbol.jpg' };
  }

  nuevo() {
    this.form = this.vacio();
    this.enviado.set(false);
    this.abierto.set(true);
  }

  editar(r: Recinto) {
    this.form = { ...r, deportes: [...r.deportes] };
    this.enviado.set(false);
    this.abierto.set(true);
  }

  toggleDeporte(d: Deporte) {
    this.form.deportes = this.form.deportes.includes(d) ? this.form.deportes.filter((x) => x !== d) : [...this.form.deportes, d];
  }

  errores() {
    return {
      nombre: !this.form.nombre.trim() ? 'Ingresa un nombre' : '',
      capacidad: !this.form.capacidad || this.form.capacidad < 1 ? 'Ingresa una capacidad mayor a 0' : '',
      deportes: this.form.deportes.length === 0 ? 'Selecciona al menos un deporte' : '',
    };
  }

  guardar() {
    this.enviado.set(true);
    const e = this.errores();
    if (e.nombre || e.capacidad || e.deportes) return;
    const esNuevo = !this.form.id;
    this.data.guardarRecinto({ ...this.form, nombre: this.form.nombre.trim(), capacidad: this.form.capacidad! });
    this.abierto.set(false);
    this.toast.mostrar(esNuevo ? `Recinto "${this.form.nombre}" creado` : `Cambios guardados en "${this.form.nombre}"`);
  }

  pedirBloqueo(r: Recinto) {
    if (r.estado === 'Bloqueado') {
      this.data.cambiarEstadoRecinto(r.id, 'Disponible');
      this.toast.mostrar(`${r.nombre} vuelve a estar disponible`);
    } else {
      this.confirmar.set(r);
    }
  }

  bloquear() {
    const r = this.confirmar();
    if (!r) return;
    this.data.cambiarEstadoRecinto(r.id, 'Bloqueado');
    this.confirmar.set(null);
    this.toast.mostrar(`${r.nombre} fue bloqueado para reservas`, 'info');
  }
}
