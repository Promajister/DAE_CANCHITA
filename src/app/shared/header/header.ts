import { Component, HostListener, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SessionService } from '../../core/session.service';
import { DataService } from '../../core/data.service';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-header',
  imports: [RouterLink, Icon],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  private session = inject(SessionService);
  private data = inject(DataService);
  private router = inject(Router);

  role = input.required<'Admin' | 'Estudiante'>();
  homeLink = input('/');

  abierto = signal(false);
  usuario = this.session.usuario;
  base = computed(() => (this.role() === 'Admin' ? '/admin' : '/estudiante'));
  pendientes = computed(
    () => this.data.reservas().filter((r) => r.estado === 'Pendiente').length + this.data.incidencias().filter((i) => i.estado === 'Pendiente').length,
  );

  toggle(e: Event) {
    e.stopPropagation();
    this.abierto.update((v) => !v);
  }

  @HostListener('document:click')
  fuera() {
    this.abierto.set(false);
  }

  salir() {
    this.session.cerrar();
    this.router.navigateByUrl('/');
  }
}
