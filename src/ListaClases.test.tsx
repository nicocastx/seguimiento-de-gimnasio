// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { CLAVE_ALMACENAMIENTO, type DocumentoApp } from './datos/documento';
import {
  diaDeSemana,
  formatearFechaCorta,
  formatearMoneda,
  generarFechasClases,
  hoyISO,
  nombreDiaSemana,
  sumarDias,
} from './logica';

/**
 * Membresía de 8 clases que empieza 28 días atrás y va un solo día por semana:
 * 4 clases pasadas, 1 de hoy y 3 futuras. Precio 80000 → $10.000 por clase.
 */
function crearDocumento(): DocumentoApp {
  const hoy = hoyISO();
  const fechaInicio = sumarDias(hoy, -28);

  return {
    version: 2,
    membresia: {
      precio: 80000,
      fechaInicio,
      meses: 2,
      diasSemana: [diaDeSemana(fechaInicio)],
    },
    estadosClases: {},
    logrosVistos: [],
  };
}

function sembrarDocumento(documento: DocumentoApp) {
  localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(documento));
}

function leerEstados(): Record<string, string> {
  const crudo = localStorage.getItem(CLAVE_ALMACENAMIENTO);
  if (crudo === null) {
    throw new Error('No hay documento guardado');
  }
  return (JSON.parse(crudo) as DocumentoApp).estadosClases;
}

function filas() {
  return screen.getAllByRole('listitem');
}

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '#calendario';
});

afterEach(() => {
  cleanup();
});

describe('lista de clases', () => {
  it('muestra las clases ordenadas con fecha, día, estado y costo vigente', () => {
    const documento = crearDocumento();
    const fechas = generarFechasClases(documento.membresia);
    sembrarDocumento(documento);

    render(<App />);

    expect(screen.getByRole('heading', { name: 'Todas las clases' })).toBeTruthy();
    const items = filas();
    expect(items).toHaveLength(8);

    expect(items[0].textContent).toContain(formatearFechaCorta(fechas[0]));
    expect(items[0].textContent).toContain(nombreDiaSemana(fechas[0]));
    expect(items[0].textContent).toContain(formatearMoneda(80000 / 8));
    expect(within(items[0]).getByText('Sin registrar')).toBeTruthy();

    expect(items[items.length - 1].textContent).toContain(
      formatearFechaCorta(fechas[fechas.length - 1]),
    );
    expect(within(items[items.length - 1]).getByText('Pendiente')).toBeTruthy();
  });

  it('permite marcar hoy y días pasados, pero no las clases futuras', () => {
    const documento = crearDocumento();
    const fechas = generarFechasClases(documento.membresia);
    const hoy = hoyISO();
    const indiceHoy = fechas.indexOf(hoy);
    sembrarDocumento(documento);

    render(<App />);

    const items = filas();
    const botonHoy = within(items[indiceHoy]).getByRole('button', { name: 'Asistí' });
    expect((botonHoy as HTMLButtonElement).disabled).toBe(false);

    const botonPasado = within(items[0]).getByRole('button', { name: 'Falté' });
    expect((botonPasado as HTMLButtonElement).disabled).toBe(false);

    for (const item of items.slice(indiceHoy + 1)) {
      expect((within(item).getByRole('button', { name: 'Asistí' }) as HTMLButtonElement).disabled).toBe(true);
      expect((within(item).getByRole('button', { name: 'Falté' }) as HTMLButtonElement).disabled).toBe(true);
    }
  });

  it('guarda cada cambio de inmediato y lo conserva al recargar', async () => {
    const documento = crearDocumento();
    const fechas = generarFechasClases(documento.membresia);
    const hoy = hoyISO();
    sembrarDocumento(documento);

    const usuario = userEvent.setup();
    const { unmount } = render(<App />);

    const indiceHoy = fechas.indexOf(hoy);
    await usuario.click(within(filas()[indiceHoy]).getByRole('button', { name: 'Asistí' }));

    expect(leerEstados()).toEqual({ [hoy]: 'asistida' });
    expect(within(filas()[indiceHoy]).getByText('Asistida')).toBeTruthy();

    unmount();
    render(<App />);

    expect(within(filas()[indiceHoy]).getByText('Asistida')).toBeTruthy();
    expect(leerEstados()).toEqual({ [hoy]: 'asistida' });
  });

  it('cambia el estado con el otro botón y lo deshace a pendiente', async () => {
    const documento = crearDocumento();
    const fechas = generarFechasClases(documento.membresia);
    const primeraFecha = fechas[0];
    sembrarDocumento(documento);

    const usuario = userEvent.setup();
    render(<App />);

    await usuario.click(within(filas()[0]).getByRole('button', { name: 'Falté' }));

    expect(within(filas()[0]).getByText('Faltada')).toBeTruthy();
    expect(leerEstados()).toEqual({ [primeraFecha]: 'faltada' });
    // La falta encarece la clase siguiente: 80000 ÷ 7 ≈ $11.429.
    expect(within(filas()[1]).getByText(formatearMoneda(80000 / 7))).toBeTruthy();

    await usuario.click(within(filas()[0]).getByRole('button', { name: 'Asistí' }));

    expect(within(filas()[0]).getByText('Asistida')).toBeTruthy();
    expect(leerEstados()).toEqual({ [primeraFecha]: 'asistida' });
    expect(within(filas()[1]).getByText(formatearMoneda(80000 / 8))).toBeTruthy();

    await usuario.click(within(filas()[0]).getByRole('button', { name: 'Deshacer' }));

    expect(within(filas()[0]).getByText('Sin registrar')).toBeTruthy();
    expect(leerEstados()).toEqual({});
    expect(within(filas()[0]).queryByRole('button', { name: 'Deshacer' })).toBeNull();
  });

  it('no marca nada al pulsar los botones deshabilitados de una clase futura', async () => {
    const documento = crearDocumento();
    const fechas = generarFechasClases(documento.membresia);
    const hoy = hoyISO();
    const indiceHoy = fechas.indexOf(hoy);
    sembrarDocumento(documento);

    const usuario = userEvent.setup();
    render(<App />);

    const futura = filas()[indiceHoy + 1];
    await usuario.click(within(futura).getByRole('button', { name: 'Asistí' }));
    await usuario.click(within(futura).getByRole('button', { name: 'Falté' }));

    expect(leerEstados()).toEqual({});
    expect(within(futura).getByText('Pendiente')).toBeTruthy();
  });
});
