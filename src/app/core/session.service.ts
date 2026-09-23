import { Injectable, signal } from '@angular/core';
import { Rol, Usuario } from '../shared/models';
import { ADMIN, ESTUDIANTE } from '../shared/mock-data';

const CLAVE = 'dae-canchita-sesion';

@Injectable({ providedIn: 'root' })
export class SessionService {
  readonly usuario = signal<Usuario | null>(this.leer());

  iniciar(correo: string, rol: Rol) {
    const base = rol === 'admin' ? ADMIN : ESTUDIANTE;
    const u: Usuario = { ...base, correo: correo.trim().toLowerCase() };
    this.usuario.set(u);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(u));
    } catch {}
  }

  cerrar() {
    this.usuario.set(null);
    try {
      localStorage.removeItem(CLAVE);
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
}
