// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { CLAVE_ALMACENAMIENTO, type DocumentoApp } from './datos/documento';
import {
  analizarMembresia,
  finDeSemana,
  generarFechasClases,
  hoyISO,
  inicioDeSemana,
  sumarDias,
  type ConfiguracionMembresia,
  type EstadosClases,
} from './logica';

function sembrar(documento: DocumentoApp) {
  localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(documento));
}

/** Tarjeta de constancia que contiene la etiqueta indicada. */
function tarjeta(etiqueta: string): HTMLElement {
  return screen.getByText(etiqueta).parentElement as HTMLElement;
}

/** Membresía de 4 semanas, con clase todos los días, que empezó hace 14 días. */
function membresiaDeCuatroSemanas(): ConfiguracionMembresia {
  return {
    precio: 80000,
    fechaInicio: sumarDias(hoyISO(), -14),
    meses: 1,
    diasSemana: [0, 1, 2, 3, 4, 5, 6],
  };
}

function estadosDe(fechas: string[], estado: 'asistida' | 'faltada'): EstadosClases {
  return Object.fromEntries(fechas.map((fecha) => [fecha, estado])) as EstadosClases;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe('constancia: racha y meta semanal', () => {
  it('muestra la racha actual, la mejor racha y el avance de la semana', () => {
    const membresia = membresiaDeCuatroSemanas();
    const fechas = generarFechasClases(membresia);
    const inicioSemana = inicioDeSemana(hoyISO());

    // Todo lo anterior a la semana en curso quedó como asistido.
    const estados = estadosDe(fechas.filter((fecha) => fecha < inicioSemana), 'asistida');
    const resumen = analizarMembresia(membresia, estados);

    sembrar({ version: 2, membresia, estadosClases: estados, logrosVistos: [] });
    render(<App />);

    expect(resumen.rachaActual).toBeGreaterThan(0);
    expect(within(tarjeta('Racha actual')).getByText(String(resumen.rachaActual))).toBeTruthy();
    expect(within(tarjeta('Racha actual')).getByText(/clases consecutivas/)).toBeTruthy();
    expect(within(tarjeta('Mejor racha')).getByText(String(resumen.mejorRacha))).toBeTruthy();
    expect(
      within(tarjeta('Meta semanal')).getByText(
        `${resumen.progresoSemanal.asistidas}/${resumen.progresoSemanal.programadas} clases`,
      ),
    ).toBeTruthy();
    expect(within(tarjeta('Meta semanal')).getByText(/Semana del/)).toBeTruthy();
  });

  it('avisa "¡Meta semanal cumplida!" cuando la semana queda completa', () => {
    const membresia = membresiaDeCuatroSemanas();
    const fechas = generarFechasClases(membresia);
    const finSemana = finDeSemana(hoyISO());

    const estados = estadosDe(
      fechas.filter((fecha) => fecha <= finSemana),
      'asistida',
    );
    const resumen = analizarMembresia(membresia, estados);

    sembrar({ version: 2, membresia, estadosClases: estados, logrosVistos: [] });
    render(<App />);

    expect(resumen.progresoSemanal.asistidas).toBe(resumen.progresoSemanal.programadas);
    expect(within(tarjeta('Meta semanal')).getByText('¡Meta semanal cumplida!')).toBeTruthy();
    expect(within(tarjeta('Meta semanal')).getByText('7/7 clases')).toBeTruthy();
    expect(within(tarjeta('Racha actual')).getByText(String(resumen.rachaActual))).toBeTruthy();
  });

  it('indica "Sin clases programadas esta semana" si hoy está fuera del periodo', () => {
    const membresia: ConfiguracionMembresia = {
      precio: 80000,
      fechaInicio: sumarDias(hoyISO(), -60),
      meses: 1,
      diasSemana: [1, 3, 5],
    };

    sembrar({ version: 2, membresia, estadosClases: {}, logrosVistos: [] });
    render(<App />);

    expect(within(tarjeta('Meta semanal')).getByText('Sin clases programadas esta semana')).toBeTruthy();
    expect(
      within(tarjeta('Meta semanal')).getByText('Hoy está fuera del periodo de la membresía'),
    ).toBeTruthy();
    expect(document.querySelector('.aviso-semanal')).toBeNull();
  });
});
