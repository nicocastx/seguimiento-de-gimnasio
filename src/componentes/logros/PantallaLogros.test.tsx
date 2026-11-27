// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { DocumentoApp } from '../../datos/documento';
import { analizarMembresia, formatearFechaCorta, type EstadosClases } from '../../logica';
import PantallaLogros from './PantallaLogros';

const MEMBRESIA = { precio: 160000, fechaInicio: '2026-11-02', meses: 4, diasSemana: [1, 3, 5] as [1, 3, 5] };
const ESTADOS: EstadosClases = {
  '2026-11-02': 'asistida',
  '2026-11-04': 'faltada',
  '2026-11-06': 'asistida',
};

function montar(hoy: string, estados: EstadosClases = ESTADOS) {
  const documento: DocumentoApp = { version: 2, membresia: MEMBRESIA, estadosClases: estados, logrosVistos: [] };
  const resumen = analizarMembresia(MEMBRESIA, estados, { hoy });
  render(<PantallaLogros documento={documento} resumen={resumen} hoy={hoy} />);
}

function seccion(titulo: string): HTMLElement {
  const h2 = screen.getByRole('heading', { level: 2, name: titulo });
  return h2.parentElement as HTMLElement;
}

afterEach(cleanup);

describe('PantallaLogros', () => {
  it('muestra el contador de desbloqueados', () => {
    montar('2026-11-09');
    expect(screen.getByRole('heading', { level: 1, name: /Logros/ })).toBeTruthy();
    expect(screen.getByText('2 de 12')).toBeTruthy();
  });

  it('ordena los desbloqueados del más reciente al más antiguo con su fecha', () => {
    montar('2026-11-09');
    const sec = seccion('Desbloqueados');
    const texto = sec.textContent ?? '';
    expect(texto.indexOf('Volviste')).toBeGreaterThanOrEqual(0);
    expect(texto.indexOf('Volviste')).toBeLessThan(texto.indexOf('Primer paso'));
    expect(within(sec).getByText(formatearFechaCorta('2026-11-06'))).toBeTruthy();
    expect(within(sec).getByText(formatearFechaCorta('2026-11-02'))).toBeTruthy();
  });

  it('el siguiente logro es el bloqueado de mayor proporción', () => {
    montar('2026-11-09');
    expect(screen.getByText('Siguiente logro')).toBeTruthy();
    const barra = screen.getByRole('progressbar', { name: 'Racha de 5' });
    expect(barra.getAttribute('aria-valuenow')).toBe('1');
    expect(barra.getAttribute('aria-valuemax')).toBe('5');
    expect(screen.getByText('faltan 4')).toBeTruthy();
  });

  it('lista los bloqueados bajo Por desbloquear', () => {
    montar('2026-11-09');
    const sec = seccion('Por desbloquear');
    expect(within(sec).getByText('Membresía sin faltas')).toBeTruthy();
    expect(within(sec).queryByText('Volviste')).toBeNull();
  });

  it('un logro desbloqueado nunca muestra progreso aunque haya retrocedido', () => {
    montar('2026-11-16', {
      '2026-11-02': 'asistida',
      '2026-11-04': 'asistida',
      '2026-11-06': 'asistida',
      '2026-11-09': 'asistida',
      '2026-11-11': 'asistida',
      '2026-11-13': 'faltada',
    });
    const sec = seccion('Desbloqueados');
    expect(within(sec).getByText('Racha de 5')).toBeTruthy();
    expect(screen.queryByText(/^0 de 5/)).toBeNull();
    expect(within(sec).queryByText(/^\d+ de \d+/)).toBeNull();
    expect(within(sec).queryByRole('progressbar')).toBeNull();
  });
});
