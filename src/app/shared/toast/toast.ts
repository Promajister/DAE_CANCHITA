import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/toast.service';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-toasts',
  imports: [Icon],
  template: `
    <div class="pila">
      @for (t of svc.toasts(); track t.id) {
        <div class="toast" [class]="'toast t-' + t.tipo">
          <app-icon [name]="t.tipo === 'error' ? 'alert' : t.tipo === 'info' ? 'info' : 'check-circle'" />
          <span>{{ t.texto }}</span>
          <button type="button" (click)="svc.cerrar(t.id)" aria-label="Cerrar"><app-icon name="x" [size]="16" /></button>
        </div>
      }
    </div>
  `,
  styles: `
    .pila { position: fixed; right: 20px; bottom: 20px; display: flex; flex-direction: column; gap: 10px; z-index: 200; }
    .toast { display: flex; align-items: center; gap: 10px; min-width: 280px; max-width: 380px; background: #fff; border-left: 5px solid var(--c-verde); border-radius: 10px; padding: 12px 14px; box-shadow: 0 8px 24px rgba(0,0,0,.15); font-size: .92rem; animation: entrar .2s ease-out; }
    .t-ok app-icon { color: var(--c-verde); }
    .t-error { border-color: var(--c-rojo); } .t-error app-icon { color: var(--c-rojo); }
    .t-info { border-color: var(--c-azul); } .t-info app-icon { color: var(--c-azul); }
    span { flex: 1; }
    button { background: none; border: 0; color: #888; padding: 2px; }
    @keyframes entrar { from { transform: translateX(30px); opacity: 0; } }
  `,
})
export class Toasts {
  svc = inject(ToastService);
}
