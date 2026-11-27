import { describe, expect, it } from 'vitest';
import { analizarMembresia } from './membresia';
import { clasesSinMarcar, efectoDeMarcar, estadoDeHoy, riesgoDeFaltar, tiraSemana } from './hoy';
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
const resumenDe = (hoy: string, estados: EstadosClases = ESTADOS) =>
  analizarMembresia(MEMBRESIA, estados, { hoy });

describe('estadoDeHoy', () => {
  it('toca cuando hoy hay clase sin marcar', () => {
    const estado = estadoDeHoy(resumenDe('2026-11-09'), '2026-11-09');
    expect(estado.situacion).toBe('toca');
    expect(estado.claseDeHoy?.fecha).toBe('2026-11-09');
  });

  it('descanso cuando hoy no hay clase, con la próxima clase', () => {
    const estado = estadoDeHoy(resumenDe('2026-11-10'), '2026-11-10');
    expect(estado.situacion).toBe('descanso');
    expect(estado.claseDeHoy).toBeNull();
    expect(estado.proximaClase?.fecha).toBe('2026-11-11');
  });

  it('refleja asistida y faltada de la clase de hoy', () => {
    const asistida = { ...ESTADOS, '2026-11-09': 'asistida' as const };
    expect(estadoDeHoy(resumenDe('2026-11-09', asistida), '2026-11-09').situacion).toBe('asistida');
    const faltada = { ...ESTADOS, '2026-11-09': 'faltada' as const };
    expect(estadoDeHoy(resumenDe('2026-11-09', faltada), '2026-11-09').situacion).toBe('faltada');
  });

  it('antesDeEmpezar antes del inicio', () => {
    const estado = estadoDeHoy(resumenDe('2026-11-01'), '2026-11-01');
    expect(estado.situacion).toBe('antesDeEmpezar');
    expect(estado.proximaClase?.fecha).toBe('2026-11-02');
  });

  it('terminada después del fin', () => {
    const estado = estadoDeHoy(resumenDe('2027-03-01'), '2027-03-01');
    expect(estado.situacion).toBe('terminada');
    expect(estado.proximaClase).toBeNull();
  });
});

describe('riesgoDeFaltar', () => {
  it('calcula plata, racha y nuevo costo si se falta hoy', () => {
    const riesgo = riesgoDeFaltar(resumenDe('2026-11-09'), MEMBRESIA, '2026-11-09');
    expect(riesgo.plata).toBeCloseTo(160000 / 47, 2);
    expect(riesgo.rachaPerdida).toBe(1);
    expect(riesgo.nuevoCosto).toBeCloseTo(160000 / 46, 2);
    expect(riesgo.pierdeSemanaPerfecta).toBe(true);
  });

  it('no pierde semana perfecta si ya hay una falta en la semana', () => {
    const estados = { ...ESTADOS, '2026-11-09': 'faltada' as const };
    const riesgo = riesgoDeFaltar(resumenDe('2026-11-11', estados), MEMBRESIA, '2026-11-11');
    expect(riesgo.pierdeSemanaPerfecta).toBe(false);
  });
});

describe('riesgoDeFaltar con semanas de membresía', () => {
  const MIERCOLES: ConfiguracionMembresia = {
    precio: 160000,
    fechaInicio: '2026-11-04',
    meses: 4,
    diasSemana: [1, 3, 5],
  };

  it('no pierde semana perfecta si la semana de membresía (4 al 10) ya tiene una falta', () => {
    const estados: EstadosClases = { '2026-11-04': 'faltada' };
    const resumen = analizarMembresia(MIERCOLES, estados, { hoy: '2026-11-09' });
    expect(riesgoDeFaltar(resumen, MIERCOLES, '2026-11-09').pierdeSemanaPerfecta).toBe(false);
  });

  it('pierde semana perfecta si la semana de membresía sigue ganable', () => {
    const estados: EstadosClases = { '2026-11-04': 'asistida', '2026-11-06': 'asistida' };
    const resumen = analizarMembresia(MIERCOLES, estados, { hoy: '2026-11-09' });
    expect(riesgoDeFaltar(resumen, MIERCOLES, '2026-11-09').pierdeSemanaPerfecta).toBe(true);
  });

  it('false si hoy no está en ninguna semana de membresía', () => {
    const resumen = analizarMembresia(MIERCOLES, {}, { hoy: '2026-11-01' });
    expect(riesgoDeFaltar(resumen, MIERCOLES, '2026-11-01').pierdeSemanaPerfecta).toBe(false);
  });
});

describe('clasesSinMarcar', () => {
  it('lista las clases pasadas pendientes, sin la de hoy', () => {
    const fechas = clasesSinMarcar(resumenDe('2026-11-13'), '2026-11-13').map((c) => c.fecha);
    expect(fechas).toEqual(['2026-11-09', '2026-11-11']);
  });

  it('vacío si no hay clases pasadas sin marcar', () => {
    expect(clasesSinMarcar(resumenDe('2026-11-09'), '2026-11-09')).toEqual([]);
  });
});

describe('tiraSemana', () => {
  it('arma lunes a domingo con el tipo de cada día', () => {
    const tira = tiraSemana(resumenDe('2026-11-04', { '2026-11-02': 'asistida' }), '2026-11-04');
    expect(tira.map((d) => d.letra)).toEqual(['L', 'M', 'X', 'J', 'V', 'S', 'D']);
    expect(tira.map((d) => d.tipo)).toEqual([
      'asistida', 'descanso', 'hoy', 'descanso', 'clase', 'descanso', 'descanso',
    ]);
  });

  it('muestra el estado si la clase de hoy ya está marcada', () => {
    const tira = tiraSemana(resumenDe('2026-11-04'), '2026-11-04');
    expect(tira[2].tipo).toBe('faltada');
  });
});

describe('efectoDeMarcar', () => {
  it('calcula racha, récord y plata al marcar hoy', () => {
    const efecto = efectoDeMarcar(MEMBRESIA, ESTADOS, '2026-11-09', '2026-11-09', ['primer-paso', 'volviste']);
    expect(efecto.rachaAntes).toBe(1);
    expect(efecto.rachaDespues).toBe(2);
    expect(efecto.mejorRachaAntes).toBe(1);
    expect(efecto.nuevoRecord).toBe(true);
    expect(efecto.faltanParaRecord).toBe(0);
    expect(efecto.ganado).toBeCloseTo(3404.26, 2);
    expect(efecto.aprovechadoDespues).toBeCloseTo(10141.84, 1);
    expect(efecto.logrosNuevos).toEqual([]);
  });

  it('con varias olvidadas, la racha no sube y cuenta las que quedan por responder', () => {
    const estados: EstadosClases = {
      '2026-11-02': 'faltada',
      '2026-11-04': 'asistida',
      '2026-11-06': 'asistida',
    };
    const efecto = efectoDeMarcar(MEMBRESIA, estados, '2026-11-09', '2026-11-13', []);
    expect(efecto.rachaAntes).toBe(0);
    expect(efecto.rachaDespues).toBe(0);
    expect(efecto.pendientesPasadas).toBe(1); // queda el miércoles 11
  });

  it('incluye primer-paso si no se había visto', () => {
    const efecto = efectoDeMarcar(MEMBRESIA, ESTADOS, '2026-11-09', '2026-11-09', []);
    expect(efecto.logrosNuevos.map((l) => l.id)).toContain('primer-paso');
  });
});
