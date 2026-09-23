import { Component, input } from '@angular/core';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-stat-card',
  imports: [Icon],
  template: `
    <div class="stat" [class]="'stat tono-' + tono()">
      @if (icon()) {
        <span class="stat-icon"><app-icon [name]="icon()!" [size]="26" /></span>
      }
      <div>
        <p class="stat-label">{{ label() }}</p>
        <p class="stat-valor">{{ valor() }}</p>
        @if (detalle()) {
          <p class="stat-detalle">{{ detalle() }}</p>
        }
      </div>
    </div>
  `,
  styles: `
    .stat { display: flex; gap: 14px; align-items: center; background: var(--c-card); border: 1px solid var(--c-borde); border-radius: var(--radio); padding: 18px 20px; height: 100%; }
    .stat-icon { width: 48px; height: 48px; border-radius: 12px; display: grid; place-items: center; background: var(--c-azul-suave); color: var(--c-azul); flex-shrink: 0; }
    .tono-verde .stat-icon { background: var(--c-verde-suave); color: var(--c-verde); }
    .tono-naranjo .stat-icon { background: var(--c-naranjo-suave); color: var(--c-naranjo); }
    .tono-rojo .stat-icon { background: var(--c-rojo-suave); color: var(--c-rojo); }
    .stat-label { font-size: .88rem; color: var(--c-texto-suave); font-weight: 500; }
    .stat-valor { font-size: 1.75rem; font-weight: 700; line-height: 1.2; }
    .stat-detalle { font-size: .8rem; color: var(--c-texto-suave); }
  `,
})
export class StatCard {
  label = input.required<string>();
  valor = input.required<string | number>();
  icon = input<string>();
  detalle = input<string>();
  tono = input<'azul' | 'verde' | 'naranjo' | 'rojo'>('azul');
}
