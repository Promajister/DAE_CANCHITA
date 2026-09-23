import { Component, computed, input } from '@angular/core';

const TONOS: Record<string, string> = {
  Disponible: 'verde',
  Confirmada: 'verde',
  Resuelto: 'verde',
  Finalizada: 'gris',
  Pendiente: 'naranjo',
  Revision: 'azul',
  Mantenimiento: 'naranjo',
  Bloqueado: 'rojo',
  Cancelada: 'rojo',
  Completo: 'rojo',
  Activa: 'verde',
};

@Component({
  selector: 'app-badge',
  template: `<span class="badge" [class]="'badge b-' + tono()">{{ texto() }}</span>`,
  styles: `
    .badge { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px; font-size: .78rem; font-weight: 600; white-space: nowrap; }
    .badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
    .b-verde { background: var(--c-verde-suave); color: var(--c-verde); }
    .b-naranjo { background: var(--c-naranjo-suave); color: #9a5b00; }
    .b-rojo { background: var(--c-rojo-suave); color: var(--c-rojo); }
    .b-azul { background: var(--c-azul-suave); color: var(--c-azul); }
    .b-gris { background: #ececf0; color: #5f6368; }
  `,
})
export class Badge {
  texto = input.required<string>();
  tipo = input<string>();
  tono = computed(() => this.tipo() ?? TONOS[this.texto()] ?? 'gris');
}
