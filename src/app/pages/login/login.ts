import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SessionService } from '../../core/session.service';
import { Icon } from '../../shared/icon/icon';

@Component({
  selector: 'app-login',
  imports: [FormsModule, Icon],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private router = inject(Router);
  private session = inject(SessionService);

  correo = '';
  contrasena = '';
  esAdmin = false;
  verClave = signal(false);
  enviado = signal(false);
  cargando = signal(false);

  errorCorreo() {
    if (!this.correo.trim()) return 'Ingresa tu correo';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.correo.trim())) return 'El correo no tiene un formato valido';
    return '';
  }

  errorClave() {
    if (!this.contrasena) return 'Ingresa tu contraseña';
    if (this.contrasena.length < 4) return 'La contraseña debe tener al menos 4 caracteres';
    return '';
  }

  ingresar() {
    this.enviado.set(true);
    if (this.errorCorreo() || this.errorClave()) return;
    this.cargando.set(true);
    setTimeout(() => {
      this.session.iniciar(this.correo, this.esAdmin ? 'admin' : 'estudiante');
      this.router.navigateByUrl(this.esAdmin ? '/admin' : '/estudiante');
    }, 450);
  }
}
