import { Component, HostListener, input, output } from '@angular/core';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-modal',
  imports: [Icon],
  template: `
    @if (abierto()) {
      <div class="fondo" (click)="cerrar.emit()">
        <div class="caja" [style.max-width.px]="ancho()" (click)="$event.stopPropagation()" role="dialog" aria-modal="true">
          <header>
            <h3>{{ titulo() }}</h3>
            <button type="button" class="btn-icono" (click)="cerrar.emit()" aria-label="Cerrar"><app-icon name="x" /></button>
          </header>
          <div class="cuerpo"><ng-content /></div>
          <footer><ng-content select="[pie]" /></footer>
        </div>
      </div>
    }
  `,
  styles: `
    .fondo { position: fixed; inset: 0; background: rgba(20, 24, 40, .45); display: grid; place-items: center; z-index: 100; padding: 16px; animation: aparecer .15s ease-out; }
    .caja { background: #fff; border-radius: 14px; width: 100%; max-height: calc(100vh - 32px); display: flex; flex-direction: column; box-shadow: 0 20px 50px rgba(0,0,0,.25); animation: subir .18s ease-out; }
    header { display: flex; justify-content: space-between; align-items: center; padding: 18px 22px 10px; }
    h3 { font-size: 1.15rem; font-weight: 600; }
    .cuerpo { padding: 6px 22px 10px; overflow-y: auto; }
    footer { display: flex; justify-content: flex-end; gap: 10px; padding: 12px 22px 18px; }
    footer:empty { display: none; }
    @keyframes aparecer { from { opacity: 0; } }
    @keyframes subir { from { transform: translateY(12px); opacity: 0; } }
  `,
})
export class Modal {
  abierto = input(false);
  titulo = input('');
  ancho = input(520);
  cerrar = output<void>();

  @HostListener('document:keydown.escape')
  esc() {
    if (this.abierto()) this.cerrar.emit();
  }
}
