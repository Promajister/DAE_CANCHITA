import { Component, computed, signal } from '@angular/core';
import { Taller } from '../../../shared/models';
import { TALLERES } from '../../../shared/mock-data';

@Component({
  selector: 'app-admin-talleres',
  imports: [],
  templateUrl: './talleres.html',
  styleUrl: './talleres.scss',
})
export class AdminTalleres {
  talleres = signal<Taller[]>([...TALLERES]);

  totalTalleres = computed(() => this.talleres().length);
  totalInscritos = computed(() => this.talleres().reduce((acc, t) => acc + t.inscritos, 0));
  cuposDisponibles = computed(() =>
    this.talleres().reduce((acc, t) => acc + Math.max(0, t.cupos - t.inscritos), 0),
  );

  eliminar(t: Taller) {
    this.talleres.update((list) => list.filter((x) => x.id !== t.id));
  }
}
