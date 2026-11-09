import { describe, expect, it } from 'vitest';
import {
  crearCuadriculaMes,
  desplazarIndiceMes,
  estadoCalendario,
  formatearMes,
  indiceMesInicial,
  mesesDeMembresia,
  mesesEntre,
  mesDeFecha,
  siguienteEstadoCalendario,
} from './calendario';
import { diaDeSemana } from './fechas';
import type { ClaseCalculada, ConfiguracionMembresia, EstadoClase } from './tipos';

const EJEMPLO: ConfiguracionMembresia = {
  precio: 160000,
  fechaInicio: '2026-11-02', // lunes
  meses: 4,
  diasSemana: [1, 3, 5],
};

function clase(fecha: string, estado: EstadoClase): ClaseCalculada {
  return {
    fecha,
    diaSemana: diaDeSemana(fecha),
    estado,
    costoVigente: 3333.33,
    esFutura: false,
  };
}

describe('meses del calendario', () => {
  it('formatea el título en español con el mes en minúsculas', () => {
    expect(formatearMes(2026, 11)).toBe('noviembre 2026');
    expect(formatearMes(2027, 1)).toBe('enero 2027');
  });

  it('obtiene el mes de una fecha ISO', () => {
    expect(mesDeFecha('2026-11-02')).toEqual({ anio: 2026, mes: 11 });
    expect(mesDeFecha('2027-02-21')).toEqual({ anio: 2027, mes: 2 });
  });

  it('enumera todos los meses que tocan el periodo de la membresía', () => {
    expect(mesesEntre('2026-11-02', '2027-02-21')).toEqual([
      { anio: 2026, mes: 11 },
      { anio: 2026, mes: 12 },
      { anio: 2027, mes: 1 },
      { anio: 2027, mes: 2 },
    ]);
    expect(mesesDeMembresia(EJEMPLO)).toEqual(mesesEntre('2026-11-02', '2027-02-21'));
  });

  it('no repite meses ni se sale del rango', () => {
    expect(mesesEntre('2026-11-02', '2026-11-29')).toEqual([{ anio: 2026, mes: 11 }]);
    expect(mesesEntre('2026-12-28', '2027-01-03')).toEqual([
      { anio: 2026, mes: 12 },
      { anio: 2027, mes: 1 },
    ]);
  });

  it('abre en el mes actual si hoy está en el periodo y en el de inicio si no', () => {
    const meses = mesesDeMembresia(EJEMPLO);

    expect(indiceMesInicial(meses, EJEMPLO, '2026-12-15')).toBe(1);
    expect(indiceMesInicial(meses, EJEMPLO, '2026-10-20')).toBe(0);
    expect(indiceMesInicial(meses, EJEMPLO, '2027-03-01')).toBe(0);
  });

  it('limita el avance entre el primer y el último mes', () => {
    expect(desplazarIndiceMes(0, -1, 4)).toBe(0);
    expect(desplazarIndiceMes(3, 1, 4)).toBe(3);
    expect(desplazarIndiceMes(1, 1, 4)).toBe(2);
    expect(desplazarIndiceMes(0, 1, 0)).toBe(0);
  });
});

describe('cuadrícula mensual', () => {
  it('arma semanas de lunes a domingo con celdas nulas al inicio', () => {
    // Noviembre de 2026 empieza domingo: la primera semana tiene 6 huecos.
    const cuadricula = crearCuadriculaMes(2026, 11);

    expect(cuadricula).toHaveLength(6);
    for (const semana of cuadricula) {
      expect(semana).toHaveLength(7);
    }
    expect(cuadricula[0]).toEqual([
      null,
      null,
      null,
      null,
      null,
      null,
      '2026-11-01',
    ]);
    expect(cuadricula[1][0]).toBe('2026-11-02');
    expect(cuadricula[1][6]).toBe('2026-11-08');

    const fechas = cuadricula.flat().filter((fecha): fecha is string => fecha !== null);
    expect(fechas).toHaveLength(30);
    expect(fechas[0]).toBe('2026-11-01');
    expect(fechas[29]).toBe('2026-11-30');
  });

  it('produce cuatro semanas exactas cuando el mes empieza lunes', () => {
    const cuadricula = crearCuadriculaMes(2027, 2); // 1 de febrero de 2027, lunes

    expect(cuadricula).toHaveLength(4);
    expect(cuadricula.flat().every((fecha) => fecha !== null)).toBe(true);
    expect(cuadricula[0][0]).toBe('2027-02-01');
    expect(cuadricula[3][6]).toBe('2027-02-28');
  });
});

describe('estados del calendario', () => {
  const HOY = '2026-11-12';

  it('distingue asistida, faltada, pendiente futura y pasada sin registrar', () => {
    expect(estadoCalendario(clase('2026-11-02', 'asistida'), HOY)).toBe('asistida');
    expect(estadoCalendario(clase('2026-11-05', 'faltada'), HOY)).toBe('faltada');
    expect(estadoCalendario(clase('2026-11-16', 'pendiente'), HOY)).toBe('pendiente-futura');
    expect(estadoCalendario(clase('2026-11-09', 'pendiente'), HOY)).toBe(
      'pasada-sin-registrar',
    );
    expect(estadoCalendario(clase('2026-11-12', 'pendiente'), HOY)).toBe(
      'pasada-sin-registrar',
    );
  });

  it('recorre asistida → faltada → pendiente → asistida', () => {
    expect(siguienteEstadoCalendario('asistida')).toBe('faltada');
    expect(siguienteEstadoCalendario('faltada')).toBe('pendiente');
    expect(siguienteEstadoCalendario('pendiente')).toBe('asistida');
  });
});
