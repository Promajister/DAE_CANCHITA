import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TALLERES } from '../../../shared/mock-data';

@Component({
  selector: 'app-estudiante-talleres',
  imports: [FormsModule],
  templateUrl: './talleres.html',
  styleUrl: './talleres.scss',
})
export class EstudianteTalleres {
  talleres = TALLERES;

  usuario = '';
  correo = '';
  tallerSeleccionado = '';
  horario = '';
  enviado = signal(false);

  horariosDisponibles(): string[] {
    const t = this.talleres.find((x) => x.nombre === this.tallerSeleccionado);
    return t ? [t.horario] : [];
  }

  enviarInscripcion() {
    if (!this.usuario || !this.correo || !this.tallerSeleccionado || !this.horario) return;
    this.enviado.set(true);
  }

  cancelar() {
    this.usuario = '';
    this.correo = '';
    this.tallerSeleccionado = '';
    this.horario = '';
    this.enviado.set(false);
  }
}
