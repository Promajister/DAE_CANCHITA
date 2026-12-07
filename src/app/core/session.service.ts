import { Injectable, signal } from '@angular/core';
import { Rol, Usuario } from '../shared/models';
import { ADMIN, ESTUDIANTE } from '../shared/mock-data';

const CLAVE = 'dae-canchita-sesion';
const CLAVE_TOKEN = 'dae-canchita-token';

@Injectable({ providedIn: 'root' })
export class SessionService {
  readonly usuario = signal<Usuario | null>(this.leer());
  /** JWT emitido por la API (solo en modo conectado). */
  readonly token = signal<string | null>(this.leerToken());

  /** Modo prototipo: inicia sesion con un usuario simulado. */
  iniciar(correo: string, rol: Rol) {
    const base = rol === 'admin' ? ADMIN : ESTUDIANTE;
    this.guardar({ ...base, correo: correo.trim().toLowerCase() });
  }

  /** Modo conectado: guarda el usuario y el token que devolvio la API. */
  iniciarConToken(usuario: Usuario, token: string) {
    this.token.set(token);
    try {
      localStorage.setItem(CLAVE_TOKEN, token);
    } catch {}
    this.guardar(usuario);
  }

  cerrar() {
    this.usuario.set(null);
    this.token.set(null);
    try {
      localStorage.removeItem(CLAVE);
      localStorage.removeItem(CLAVE_TOKEN);
    } catch {}
  }

  private guardar(u: Usuario) {
    this.usuario.set(u);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(u));
    } catch {}
  }

  private leer(): Usuario | null {
    try {
      const raw = localStorage.getItem(CLAVE);
      return raw ? (JSON.parse(raw) as Usuario) : null;
    } catch {
      return null;
    }
  }

  private leerToken(): string | null {
    try {
      return localStorage.getItem(CLAVE_TOKEN);
    } catch {
      return null;
    }
  }
}
