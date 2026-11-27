import { describe, expect, it } from 'vitest';
import { analizarMembresia } from './membresia';
import { historialCosto, proyeccion, semanasDeMembresia } from './progreso';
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
const resumenDe = (estados: EstadosClases = ESTADOS) =>
  analizarMembresia(MEMBRESIA, estados, { hoy: HOY });

describe('proyeccion', () => {
  it('proyecta con el ritmo de asistencia', () => {
    const p = proyeccion(resumenDe());
    expect(p.ritmo).toBeCloseTo(2 / 3, 5);
    expect(p.sinFaltarMas).toBeCloseTo(159929.08, 1);
    expect(p.estimado).toBeCloseTo(108865.25, 1);
  });

  it('sin estados no hay ritmo ni estimado', () => {
    const p = proyeccion(resumenDe({}));
    expect(p.ritmo).toBeNull();
    expect(p.estimado).toBeNull();
    expect(p.sinFaltarMas).toBeCloseTo(160000, 2);
  });
});

describe('semanasDeMembresia', () => {
  it('divide la membresía en 16 semanas de 3 clases', () => {
    const semanas = semanasDeMembresia(resumenDe(), HOY);
    expect(semanas).toHaveLength(16);
    expect(semanas.every((s) => s.clases.length === 3)).toBe(true);
    expect(semanas[0]).toMatchObject({ numero: 1, inicio: '2026-11-02', fin: '2026-11-08', perfecta: false });
    expect(semanas[1].esActual).toBe(true);
    expect(semanas[0].esActual).toBe(false);
  });

  it('marca semana perfecta con todas asistidas', () => {
    const semanas = semanasDeMembresia(
      resumenDe({ '2026-11-02': 'asistida', '2026-11-04': 'asistida', '2026-11-06': 'asistida' }),
      HOY,
    );
    expect(semanas[0].perfecta).toBe(true);
  });
});

describe('historialCosto', () => {
  it('cuenta subidas y última falta', () => {
    const h = historialCosto(resumenDe());
    expect(h.subidas).toBe(1);
    expect(h.ultimaFalta).toBe('2026-11-04');
    expect(h.inicial).toBeCloseTo(3333.33, 2);
    expect(h.actual).toBeCloseTo(3404.26, 2);
  });

  it('sin faltas no hay subidas', () => {
    const h = historialCosto(resumenDe({}));
    expect(h.subidas).toBe(0);
    expect(h.ultimaFalta).toBeNull();
  });
});
