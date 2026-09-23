import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DataService } from '../../../core/data.service';
import { Deporte, Recinto } from '../../../shared/models';
import { Badge } from '../../../shared/badge/badge';
import { Icon } from '../../../shared/icon/icon';

@Component({
  selector: 'app-estudiante-reservas',
  imports: [FormsModule, Badge, Icon],
  templateUrl: './reservas.html',
  styleUrl: './reservas.scss',
})
export class Reservas {
  private data = inject(DataService);
  private router = inject(Router);

  deportes: Deporte[] = ['Futbol', 'Handball', 'Tenis', 'Baloncesto', 'Voleibol'];
  tipos = ['Exterior', 'Interior'];

  busqueda = signal('');
  selDeportes = signal<Deporte[]>([]);
  selTipos = signal<string[]>([]);
  soloDisponibles = signal(false);

  activos = computed(() => [...this.selDeportes(), ...this.selTipos()]);

  recintos = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const dep = this.selDeportes();
    const tip = this.selTipos();
    return this.data.recintos().filter(
      (r) =>
        (!q || `${r.nombre} ${r.deportes.join(' ')}`.toLowerCase().includes(q)) &&
        (dep.length === 0 || r.deportes.some((d) => dep.includes(d))) &&
        (tip.length === 0 || tip.some((t) => (t === 'Exterior' ? r.tipo === 'Cancha Exterior' : r.tipo !== 'Cancha Exterior'))) &&
        (!this.soloDisponibles() || r.estado === 'Disponible'),
    );
  });

  toggleDeporte(d: Deporte) {
    this.selDeportes.update((l) => (l.includes(d) ? l.filter((x) => x !== d) : [...l, d]));
  }

  toggleTipo(t: string) {
    this.selTipos.update((l) => (l.includes(t) ? l.filter((x) => x !== t) : [...l, t]));
  }

  quitar(f: string) {
    this.selDeportes.update((l) => l.filter((x) => x !== f));
    this.selTipos.update((l) => l.filter((x) => x !== f));
  }

  limpiar() {
    this.selDeportes.set([]);
    this.selTipos.set([]);
    this.soloDisponibles.set(false);
    this.busqueda.set('');
  }

  reservar(r: Recinto) {
    this.router.navigate(['/estudiante/disponibilidad'], { queryParams: { recinto: r.id } });
  }
}
