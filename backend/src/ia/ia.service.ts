import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hoy } from '../comun/fechas.js';
import { Recinto } from '../entidades.js';
import { ClasificadorIncidencias, evaluar, type Clasificacion } from './clasificador-incidencias.js';
import { DATASET_INCIDENCIAS, DATASET_PRUEBA } from './dataset-incidencias.js';
import { interpretar, type ResultadoNlu } from './nlp-reservas.js';

/**
 * Servicio de IA del lado servidor. Usa los mismos modelos que el frontend
 * (Naive Bayes + NLU por reglas), de modo que la clasificacion de incidencias
 * no depende de lo que envie el cliente.
 */
@Injectable()
export class IaService {
  private readonly clasificador = new ClasificadorIncidencias();

  constructor(@InjectRepository(Recinto) private readonly recintos: Repository<Recinto>) {}

  clasificar(texto: string): Clasificacion {
    return this.clasificador.clasificar(texto);
  }

  async interpretar(texto: string): Promise<ResultadoNlu> {
    const recintos = await this.recintos.find();
    return interpretar(texto, recintos, hoy());
  }

  metricas() {
    const r = evaluar(this.clasificador, DATASET_PRUEBA);
    return {
      modelo: 'Naive Bayes multinomial (suavizado de Laplace) + reglas de seguridad',
      ejemplosEntrenamiento: DATASET_INCIDENCIAS.length,
      ejemplosPrueba: DATASET_PRUEBA.length,
      ...r,
    };
  }
}
