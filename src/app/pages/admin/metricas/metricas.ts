import { Component } from '@angular/core';

interface UsoRecinto {
  nombre: string;
  tipo: string;
  capacidad: number;
  reservas: number;
  usoPct: number;
  tendencia: 'up' | 'down';
}

@Component({
  selector: 'app-admin-metricas',
  imports: [],
  templateUrl: './metricas.html',
  styleUrl: './metricas.scss',
})
export class Metricas {
  usoSemanalPromedio = 65;
  masUsados = ['Cancha Futbol (88%)', 'Gimnasio (67%)', 'Cancha Tenis (45%)'];
  canchasEnUso = { activas: 18, total: 24 };
  reservaPorDeporte = [40, 65, 80, 55, 70];

  dias = ['Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado', 'Domingo'];
  usoPorDia = [60, 70, 55, 65, 80, 45, 30];

  detalle: UsoRecinto[] = [
    { nombre: 'Cancha de Futbol', tipo: 'Cancha Exterior', capacidad: 20, reservas: 78, usoPct: 88, tendencia: 'up' },
    { nombre: 'Cancha de Tenis', tipo: 'Cancha Exterior', capacidad: 75, reservas: 112, usoPct: 75, tendencia: 'up' },
    { nombre: 'Gimnasio', tipo: 'Gimnasio Interior', capacidad: 120, reservas: 64, usoPct: 67, tendencia: 'down' },
    { nombre: 'Cancha de Basquet', tipo: 'Cancha Interior', capacidad: 15, reservas: 30, usoPct: 40, tendencia: 'down' },
  ];
}
