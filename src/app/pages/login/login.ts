import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  correo = '';
  contrasena = '';
  esAdmin = false;
  error = signal('');

  constructor(private router: Router) {}

  ingresar() {
    if (!this.correo || !this.contrasena) {
      this.error.set('Ingresa tu correo y contraseña.');
      return;
    }
    this.error.set('');
    this.router.navigateByUrl(this.esAdmin ? '/admin' : '/estudiante');
  }
}
