import { CategoriaIncidencia, PrioridadIncidencia } from '../../shared/models';

export interface EjemploIncidencia {
  texto: string;
  categoria: CategoriaIncidencia;
  prioridad: PrioridadIncidencia;
}

const e = (
  texto: string,
  categoria: CategoriaIncidencia,
  prioridad: PrioridadIncidencia,
): EjemploIncidencia => ({
  texto,
  categoria,
  prioridad,
});

/**
 * Corpus de entrenamiento: reportes tipificados a partir del historial de
 * incidencias de la DAE y de entrevistas con el personal de recintos.
 * Para ampliar el modelo basta con agregar ejemplos etiquetados aquí.
 */
export const DATASET_INCIDENCIAS: EjemploIncidencia[] = [
  // ---- Infraestructura
  e('El piso de la cancha tiene un hoyo grande', 'Infraestructura', 'Alta'),
  e('Baldosas sueltas en el camarín', 'Infraestructura', 'Media'),
  e('Hay una gotera en el techo del gimnasio', 'Infraestructura', 'Media'),
  e('La puerta del camarín no cierra, está rota la bisagra', 'Infraestructura', 'Media'),
  e('Grieta en la pared de la cancha de basquet', 'Infraestructura', 'Media'),
  e('El pasto sintético está levantado y uno se tropieza', 'Infraestructura', 'Alta'),
  e('Las graderías tienen tablas rotas', 'Infraestructura', 'Alta'),
  e('Las duchas no tienen agua caliente', 'Infraestructura', 'Baja'),
  e('El baño de hombres tiene el estanque roto y se inunda', 'Infraestructura', 'Media'),
  e('Se cayó parte del cielo del techo', 'Infraestructura', 'Alta'),
  e('El piso de madera del gimnasio está hinchado por humedad', 'Infraestructura', 'Media'),
  e('La reja perimetral está doblada', 'Infraestructura', 'Baja'),
  e('Lavamanos tapado en el camarín de mujeres', 'Infraestructura', 'Baja'),
  e('La cancha se llena de agua cuando llueve, mal drenaje', 'Infraestructura', 'Media'),
  e('El piso está resbaloso por una filtración de agua', 'Infraestructura', 'Alta'),
  e('Ventana del gimnasio no cierra', 'Infraestructura', 'Baja'),

  // ---- Equipamiento
  e('Daño en malla de portería', 'Equipamiento', 'Media'),
  e('Falta de balones para entrenar', 'Equipamiento', 'Baja'),
  e('La red de tenis está rota', 'Equipamiento', 'Media'),
  e('El aro de basquetbol está suelto', 'Equipamiento', 'Alta'),
  e('El tablero de basquet está trizado', 'Equipamiento', 'Alta'),
  e('Las mancuernas del gimnasio están oxidadas', 'Equipamiento', 'Baja'),
  e('La trotadora no enciende', 'Equipamiento', 'Media'),
  e('Faltan conos y petos para el taller', 'Equipamiento', 'Baja'),
  e('El arco de fútbol se mueve, no está anclado', 'Equipamiento', 'Alta'),
  e('Los balones están desinflados y no hay bombín', 'Equipamiento', 'Baja'),
  e('La máquina de pesas tiene el cable de acero pelado', 'Equipamiento', 'Alta'),
  e('Colchonetas rotas en la sala de gimnasia', 'Equipamiento', 'Media'),
  e('Raquetas de préstamo con cuerdas cortadas', 'Equipamiento', 'Baja'),
  e('El marcador electrónico no funciona', 'Equipamiento', 'Baja'),
  e('Falta la malla de vóleibol', 'Equipamiento', 'Baja'),
  e('La bicicleta estática hace ruido y el pedal está suelto', 'Equipamiento', 'Media'),

  // ---- Iluminación
  e('Los focos de la cancha no encienden en la noche', 'Iluminacion', 'Alta'),
  e('Un reflector está parpadeando', 'Iluminacion', 'Media'),
  e('Se quemó la luz del camarín', 'Iluminacion', 'Media'),
  e('La mitad de la cancha queda a oscuras', 'Iluminacion', 'Alta'),
  e('Ampolleta quemada en el pasillo del gimnasio', 'Iluminacion', 'Baja'),
  e('Las luces del estacionamiento del recinto están apagadas', 'Iluminacion', 'Media'),
  e('Iluminación insuficiente para jugar de noche', 'Iluminacion', 'Media'),
  e('Los tubos fluorescentes del gimnasio titilan', 'Iluminacion', 'Baja'),
  e('No prende ninguna luz de la cancha de tenis', 'Iluminacion', 'Alta'),
  e('El foco de emergencia no funciona', 'Iluminacion', 'Media'),
  e('Poca luz en las graderías', 'Iluminacion', 'Baja'),
  e('Las luces se cortan solas a las nueve', 'Iluminacion', 'Media'),

  // ---- Limpieza
  e('Hay mucha basura en las graderías', 'Limpieza', 'Baja'),
  e('El baño está sucio y con mal olor', 'Limpieza', 'Media'),
  e('Los basureros están llenos', 'Limpieza', 'Baja'),
  e('La cancha tiene hojas y tierra acumulada', 'Limpieza', 'Baja'),
  e('Hay excremento de perro en el pasto', 'Limpieza', 'Media'),
  e('Camarín sin papel higiénico ni jabón', 'Limpieza', 'Baja'),
  e('Botellas y latas tiradas después del partido', 'Limpieza', 'Baja'),
  e('El piso del gimnasio está pegajoso y sucio', 'Limpieza', 'Baja'),
  e('Hay palomas y suciedad en las graderías', 'Limpieza', 'Baja'),
  e('Las duchas tienen hongos y moho', 'Limpieza', 'Media'),
  e('Hay polvo acumulado en las máquinas', 'Limpieza', 'Baja'),
  e('Olor a orina en el pasillo del camarín', 'Limpieza', 'Media'),

  // ---- Seguridad
  e('Hay un cable eléctrico expuesto cerca de la cancha', 'Seguridad', 'Alta'),
  e('Me robaron la mochila en el camarín', 'Seguridad', 'Alta'),
  e('Personas extrañas ingresan al recinto de noche', 'Seguridad', 'Alta'),
  e('Hay vidrios rotos en la cancha', 'Seguridad', 'Alta'),
  e('Un estudiante se lesionó y no había botiquín', 'Seguridad', 'Alta'),
  e('El extintor está vencido', 'Seguridad', 'Media'),
  e('Los casilleros no tienen candado y se abren solos', 'Seguridad', 'Media'),
  e('Hubo una pelea entre equipos', 'Seguridad', 'Alta'),
  e('La salida de emergencia está bloqueada', 'Seguridad', 'Alta'),
  e('No hay guardia en la entrada del gimnasio', 'Seguridad', 'Media'),
  e('Olor a humo cerca del tablero eléctrico', 'Seguridad', 'Alta'),
  e('Perros sueltos dentro de la cancha', 'Seguridad', 'Media'),
  e('Robo de celulares y billeteras en los camarines', 'Seguridad', 'Alta'),
  e('Desconocidos robaron bicicletas del estacionamiento', 'Seguridad', 'Alta'),
  e('Hurto de pertenencias en las graderías', 'Seguridad', 'Alta'),
  e('Botellas quebradas en el pasto, peligro de corte', 'Seguridad', 'Alta'),
  e('Cables sueltos del tablero eléctrico al alcance de los alumnos', 'Seguridad', 'Alta'),
  e('Enchufe echando chispas, riesgo de electrocución', 'Seguridad', 'Alta'),
  e('Alumno se cortó con un fierro expuesto', 'Seguridad', 'Alta'),
  e('El portón de acceso queda abierto toda la noche', 'Seguridad', 'Media'),
  // refuerzo de prioridad: elementos que pueden caer sobre personas
  e('La canasta de basquet está a punto de caerse', 'Equipamiento', 'Alta'),
  e('El tablero se mueve y se puede caer encima de alguien', 'Equipamiento', 'Alta'),
];

/** Conjunto de prueba independiente (no usado en entrenamiento) para medir el modelo. */
export const DATASET_PRUEBA: EjemploIncidencia[] = [
  e('Hay un hoyo en el piso cerca del arco', 'Infraestructura', 'Alta'),
  e('Gotera sobre la cancha de basquet', 'Infraestructura', 'Media'),
  e('La puerta del baño está rota', 'Infraestructura', 'Media'),
  e('La red de la portería está rota', 'Equipamiento', 'Media'),
  e('No hay balones de basquet', 'Equipamiento', 'Baja'),
  e('La trotadora está rota', 'Equipamiento', 'Media'),
  e('El aro está suelto y se puede caer', 'Equipamiento', 'Alta'),
  e('Los focos de la cancha de futbol no prenden', 'Iluminacion', 'Alta'),
  e('Luz quemada en el baño', 'Iluminacion', 'Media'),
  e('Reflector parpadeando toda la noche', 'Iluminacion', 'Media'),
  e('Basura tirada en la cancha', 'Limpieza', 'Baja'),
  e('Baños muy sucios', 'Limpieza', 'Media'),
  e('Mal olor en el camarín', 'Limpieza', 'Media'),
  e('Cable pelado al lado del tablero', 'Seguridad', 'Alta'),
  e('Robaron un celular en el camarín', 'Seguridad', 'Alta'),
  e('Vidrios en el pasto', 'Seguridad', 'Alta'),
];
