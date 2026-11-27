// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DocumentoApp } from '../../datos/documento';
import { analizarMembresia, type EstadosClases } from '../../logica';
import PantallaHoy from './PantallaHoy';

const MEMBRESIA = { precio: 160000, fechaInicio: '2026-11-02', meses: 4, diasSemana: [1, 3, 5] as [1, 3, 5] };
const ESTADOS: EstadosClases = {
  '2026-11-02': 'asistida',
  '2026-11-04': 'faltada',
  '2026-11-06': 'asistida',
};

function montar(hoy: string, estados: EstadosClases = ESTADOS) {
  const documento: DocumentoApp = {
    version: 2,
    membresia: MEMBRESIA,
    estadosClases: estados,
    logrosVistos: [],
  };
  const onCambiarEstado = vi.fn();
  const onLogrosVistos = vi.fn();
  const props = { documento, hoy, onCambiarEstado, onLogrosVistos };
  const resumen = analizarMembresia(MEMBRESIA, estados, { hoy });
  const vista = render(<PantallaHoy {...props} resumen={resumen} />);
  const actualizar = (nuevos: EstadosClases) =>
    vista.rerender(
      <PantallaHoy
        {...props}
        documento={{ ...documento, estadosClases: nuevos }}
        resumen={analizarMembresia(MEMBRESIA, nuevos, { hoy })}
      />,
    );
  return { onCambiarEstado, actualizar };
}

afterEach(cleanup);

describe('PantallaHoy', () => {
  it('toca: título, racha, botón y tarjeta de riesgo', async () => {
    const { onCambiarEstado } = montar('2026-11-09');

    expect(screen.getByRole('heading', { level: 1, name: 'Hoy toca entrenar' })).toBeTruthy();
    expect(screen.getByText('clases seguidas')).toBeTruthy();
    expect(screen.getByText('Tu mejor racha: 1')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Fui hoy' })).toBeTruthy();

    const riesgo = screen.getByText('Si faltas hoy').closest('section') as HTMLElement;
    expect(within(riesgo).getByText('$3.404')).toBeTruthy();
    expect(within(riesgo).getByText('$3.478')).toBeTruthy();
    expect(within(riesgo).getByText('1 → 0')).toBeTruthy();
    expect(within(riesgo).getByText('perdida')).toBeTruthy();

    await userEvent.setup().click(screen.getByRole('button', { name: 'No fui hoy' }));
    expect(onCambiarEstado).toHaveBeenCalledWith('2026-11-09', 'faltada');
  });

  it('toca con racha 0: la tarjeta de riesgo no muestra la fila de racha', () => {
    montar('2026-11-06', { '2026-11-02': 'asistida', '2026-11-04': 'faltada' });

    const riesgo = screen.getByText('Si faltas hoy').closest('section') as HTMLElement;
    expect(within(riesgo).getByText(/Pierdes/)).toBeTruthy();
    expect(within(riesgo).getByText(/Cada clase pasa a/)).toBeTruthy();
    expect(within(riesgo).queryByText(/Tu racha/)).toBeNull();
  });

  it('toca: Fui hoy marca asistida', async () => {
    const { onCambiarEstado } = montar('2026-11-09');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Fui hoy' }));
    expect(onCambiarEstado).toHaveBeenCalledWith('2026-11-09', 'asistida');
  });

  it('asistida: ¡Hecho! con meta semanal y próxima clase', () => {
    montar('2026-11-09', { ...ESTADOS, '2026-11-09': 'asistida' });

    expect(screen.getByRole('heading', { level: 1, name: '¡Hecho!' })).toBeTruthy();
    expect(screen.getByText('Esta semana: 1 de 3')).toBeTruthy();
    expect(screen.getByText('Próxima clase')).toBeTruthy();
    expect(screen.getByText('Tu mejor racha: 2')).toBeTruthy();
  });

  it('faltada: cuánto costó y botón para corregir', async () => {
    const { onCambiarEstado } = montar('2026-11-09', { ...ESTADOS, '2026-11-09': 'faltada' });

    expect(screen.getByRole('heading', { level: 1, name: 'Hoy no fuiste' })).toBeTruthy();
    expect(screen.getByText('$3.404').closest('p')?.textContent).toBe('Faltar te costó $3.404');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sí, fui' }));
    expect(onCambiarEstado).toHaveBeenCalledWith('2026-11-09', 'asistida');
  });

  it('descanso: racha, meta semanal y próxima clase con fecha y costo', () => {
    montar('2026-11-10');

    expect(screen.getByRole('heading', { level: 1, name: 'Hoy descansas' })).toBeTruthy();
    expect(screen.getByText('Esta semana: 0 de 3')).toBeTruthy();
    expect(screen.getByText('Tu mejor racha: 1')).toBeTruthy();
    expect(screen.getByText('Miércoles 11')).toBeTruthy();
    expect(screen.queryByText('Si faltas hoy')).toBeNull();
  });

  it('antes de empezar y terminada', () => {
    montar('2026-11-01');
    expect(screen.getByRole('heading', { level: 1, name: 'Hoy descansas' })).toBeTruthy();
    expect(screen.getByText(/Tu membresía empieza el/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Fui hoy' })).toBeNull();
    cleanup();

    montar('2027-03-01');
    expect(screen.getByRole('heading', { level: 1, name: 'Membresía terminada' })).toBeTruthy();
    expect(screen.getByText('Asististe a 2 de 48 clases')).toBeTruthy();
    expect(screen.queryByText('Si faltas hoy')).toBeNull();
  });

  it('clases olvidadas: pregunta la más antigua, cuenta el resto y avanza', async () => {
    const { onCambiarEstado, actualizar } = montar('2026-11-25', {});

    expect(screen.getByText('¿Fuiste el lunes 2?')).toBeTruthy();
    expect(screen.getByText('y 9 más')).toBeTruthy();
    expect(screen.getByText('No lo marcaste y tu racha depende de esto.')).toBeTruthy();

    await userEvent.setup().click(screen.getByRole('button', { name: 'No fui' }));
    expect(onCambiarEstado).toHaveBeenCalledWith('2026-11-02', 'faltada');

    actualizar({ '2026-11-02': 'faltada' });
    expect(screen.getByText('¿Fuiste el miércoles 4?')).toBeTruthy();
    expect(screen.getByText('y 8 más')).toBeTruthy();
  });
});
