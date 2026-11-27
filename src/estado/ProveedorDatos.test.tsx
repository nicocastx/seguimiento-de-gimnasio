// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { CLAVE_ALMACENAMIENTO, type DocumentoApp } from '../datos/documento';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 2, 12));
  localStorage.clear();
  window.location.hash = '';
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('escrituras encadenadas con el proveedor real', () => {
  it('marcar una clase que desbloquea un logro conserva la asistencia y el logro visto', async () => {
    const inicial: DocumentoApp = {
      version: 2,
      membresia: { precio: 160000, fechaInicio: '2026-11-02', meses: 4, diasSemana: [1, 3, 5] },
      estadosClases: {},
      logrosVistos: [],
    };
    localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(inicial));

    render(<App />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('button', { name: 'Fui hoy' }));

    const guardado = JSON.parse(localStorage.getItem(CLAVE_ALMACENAMIENTO) as string) as DocumentoApp;
    expect(guardado.estadosClases['2026-11-02']).toBe('asistida');
    expect(guardado.logrosVistos).toContain('primer-paso');

    await usuario.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByRole('heading', { level: 1, name: '¡Hecho!' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Fui hoy' })).toBeNull();
  });
});
