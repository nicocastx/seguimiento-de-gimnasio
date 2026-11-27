// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { CLAVE_ALMACENAMIENTO, type DocumentoApp } from './datos/documento';
import {
  diaDeSemana,
  formatearMoneda,
  generarFechasClases,
  hoyISO,
  sumarDias,
  type ConfiguracionMembresia,
} from './logica';

function sembrar(documento: DocumentoApp) {
  localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(documento));
}

function texto(selector: string): string {
  return document.querySelector(selector)?.textContent ?? '';
}

/** Membresía de 4 meses y 3 días por semana (48 clases) que ya empezó. */
function ejemplo160000(): ConfiguracionMembresia {
  const inicio = sumarDias(hoyISO(), -28);
  return {
    precio: 160000,
    fechaInicio: inicio,
    meses: 4,
    diasSemana: [
      diaDeSemana(inicio),
      diaDeSemana(sumarDias(inicio, 2)),
      diaDeSemana(sumarDias(inicio, 4)),
    ],
  };
}

/** 8 clases (2 meses, 1 día por semana); 5 ya pasaron o son de hoy. */
function documentoDe8Clases(): DocumentoApp {
  const inicio = sumarDias(hoyISO(), -28);
  return {
    version: 2,
    membresia: {
      precio: 80000,
      fechaInicio: inicio,
      meses: 2,
      diasSemana: [diaDeSemana(inicio)],
    },
    estadosClases: {},
    logrosVistos: [],
  };
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe('panel motivador', () => {
  it('muestra el ejemplo sin faltas: costo mínimo, sin cambios y vas perfecto', () => {
    sembrar({ version: 2, membresia: ejemplo160000(), estadosClases: {}, logrosVistos: [] });

    render(<App />);

    expect(texto('.destacado-valor')).toBe('$3.333');
    expect(texto('.destacado-aumento strong')).toBe('Sin cambios');
    expect(texto('.dinero-perdido .dinero-valor')).toBe('$0');
    expect(texto('.dinero-aprovechado .dinero-valor')).toBe('$0');
    expect(screen.getByText('0 de 48 clases')).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');
    expect(screen.getByRole('status').textContent).toBe(
      '¡Vas perfecto! Cada clase te cuesta lo mínimo.',
    );

    expect(screen.getByText('Clases asistidas').nextElementSibling?.textContent).toBe('0');
    expect(screen.getByText('Clases faltadas').nextElementSibling?.textContent).toBe('0');
    expect(screen.getByText('Clases restantes').nextElementSibling?.textContent).toBe('48');
  });

  it('con una falta sube el costo de la próxima clase y muestra dinero perdido', () => {
    const membresia = ejemplo160000();
    const primeraClase = generarFechasClases(membresia)[0];
    sembrar({
      version: 2,
      membresia,
      estadosClases: { [primeraClase]: 'faltada' },
      logrosVistos: [],
    });

    render(<App />);

    expect(texto('.destacado-valor')).toBe('$3.404');
    expect(texto('.destacado-aumento strong')).toBe('+$71 (+2,1%)');
    // La primera falta se valora con el costo inicial: 160000 ÷ 48.
    expect(texto('.dinero-perdido .dinero-valor')).toBe(formatearMoneda(160000 / 48));
    expect(screen.getByText('0 de 48 clases')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(
      'Faltar te costó $3.333. La próxima clase ya vale $3.404: ¡ve hoy!',
    );
    expect(screen.getByText('Clases faltadas').nextElementSibling?.textContent).toBe('1');
    expect(screen.getByText('Clases restantes').nextElementSibling?.textContent).toBe('47');
  });

  it('actualiza los números al marcar asistencia sin recargar', async () => {
    sembrar(documentoDe8Clases());
    const usuario = userEvent.setup();

    render(<App />);

    expect(texto('.destacado-valor')).toBe('$10.000');
    expect(screen.getByText('0 de 8 clases')).toBeTruthy();

    const filas = () => screen.getAllByRole('listitem');
    await usuario.click(within(filas()[0]).getByRole('button', { name: 'Falté' }));

    expect(texto('.destacado-valor')).toBe('$11.429');
    expect(texto('.destacado-aumento strong')).toBe('+$1.429 (+14,3%)');
    expect(texto('.dinero-perdido .dinero-valor')).toBe('$10.000');
    expect(screen.getByText('0 de 8 clases')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(
      'Faltar te costó $10.000. La próxima clase ya vale $11.429: ¡ve hoy!',
    );

    // Corregir la falta devuelve el costo y el mensaje de perfección.
    await usuario.click(within(filas()[0]).getByRole('button', { name: 'Asistí' }));

    expect(texto('.destacado-valor')).toBe('$10.000');
    expect(texto('.destacado-aumento strong')).toBe('Sin cambios');
    expect(texto('.dinero-perdido .dinero-valor')).toBe('$0');
    expect(texto('.dinero-aprovechado .dinero-valor')).toBe('$10.000');
    expect(screen.getByText('1 de 8 clases')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(
      '¡Vas perfecto! Cada clase te cuesta lo mínimo.',
    );

    // Si la última registrada no es una falta, el mensaje habla de pérdidas.
    await usuario.click(within(filas()[0]).getByRole('button', { name: 'Falté' }));
    await usuario.click(within(filas()[1]).getByRole('button', { name: 'Asistí' }));

    expect(screen.getByRole('status').textContent).toBe(
      'Llevas $10.000 perdidos. Cada clase a la que vas lo compensa.',
    );
  });

  it('avisa cuando la membresía está completada y llena la barra de progreso', () => {
    const inicio = sumarDias(hoyISO(), -28);
    const membresia: ConfiguracionMembresia = {
      precio: 80000,
      fechaInicio: inicio,
      meses: 1,
      diasSemana: [diaDeSemana(inicio)],
    };
    const fechas = generarFechasClases(membresia);
    expect(fechas).toHaveLength(4);

    sembrar({
      version: 2,
      membresia,
      estadosClases: {
        [fechas[0]]: 'asistida',
        [fechas[1]]: 'asistida',
        [fechas[2]]: 'faltada',
        [fechas[3]]: 'asistida',
      },
      logrosVistos: [],
    });

    render(<App />);

    expect(screen.getByRole('status').textContent).toBe(
      '¡Membresía completada! Asististe a 3 de 4 clases.',
    );
    expect(screen.getByText('3 de 4 clases')).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('75');
    expect(screen.getByText('Clases restantes').nextElementSibling?.textContent).toBe('0');
    expect(texto('.dinero-perdido .dinero-valor')).toBe(formatearMoneda(80000 / 4));
  });
});
