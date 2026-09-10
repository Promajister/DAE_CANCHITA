import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RecintoDisponible } from '../../../shared/models';
import { RECINTOS_DISPONIBLES } from '../../../shared/mock-data';

@Component({
  selector: 'app-estudiante-reservas',
  imports: [FormsModule],
  templateUrl: './reservas.html',
  styleUrl: './reservas.scss',
})
export class Reservas {
  recintos = RECINTOS_DISPONIBLES;
  busqueda = signal('');

  categorias = Array.from(new Set(this.recintos.map((r) => r.categoria)));
  seleccionadas = signal<Set<string>>(new Set(this.categorias));

  filtrados = computed(() => {
    const q = this.busqueda().toLowerCase().trim();
    const activas = this.seleccionadas();
    return this.recintos.filter(
      (r) => activas.has(r.categoria) && (!q || r.nombre.toLowerCase().includes(q)),
    );
  });

  toggleCategoria(cat: string) {
    const set = new Set(this.seleccionadas());
    if (set.has(cat)) set.delete(cat);
    else set.add(cat);
    this.seleccionadas.set(set);
  }

  estaActiva(cat: string) {
    return this.seleccionadas().has(cat);
  }

  reservado = signal<string | null>(null);

  reservar(r: RecintoDisponible) {
    if (!r.disponible) return;
    this.reservado.set(r.nombre);
  }
}
