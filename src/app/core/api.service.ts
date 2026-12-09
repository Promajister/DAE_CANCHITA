import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { SessionService } from './session.service';

/** Error de la API con el mensaje (en español) que devuelve el backend. */
export class ErrorApi extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }

  static desde(e: unknown): ErrorApi {
    if (e instanceof ErrorApi) return e;
    if (e instanceof HttpErrorResponse) {
      if (e.status === 0) return new ErrorApi('No se pudo conectar con el servidor. ¿Esta corriendo la API (backend)?', 0);
      const m = e.error?.message;
      return new ErrorApi(Array.isArray(m) ? m[0] : (m ?? 'Error del servidor'), e.status);
    }
    return new ErrorApi(e instanceof Error ? e.message : 'Error inesperado', -1);
  }
}

/**
 * Cliente HTTP de la API NestJS (carpeta backend/).
 * La URL sale de `environment.apiUrl` (http://localhost:3000/api). Solo las pruebas unitarias
 * usan un environment sin URL para probar los servicios en memoria, sin servidor.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  /** Opcional: en las pruebas unitarias no se registra HttpClient. */
  private http = inject(HttpClient, { optional: true });
  private session = inject(SessionService);

  readonly url = environment.apiUrl;
  readonly activa = !!environment.apiUrl;

  get<T>(ruta: string, params?: Record<string, string>) {
    return this.pedir<T>('GET', ruta, undefined, params);
  }

  post<T>(ruta: string, cuerpo?: unknown) {
    return this.pedir<T>('POST', ruta, cuerpo ?? {});
  }

  put<T>(ruta: string, cuerpo: unknown) {
    return this.pedir<T>('PUT', ruta, cuerpo);
  }

  patch<T>(ruta: string, cuerpo?: unknown) {
    return this.pedir<T>('PATCH', ruta, cuerpo ?? {});
  }

  private async pedir<T>(metodo: string, ruta: string, body?: unknown, params?: Record<string, string>): Promise<T> {
    if (!this.http) throw new ErrorApi('La API no esta habilitada en este modo', -1);
    const token = this.session.token();
    const headers = token ? new HttpHeaders({ Authorization: `Bearer ${token}` }) : undefined;
    try {
      return await firstValueFrom(this.http.request<T>(metodo, `${this.url}/${ruta}`, { body, headers, params }));
    } catch (e) {
      throw ErrorApi.desde(e);
    }
  }
}
