import { Component, computed, inject, signal } from '@angular/core';
import { DataService } from '../../../core/data.service';
import { METRICAS } from '../../../shared/mock-data';
import { DIAS } from '../../../core/fechas';
import { BarChart, Gauge, StackedChart } from '../../../shared/charts/charts';
import { Icon } from '../../../shared/icon/icon';

@Component({
  selector: 'app-admin-metricas',
  imports: [BarChart, Gauge, StackedChart, Icon],
  templateUrl: './metricas.html',
  styleUrl: './metricas.scss',
})
export class Metricas {
  data = inject(DataService);
  m = METRICAS;
  periodo = signal<'Semana' | 'Mes'>('Semana');

  etiquetas = computed(() => (this.periodo() === 'Semana' ? DIAS : ['Semana 1', 'Semana 2', 'Semana 3', 'Semana 4']));
  valores = computed(() => {
    if (this.periodo() === 'Semana') return this.m.porDia;
    const semana = this.m.deportes.map((_, j) => this.m.porDia.reduce((s, d) => s + d[j], 0));
    return [0.92, 1.05, 0.98, 1.1].map((f) => semana.map((v) => Math.round(v * f)));
  });

  porDeporte = computed(() =>
    this.m.deportes.map((d, j) => ({ label: d.slice(0, 4), value: this.valores().reduce((s, x) => s + x[j], 0), color: this.m.colores[j] })),
  );

  filas = computed(() => {
    const f = this.periodo() === 'Semana' ? 1 : 4;
    return [...this.m.porRecinto]
      .sort((a, b) => b.uso - a.uso)
      .map((x) => ({ ...x, recinto: this.data.recinto(x.recintoId), reservas: x.reservas * f }));
  });

  top = computed(() => this.filas().slice(0, 3));
  totalReservas = computed(() => this.valores().reduce((s, d) => s + d.reduce((a, b) => a + b, 0), 0));
}
