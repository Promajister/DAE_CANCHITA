import { DataSource } from 'typeorm';
import type { UsuarioToken } from '../comun/tipos.js';
import { ENTIDADES, Inscripcion, Seccion, Taller } from '../entidades.js';
import { TalleresService } from './talleres.service.js';

const alumno = (sub: number): UsuarioToken => ({ sub, nombre: `Alumno ${sub}`, rut: `${sub}`, correo: `${sub}@alumnos.uta.cl`, rol: 'estudiante' });

describe('TalleresService', () => {
  let db: DataSource;
  let servicio: TalleresService;

  beforeEach(async () => {
    db = await new DataSource({ type: 'sqljs', entities: ENTIDADES, synchronize: true }).initialize();
    await db.getRepository(Taller).save({ id: 1, nombre: 'Crossfit', deporte: 'Crossfit', jornada: 'Tarde', recintoId: 6, profesor: 'Javiera' });
    await db.getRepository(Seccion).save([
      { tallerId: 1, codigo: 'A', dias: 'Lunes', hora: '07:30', cupos: 2, inscritosExternos: 1 },
      { tallerId: 1, codigo: 'B', dias: 'Martes', hora: '18:00', cupos: 5, inscritosExternos: 0 },
    ]);
    servicio = new TalleresService(db.getRepository(Taller), db.getRepository(Seccion), db.getRepository(Inscripcion));
  });

  afterEach(() => db.destroy());

  it('inscribe y descuenta el cupo de la seccion', async () => {
    const t = await servicio.inscribir(alumno(1), 1, 'a');
    expect(t.inscrito).not.toBeNull();
    expect(t.secciones.find((s) => s.id === 'A')).toMatchObject({ inscritos: 2, libres: 0 });
  });

  it('no permite inscribirse en una seccion llena', async () => {
    await servicio.inscribir(alumno(1), 1, 'A');
    await expect(servicio.inscribir(alumno(2), 1, 'A')).rejects.toThrow('no tiene cupos');
  });

  it('solo una seccion por taller y se puede retirar', async () => {
    await servicio.inscribir(alumno(1), 1, 'B');
    await expect(servicio.inscribir(alumno(1), 1, 'A')).rejects.toThrow('Ya estas inscrito');
    expect(await servicio.mios(1)).toHaveLength(1);
    await servicio.retirar(alumno(1), 1);
    expect(await servicio.mios(1)).toHaveLength(0);
  });
});
