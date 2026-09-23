import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from '../icon/icon';

export interface Tab {
  label: string;
  ruta: string;
  icon: string;
  exacto?: boolean;
}

@Component({
  selector: 'app-nav-tabs',
  imports: [RouterLink, RouterLinkActive, Icon],
  template: `
    <nav class="tabs" aria-label="Secciones">
      @for (t of tabs(); track t.ruta) {
        <a [routerLink]="t.ruta" routerLinkActive="activa" [routerLinkActiveOptions]="{ exact: !!t.exacto }">
          <app-icon [name]="t.icon" [size]="18" />
          <span>{{ t.label }}</span>
        </a>
      }
    </nav>
  `,
  styles: `
    .tabs { background: #fff; border-bottom: 1px solid var(--c-borde); display: flex; gap: 4px; padding: 0 24px; overflow-x: auto; scrollbar-width: thin; position: sticky; top: 0; z-index: 20; }
    a { display: inline-flex; align-items: center; gap: 8px; padding: 13px 14px 11px; text-decoration: none; color: var(--c-texto-suave); font-weight: 500; font-size: .93rem; border-bottom: 3px solid transparent; white-space: nowrap; transition: color .15s, border-color .15s; }
    a:hover { color: var(--c-azul); }
    a.activa { color: var(--c-azul); border-bottom-color: var(--c-azul); font-weight: 600; }
  `,
})
export class NavTabs {
  tabs = input.required<Tab[]>();
}
