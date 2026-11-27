import { describe, expect, it } from 'vitest';
import { analizarMembresia } from './membresia';
import { evaluarLogros, IDS_LOGROS, logrosNuevos, proximoLogro } from './logros';
import type { LogroEvaluado } from './logros';
import type { ConfiguracionMembresia, EstadosClases } from './tipos';

const MEMBRESIA: ConfiguracionMembresia = {
  precio: 160000,
  fechaInicio: '2026-11-02',
  meses: 4,
  diasSemana: [1, 3, 5],
};
const ESTADOS: EstadosClases = {
  '2026-11-02': 'asistida',
  '2026-11-04': 'faltada',
  '2026-11-06': 'asistida',
};
const HOY = '2026-11-09';

const evaluar = (estados: EstadosClases, hoy: string) =>
  evaluarLogros(analizarMembresia(MEMBRESIA, estados, { hoy }), MEMBRESIA, hoy);
const por = (logros: LogroEvaluado[], id: string) => logros.find((l) => l.id === id)!;
const primerasAsistidas = (cantidad: number, hoy: string) => {
  const fechas = analizarMembresia(MEMBRESIA, {}, { hoy }).clases.slice(0, cantidad);
  return Object.fromEntries(fechas.map((c) => [c.fecha, 'asistida'])) as EstadosClases;
};

describe('evaluarLogros', () => {
  it('devuelve los 12 logros en orden', () => {
    const logros = evaluar(ESTADOS, HOY);
    expect(logros.map((l) => l.id)).toEqual(IDS_LOGROS);
    expect(IDS_LOGROS).toHaveLength(12);
    expect(por(logros, 'racha-5')).toMatchObject({ titulo: 'Racha de 5', descripcion: '5 clases seguidas' });
  });

  it('escenario común', () => {
    const logros = evaluar(ESTADOS, HOY);
    expect(por(logros, 'primer-paso')).toMatchObject({ desbloqueado: true, fecha: '2026-11-02' });
    expect(por(logros, 'volviste')).toMatchObject({ desbloqueado: true, fecha: '2026-11-06' });
    expect(por(logros, 'racha-5')).toMatchObject({
      desbloqueado: false,
      fecha: null,
      progreso: { actual: 1, meta: 5 },
    });
    expect(por(logros, 'mitad-inversion').desbloqueado).toBe(false);
    expect(por(logros, 'mitad-inversion').progreso?.meta).toBe(80000);
  });

  it('con 15 clases asistidas', () => {
    const logros = evaluar(primerasAsistidas(15, '2026-12-01'), '2026-12-01');
    expect(por(logros, 'racha-5')).toMatchObject({ desbloqueado: true, fecha: '2026-11-11' });
    expect(por(logros, 'semana-perfecta').fecha).toBe('2026-11-06');
    expect(por(logros, 'mes-de-hierro').fecha).toBe('2026-11-27');
  });

  it('con las 48 clases asistidas', () => {
    const logros = evaluar(primerasAsistidas(48, '2027-03-01'), '2027-03-01');
    for (const id of ['hasta-el-final', 'membresia-completa', 'sin-faltas']) {
      expect(por(logros, id)).toMatchObject({ desbloqueado: true, fecha: '2027-02-19' });
    }
  });

  it('los logros de final siguen bloqueados mientras hay clases por venir', () => {
    const logros = evaluar(ESTADOS, HOY);
    expect(por(logros, 'sin-faltas').desbloqueado).toBe(false);
  });
});

describe('proximoLogro y logrosNuevos', () => {
  it('elige el de mayor avance y, en empate, el primero', () => {
    const logros = evaluar(ESTADOS, HOY);
    // racha-5: 1/5 = 0.2 es el mayor avance entre los bloqueados con progreso
    expect(proximoLogro(logros)?.id).toBe('racha-5');
  });

  it('devuelve null si no hay bloqueados con progreso', () => {
    expect(proximoLogro([])).toBeNull();
    const sinProgreso: LogroEvaluado = {
      id: 'volviste', titulo: '', descripcion: '', desbloqueado: false, fecha: null, progreso: null,
    };
    expect(proximoLogro([sinProgreso])).toBeNull();
  });

  it('logrosNuevos excluye los ya vistos', () => {
    const logros = evaluar(ESTADOS, HOY);
    expect(logrosNuevos(logros, ['primer-paso']).map((l) => l.id)).toEqual(['volviste']);
  });
});

describe('mitad-inversion cerca de la meta', () => {
  it('no marca 100% ni faltan $0 si el aprovechado está justo bajo la meta', () => {
    const membresia: ConfiguracionMembresia = { ...MEMBRESIA, precio: 40 };
    const fechas = analizarMembresia(membresia, {}, { hoy: '2026-12-01' }).clases;
    const estados: EstadosClases = { [fechas[0].fecha]: 'faltada' };
    fechas.slice(1, 24).forEach((c) => {
      estados[c.fecha] = 'asistida';
    });
    const hoy = '2026-12-31';
    const resumen = analizarMembresia(membresia, estados, { hoy });
    expect(resumen.dineroAprovechado).toBeLessThan(20);
    expect(resumen.dineroAprovechado).toBeGreaterThan(19.5);
    const mitad = evaluarLogros(resumen, membresia, hoy).find((l) => l.id === 'mitad-inversion')!;
    expect(mitad.desbloqueado).toBe(false);
    expect(mitad.progreso!.actual).toBeLessThan(mitad.progreso!.meta);
  });
});
