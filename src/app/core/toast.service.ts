import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  texto: string;
  tipo: 'ok' | 'error' | 'info';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private n = 0;

  mostrar(texto: string, tipo: Toast['tipo'] = 'ok') {
    const id = ++this.n;
    this.toasts.update((l) => [...l, { id, texto, tipo }]);
    setTimeout(() => this.cerrar(id), 3500);
  }

  cerrar(id: number) {
    this.toasts.update((l) => l.filter((t) => t.id !== id));
  }
}
