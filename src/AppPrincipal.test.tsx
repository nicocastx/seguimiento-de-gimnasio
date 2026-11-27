// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { CLAVE_ALMACENAMIENTO, type DocumentoApp } from './datos/documento';

const documento: DocumentoApp = {
  version: 2,
  membresia: { precio: 160000, fechaInicio: '2026-11-02', meses: 1, diasSemana: [1, 3, 5] },
  estadosClases: {},
  logrosVistos: [],
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 9, 12));
  localStorage.clear();
  localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(documento));
  window.location.hash = '';
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('AppPrincipal', () => {
  it('muestra la pestaña Hoy al abrir con un documento guardado', () => {
    render(<App />);

    expect(screen.getByRole('button', { name: 'Hoy' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('heading', { level: 1, name: 'Hoy toca entrenar' })).toBeTruthy();
  });

  it('al pulsar Progreso cambia el hash y la pestaña activa', async () => {
    const usuario = userEvent.setup();
    render(<App />);

    await usuario.click(screen.getByRole('button', { name: 'Progreso' }));

    expect(window.location.hash).toBe('#progreso');
    expect(screen.getByRole('button', { name: 'Hoy' }).getAttribute('aria-current')).toBeNull();
    expect(screen.getByRole('button', { name: 'Progreso' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('heading', { level: 1, name: 'Tu progreso' })).toBeTruthy();
  });

  it('la barra tiene la etiqueta de secciones y cinco pestañas', () => {
    render(<App />);

    const nav = screen.getByRole('navigation', { name: 'Secciones de la aplicación' });
    expect(nav.querySelectorAll('button')).toHaveLength(5);
  });
});
