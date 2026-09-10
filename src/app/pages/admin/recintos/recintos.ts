import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Recinto } from '../../../shared/models';
import { RECINTOS } from '../../../shared/mock-data';

@Component({
  selector: 'app-admin-recintos',
  imports: [FormsModule],
  templateUrl: './recintos.html',
  styleUrl: './recintos.scss',
})
export class Recintos {
  recintos = signal<Recinto[]>([...RECINTOS]);
  busqueda = signal('');
  mostrarForm = signal(false);
  editandoId = signal<number | null>(null);

  nuevo: Partial<Recinto> = { nombre: '', tipo: 'Cancha Exterior', capacidad: 10 };

  filtrados = computed(() => {
    const q = this.busqueda().toLowerCase().trim();
    if (!q) return this.recintos();
    return this.recintos().filter((r) => r.nombre.toLowerCase().includes(q));
  });

  total = computed(() => this.recintos().length);
  disponibles = computed(() => this.recintos().filter((r) => r.estado === 'Disponible').length);
  mantenimiento = computed(() => this.recintos().filter((r) => r.estado === 'Mantenimiento').length);

  toggleForm() {
    this.mostrarForm.update((v) => !v);
  }

  agregarRecinto() {
    if (!this.nuevo.nombre) return;
    const id = Math.max(0, ...this.recintos().map((r) => r.id)) + 1;
    this.recintos.update((list) => [
      ...list,
      {
        id,
        nombre: this.nuevo.nombre!,
        tipo: this.nuevo.tipo || 'Cancha Exterior',
        capacidad: Number(this.nuevo.capacidad) || 0,
        estado: 'Disponible',
      },
    ]);
    this.nuevo = { nombre: '', tipo: 'Cancha Exterior', capacidad: 10 };
    this.mostrarForm.set(false);
  }

  editar(r: Recinto) {
    this.editandoId.set(this.editandoId() === r.id ? null : r.id);
  }

  bloquear(r: Recinto) {
    this.recintos.update((list) =>
      list.map((x) =>
        x.id === r.id ? { ...x, estado: x.estado === 'Bloqueado' ? 'Disponible' : 'Bloqueado' } : x,
      ),
    );
  }
}
