import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DataService } from '../../../core/data.service';
import { USO_MENSUAL } from '../../../shared/mock-data';
import { BarChart, Ring } from '../../../shared/charts/charts';
import { Icon } from '../../../shared/icon/icon';
import { DIAS_CORTOS, MESES_CORTOS, hoy, iso, lunesDe, sumarDias } from '../../../core/fechas';

@Component({
  selector: 'app-estudiante-uso',
  imports: [RouterLink, BarChart, Ring, Icon],
  templateUrl: './uso.html',
  styleUrl: './uso.scss',
})
export class Uso {
  data = inject(DataService);
  limite = this.data.limiteSemanal;

  usadas = computed(() => this.data.horasUsadasSemana());
  restantes = computed(() => Math.max(0, this.limite - this.usadas()));

  semana = computed(() => {
    const lunes = lunesDe(hoy());
    const mias = this.data.misReservas().filter((r) => r.estado !== 'Cancelada');
    return DIAS_CORTOS.map((d, i) => ({ label: d, value: mias.filter((r) => r.fecha === iso(sumarDias(lunes, i))).length }));
  });

  porDeporte = computed(() => {
    const lunes = iso(lunesDe(hoy()));
    const dom = iso(sumarDias(lunesDe(hoy()), 6));
    const mias = this.data.misReservas().filter((r) => r.estado !== 'Cancelada' && r.fecha >= lunes && r.fecha <= dom);
    const mapa = new Map<string, number>();
    mias.forEach((r) => {
      const n = this.data.nombreRecinto(r.recintoId);
      mapa.set(n, (mapa.get(n) ?? 0) + 1);
    });
    return [...mapa.entries()].map(([nombre, horas]) => ({ nombre, horas }));
  });

  mensual = computed(() => {
    const mesActual = hoy().getMonth();
    return MESES_CORTOS.map((m, i) => ({ label: m, value: i <= mesActual ? USO_MENSUAL[i] : 0, color: i === mesActual ? '#0D7D0D' : undefined }));
  });

  totalAnual = computed(() => this.mensual().reduce((s, m) => s + m.value, 0));
}
