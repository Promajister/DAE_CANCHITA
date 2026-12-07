import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, ErrorApi } from '../../core/api.service';
import { DataService } from '../../core/data.service';
import { SessionService } from '../../core/session.service';
import { Usuario } from '../../shared/models';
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
  private api = inject(ApiService);
  private data = inject(DataService);

  readonly modoApi = this.api.activa;

  correo = '';
  contrasena = '';
  esAdmin = false;
  verClave = signal(false);
  enviado = signal(false);
  cargando = signal(false);
  errorServidor = signal('');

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
    this.errorServidor.set('');
    if (this.errorCorreo() || this.errorClave()) return;
    this.cargando.set(true);
    if (this.modoApi) {
      void this.ingresarConApi();
      return;
    }
    setTimeout(() => {
      this.session.iniciar(this.correo, this.esAdmin ? 'admin' : 'estudiante');
      this.router.navigateByUrl(this.esAdmin ? '/admin' : '/estudiante');
    }, 450);
  }

  /** Modo conectado: valida las credenciales contra la API y descarga los datos del usuario. */
  private async ingresarConApi() {
    try {
      const r = await this.api.post<{ token: string; usuario: Usuario }>('auth/login', {
        correo: this.correo.trim(),
        contrasena: this.contrasena,
        rol: this.esAdmin ? 'admin' : 'estudiante',
      });
      this.session.iniciarConToken(r.usuario, r.token);
      await this.data.cargar();
      this.router.navigateByUrl(r.usuario.rol === 'admin' ? '/admin' : '/estudiante');
    } catch (e) {
      this.errorServidor.set(ErrorApi.desde(e).message);
    } finally {
      this.cargando.set(false);
    }
  }
}
