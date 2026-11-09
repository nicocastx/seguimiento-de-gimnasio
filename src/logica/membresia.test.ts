import { describe, expect, it } from 'vitest';
import { diaDeSemana, finDeSemana, formatearFechaISO, inicioDeSemana, parsearFecha, sumarDias } from './fechas';
import {
  analizarMembresia,
  calcularCosto,
  calcularTotalClases,
  costoInicial,
  costoProximaClase,
  fechaFinMembresia,
  generarFechasClases,
  mejorRacha,
  rachaActual,
} from './membresia';
import { formatearMoneda } from './moneda';
import type { ConfiguracionMembresia, EstadosClases } from './tipos';

// 2026-11-02 es lunes. 4 meses = 16 semanas: 48 clases de lun/mié/vie.
const MEMBRESIA: ConfiguracionMembresia = {
  precio: 160000,
  fechaInicio: '2026-11-02',
  meses: 4,
  diasSemana: [1, 3, 5],
};

const HOY = '2026-11-05';

function marcarTodas(fechas: string[], estado: 'asistida' | 'faltada'): EstadosClases {
  return Object.fromEntries(fechas.map((fecha) => [fecha, estado])) as EstadosClases;
}

describe('generación del calendario de clases', () => {
  it('genera 48 clases con precio 160000, 4 meses y lun/mié/vie', () => {
    const fechas = generarFechasClases(MEMBRESIA);
    expect(fechas).toHaveLength(48);
    expect(calcularTotalClases(MEMBRESIA)).toBe(48);
  });

  it('genera solo los días elegidos y dentro del periodo de la membresía', () => {
    const fechas = generarFechasClases(MEMBRESIA);
    const fin = fechaFinMembresia(MEMBRESIA);

    expect(fin).toBe('2027-02-21');
    expect(fechas[0]).toBe('2026-11-02');
    expect(fechas[fechas.length - 1]).toBe('2027-02-19');

    for (const fecha of fechas) {
      expect(fecha >= MEMBRESIA.fechaInicio).toBe(true);
      expect(fecha <= fin).toBe(true);
      expect(MEMBRESIA.diasSemana).toContain(diaDeSemana(fecha));
    }
  });

  it('empieza en la primera fecha elegida aunque el inicio no sea día de gimnasio', () => {
    const miembros: ConfiguracionMembresia = {
      ...MEMBRESIA,
      fechaInicio: '2026-11-03', // martes
    };
    const fechas = generarFechasClases(miembros);

    expect(fechas[0]).toBe('2026-11-04'); // miércoles
    expect(fechas).toHaveLength(48);
  });

  it('cuenta los meses como 4 semanas de 7 días', () => {
    const unMes: ConfiguracionMembresia = { ...MEMBRESIA, meses: 1 };
    expect(calcularTotalClases(unMes)).toBe(12);
    expect(generarFechasClases(unMes)).toHaveLength(12);
  });
});

describe('costo por clase', () => {
  it('el costo inicial es 160000 ÷ 48 ≈ 3333,33', () => {
    expect(costoInicial(MEMBRESIA)).toBeCloseTo(3333.3333, 3);
    expect(analizarMembresia(MEMBRESIA, {}, { hoy: HOY }).costoProximaClase).toBeCloseTo(
      160000 / 48,
      6,
    );
  });

  it('sube tras 1 falta a 160000 ÷ 47 ≈ 3404,26', () => {
    const [primera] = generarFechasClases(MEMBRESIA);
    const estados: EstadosClases = { [primera]: 'faltada' };
    const resumen = analizarMembresia(MEMBRESIA, estados, { hoy: HOY });

    expect(resumen.costoProximaClase).toBeCloseTo(3404.26, 1);
    expect(costoProximaClase(MEMBRESIA, 1)).toBeCloseTo(160000 / 47, 6);
  });

  it('sube tras 2 faltas a 160000 ÷ 46 ≈ 3478,26', () => {
    const [primera, segunda] = generarFechasClases(MEMBRESIA);
    const estados: EstadosClases = { [primera]: 'faltada', [segunda]: 'faltada' };
    const resumen = analizarMembresia(MEMBRESIA, estados, { hoy: HOY });

    expect(resumen.costoProximaClase).toBeCloseTo(3478.26, 1);
    expect(costoProximaClase(MEMBRESIA, 2)).toBeCloseTo(160000 / 46, 6);
  });

  it('no divide por cero: devuelve null cuando no quedan clases', () => {
    const fechas = generarFechasClases(MEMBRESIA);
    const estados = marcarTodas(fechas, 'faltada');
    const resumen = analizarMembresia(MEMBRESIA, estados, { hoy: HOY });

    expect(resumen.costoProximaClase).toBeNull();
    // La última falta se valora con la única clase que quedaba posible.
    expect(resumen.clases[resumen.clases.length - 1].costoVigente).toBe(160000);
    expect(calcularCosto(160000, 48, 48)).toBeNull();
    expect(calcularCosto(160000, 48, 60)).toBeNull();
  });
});

describe('valoración de faltas y asistencias', () => {
  it('valora la primera falta con 160000÷48 y la segunda con 160000÷47', () => {
    const [primera, segunda] = generarFechasClases(MEMBRESIA);
    const estados: EstadosClases = { [primera]: 'faltada', [segunda]: 'faltada' };
    const resumen = analizarMembresia(MEMBRESIA, estados, { hoy: HOY });

    expect(resumen.clases[0].costoVigente).toBeCloseTo(160000 / 48, 6);
    expect(resumen.clases[1].costoVigente).toBeCloseTo(160000 / 47, 6);
    expect(resumen.dineroPerdido).toBeCloseTo(160000 / 48 + 160000 / 47, 6);
    expect(resumen.faltadas).toBe(2);
    expect(resumen.pendientes).toBe(46);
    expect(resumen.dineroAprovechado).toBe(0);
  });

  it('corregir una falta a asistida recalcula todo', () => {
    const [primera] = generarFechasClases(MEMBRESIA);
    const resumen = analizarMembresia(MEMBRESIA, { [primera]: 'asistida' }, { hoy: HOY });

    expect(resumen.faltadas).toBe(0);
    expect(resumen.asistidas).toBe(1);
    expect(resumen.dineroPerdido).toBe(0);
    expect(resumen.dineroAprovechado).toBeCloseTo(160000 / 48, 6);
    expect(resumen.costoProximaClase).toBeCloseTo(160000 / 48, 6);
  });

  it('corregir una falta a pendiente la deja como no registrada', () => {
    const [primera, segunda] = generarFechasClases(MEMBRESIA);
    const conDosFaltas: EstadosClases = { [primera]: 'faltada', [segunda]: 'faltada' };
    const corregido: EstadosClases = { [segunda]: 'faltada' };
    const resumen = analizarMembresia(MEMBRESIA, corregido, { hoy: HOY });

    expect(resumen.clases[0].estado).toBe('pendiente');
    expect(resumen.faltadas).toBe(1);
    expect(resumen.pendientes).toBe(47);
    expect(resumen.dineroPerdido).toBeCloseTo(160000 / 48, 6);
    expect(resumen.dineroPerdido).not.toBeCloseTo(
      analizarMembresia(MEMBRESIA, conDosFaltas, { hoy: HOY }).dineroPerdido,
      6,
    );
  });

  it('cuenta asistidas, faltadas y pendientes en el resumen', () => {
    const [primera, segunda, tercera] = generarFechasClases(MEMBRESIA);
    const resumen = analizarMembresia(
      MEMBRESIA,
      { [primera]: 'asistida', [segunda]: 'faltada', [tercera]: 'asistida' },
      { hoy: HOY },
    );

    expect(resumen.asistidas).toBe(2);
    expect(resumen.faltadas).toBe(1);
    expect(resumen.pendientes).toBe(45);
    expect(resumen.asistidas + resumen.faltadas + resumen.pendientes).toBe(resumen.totalClases);
  });
});

describe('rachas', () => {
  it('la racha actual cuenta asistidas consecutivas hacia atrás e ignora pendientes futuras', () => {
    const fechas = generarFechasClases(MEMBRESIA);
    const estados: EstadosClases = {
      [fechas[0]]: 'asistida',
      [fechas[1]]: 'asistida',
      [fechas[2]]: 'faltada',
      [fechas[3]]: 'asistida',
      [fechas[4]]: 'asistida',
    };
    const resumen = analizarMembresia(MEMBRESIA, estados, { hoy: fechas[4] });

    expect(resumen.rachaActual).toBe(2);
    expect(resumen.mejorRacha).toBe(2);
    expect(rachaActual(resumen.clases, fechas[4])).toBe(2);
    expect(mejorRacha(resumen.clases)).toBe(2);
  });

  it('una clase pasada sin registrar corta la racha', () => {
    const fechas = generarFechasClases(MEMBRESIA);
    const estados: EstadosClases = {
      [fechas[0]]: 'asistida',
      [fechas[2]]: 'asistida',
      [fechas[3]]: 'asistida',
    };
    const resumen = analizarMembresia(MEMBRESIA, estados, { hoy: fechas[3] });

    expect(resumen.rachaActual).toBe(2);
    expect(resumen.mejorRacha).toBe(2);
  });

  it('la mejor racha recorre todo el historial aunque la actual sea menor', () => {
    const fechas = generarFechasClases(MEMBRESIA);
    const estados: EstadosClases = {
      [fechas[0]]: 'asistida',
      [fechas[1]]: 'asistida',
      [fechas[2]]: 'asistida',
      [fechas[3]]: 'faltada',
      [fechas[4]]: 'asistida',
    };
    const resumen = analizarMembresia(MEMBRESIA, estados, { hoy: '2026-11-12' });

    expect(resumen.rachaActual).toBe(1);
    expect(resumen.mejorRacha).toBe(3);
  });

  it('la racha actual queda en 0 si la última clase registrada fue una falta', () => {
    const fechas = generarFechasClases(MEMBRESIA);
    const estados: EstadosClases = {
      [fechas[0]]: 'asistida',
      [fechas[1]]: 'asistida',
      [fechas[2]]: 'faltada',
    };
    const resumen = analizarMembresia(MEMBRESIA, estados, { hoy: fechas[2] });

    expect(resumen.rachaActual).toBe(0);
    expect(resumen.mejorRacha).toBe(2);
  });

  it('ignora la clase de hoy sin registrar y corta en una clase pasada sin registrar', () => {
    const fechas = generarFechasClases(MEMBRESIA);
    const estados: EstadosClases = {
      [fechas[0]]: 'asistida',
      [fechas[2]]: 'asistida',
      [fechas[3]]: 'asistida',
    };
    // Hoy es fechas[4] y sigue pendiente: la racha se cuenta desde fechas[3].
    const resumen = analizarMembresia(MEMBRESIA, estados, { hoy: fechas[4] });

    expect(resumen.clases[4].estado).toBe('pendiente');
    expect(resumen.rachaActual).toBe(2);
    expect(resumen.mejorRacha).toBe(2);
  });
});

describe('progreso semanal', () => {
  it('cuenta las clases de la semana en curso de lunes a domingo', () => {
    const fechas = generarFechasClases(MEMBRESIA);
    const resumen = analizarMembresia(MEMBRESIA, { [fechas[0]]: 'asistida' }, { hoy: '2026-11-04' });

    expect(resumen.progresoSemanal).toEqual({
      inicio: '2026-11-02',
      fin: '2026-11-08',
      dentroDelPeriodo: true,
      asistidas: 1,
      programadas: 3,
      pendientesPorVenir: 2,
    });
  });

  it('no muestra clases cuando hoy está fuera del periodo', () => {
    const resumen = analizarMembresia(MEMBRESIA, {}, { hoy: '2027-03-01' });

    expect(resumen.progresoSemanal.dentroDelPeriodo).toBe(false);
    expect(resumen.progresoSemanal.programadas).toBe(0);
    expect(resumen.progresoSemanal.asistidas).toBe(0);
  });
});

describe('utilidades de fecha y moneda', () => {
  it('convierte fechas sin corrimientos de zona horaria', () => {
    expect(formatearFechaISO(parsearFecha('2026-11-02'))).toBe('2026-11-02');
    expect(sumarDias('2026-11-30', 1)).toBe('2026-12-01');
    expect(sumarDias('2027-01-01', -1)).toBe('2026-12-31');
    expect(diaDeSemana('2026-11-02')).toBe(1);
  });

  it('calcula la semana de lunes a domingo', () => {
    expect(inicioDeSemana('2026-11-05')).toBe('2026-11-02');
    expect(finDeSemana('2026-11-05')).toBe('2026-11-08');
    expect(inicioDeSemana('2026-11-08')).toBe('2026-11-02'); // domingo
  });

  it('formatea pesos sin decimales con separador de miles', () => {
    expect(formatearMoneda(160000)).toBe('$160.000');
    expect(formatearMoneda(3333.3333)).toBe('$3.333');
    expect(formatearMoneda(3404.26)).toBe('$3.404');
    expect(formatearMoneda(null)).toBe('—');
  });
});
