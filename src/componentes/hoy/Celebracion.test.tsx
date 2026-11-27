// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { migrarDocumento, type DocumentoApp } from '../../datos/documento';
import { analizarMembresia, type EstadosClases } from '../../logica';
import PantallaHoy from './PantallaHoy';

const MEMBRESIA = { precio: 160000, fechaInicio: '2026-11-02', meses: 4, diasSemana: [1, 3, 5] as [1, 3, 5] };
const ESTADOS: EstadosClases = {
  '2026-11-02': 'asistida',
  '2026-11-04': 'faltada',
  '2026-11-06': 'asistida',
};
const HOY = '2026-11-09';

function montar(documento: DocumentoApp, hoy = HOY) {
  const onCambiarEstado = vi.fn();
  const onLogrosVistos = vi.fn();
  const resumen = analizarMembresia(documento.membresia, documento.estadosClases, { hoy });
  render(
    <PantallaHoy
      documento={documento}
      resumen={resumen}
      hoy={hoy}
      onCambiarEstado={onCambiarEstado}
      onLogrosVistos={onLogrosVistos}
    />,
  );
  return { onCambiarEstado, onLogrosVistos };
}

const doc = (vistos: string[] = ['primer-paso', 'volviste'], estados = ESTADOS): DocumentoApp => ({
  version: 2,
  membresia: MEMBRESIA,
  estadosClases: estados,
  logrosVistos: vistos,
});

function mockMatchMedia(reduce: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: reduce && query.includes('reduce'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

beforeEach(() => {
  mockMatchMedia(false);
  Object.defineProperty(navigator, 'vibrate', { value: vi.fn(), configurable: true });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Celebración', () => {
  it('Fui hoy marca asistida y muestra ¡Hecho! con la racha', async () => {
    const { onCambiarEstado } = montar(doc());
    await userEvent.setup().click(screen.getByRole('button', { name: 'Fui hoy' }));

    expect(onCambiarEstado).toHaveBeenCalledWith(HOY, 'asistida');
    expect(screen.getByRole('heading', { name: '¡Hecho!' })).toBeTruthy();
    expect(screen.getByText('+1 clase seguida')).toBeTruthy();
    expect(screen.getByText('¡Nuevo récord!')).toBeTruthy();
    expect(screen.getByText('+$3.404')).toBeTruthy();
    expect(await screen.findByText("Total aprovechado: $10.142")).toBeTruthy();
    expect(screen.getByTestId('confeti')).toBeTruthy();
    expect(navigator.vibrate).toHaveBeenCalledWith(60);
    expect(screen.queryByText('Logro desbloqueado')).toBeNull();
  });

  it('Deshacer vuelve a pendiente y a Hoy toca entrenar', async () => {
    const { onCambiarEstado } = montar(doc());
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('button', { name: 'Fui hoy' }));
    await usuario.click(screen.getByRole('button', { name: 'Deshacer' }));

    expect(onCambiarEstado).toHaveBeenLastCalledWith(HOY, 'pendiente');
    expect(screen.getByRole('heading', { name: 'Hoy toca entrenar' })).toBeTruthy();
  });

  it('con logros nuevos los muestra y avisa con sus ids', async () => {
    const { onLogrosVistos } = montar(doc([]));
    await userEvent.setup().click(screen.getByRole('button', { name: 'Fui hoy' }));

    expect(screen.getByText('Logro desbloqueado')).toBeTruthy();
    expect(screen.getByText('Primer paso')).toBeTruthy();
    expect(onLogrosVistos).toHaveBeenCalledTimes(1);
    expect(onLogrosVistos.mock.calls[0][0]).toContain('primer-paso');
  });

  it('un v1 importado con logros ya desbloqueados no los celebra de nuevo', async () => {
    const hoy = '2026-11-16';
    const estados: EstadosClases = {
      '2026-11-02': 'asistida',
      '2026-11-04': 'asistida',
      '2026-11-06': 'asistida',
      '2026-11-09': 'asistida',
      '2026-11-11': 'asistida',
      '2026-11-13': 'asistida',
    };
    const documento = migrarDocumento({ version: 1, membresia: MEMBRESIA, estadosClases: estados }, hoy);
    expect(documento?.logrosVistos).toContain('racha-5');

    const { onLogrosVistos } = montar(documento as DocumentoApp, hoy);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Fui hoy' }));

    expect(screen.getByText('+1 clase seguida')).toBeTruthy();
    expect(screen.queryByText('Logro desbloqueado')).toBeNull();
    expect(onLogrosVistos).not.toHaveBeenCalled();
  });

  it('con movimiento reducido no hay confeti', async () => {
    mockMatchMedia(true);
    montar(doc());
    await userEvent.setup().click(screen.getByRole('button', { name: 'Fui hoy' }));

    expect(screen.getByText('+1 clase seguida')).toBeTruthy();
    expect(screen.queryByTestId('confeti')).toBeNull();
  });

  it('Sí, fui a una clase olvidada muestra la banda corta sin confeti y se cierra a los 4 s', () => {
    vi.useFakeTimers();
    const { onCambiarEstado } = montar(doc(['primer-paso', 'volviste'], { '2026-11-02': 'asistida' }));

    act(() => {
      screen.getByRole('button', { name: 'Sí, fui' }).click();
    });
    expect(onCambiarEstado).toHaveBeenCalledWith('2026-11-04', 'asistida');
    // Queda el 6 sin marcar: la racha no sube todavía.
    expect(screen.getByText('Te quedan 1 por responder: tu racha se recalcula')).toBeTruthy();
    expect(screen.queryByTestId('confeti')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Hoy toca entrenar' })).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.queryByText('Te quedan 1 por responder: tu racha se recalcula')).toBeNull();
  });

  it('con clases olvidadas pendientes no promete +1 ni récord y avisa lo que queda por responder', () => {
    vi.useFakeTimers();
    const estados: EstadosClases = {
      '2026-11-02': 'faltada',
      '2026-11-04': 'asistida',
      '2026-11-06': 'asistida',
    };
    montar(doc(['primer-paso', 'volviste'], estados), '2026-11-13');

    act(() => {
      screen.getByRole('button', { name: 'Sí, fui' }).click();
    });
    expect(screen.getByText('Te quedan 1 por responder: tu racha se recalcula')).toBeTruthy();
    expect(screen.queryByText('+1 clase seguida')).toBeNull();
    expect(screen.queryByText(/más y superas tu mejor racha/)).toBeNull();
    expect(screen.getByText('Aprovechaste hoy')).toBeTruthy();
  });

  it('si la racha salta más de uno muestra el delta real', () => {
    vi.useFakeTimers();
    // 2 y 4 asistidas, 6 olvidada, 9 asistida: marcar el 6 une todo (racha 1 -> 4).
    const estados: EstadosClases = {
      '2026-11-02': 'asistida',
      '2026-11-04': 'asistida',
      '2026-11-09': 'asistida',
    };
    montar(doc(['primer-paso', 'volviste', 'racha-5'], estados), '2026-11-11');

    act(() => {
      screen.getByRole('button', { name: 'Sí, fui' }).click();
    });
    expect(screen.getByText('+3 clases seguidas')).toBeTruthy();
    expect(screen.queryByText('+1 clase seguida')).toBeNull();
  });

  it('Deshacer tras Sí, fui en un día faltado restaura faltada', async () => {
    const { onCambiarEstado } = montar(doc(['primer-paso', 'volviste'], { ...ESTADOS, [HOY]: 'faltada' }));
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('button', { name: 'Sí, fui' }));
    expect(onCambiarEstado).toHaveBeenLastCalledWith(HOY, 'asistida');
    await usuario.click(screen.getByRole('button', { name: 'Deshacer' }));

    expect(onCambiarEstado).toHaveBeenLastCalledWith(HOY, 'faltada');
  });

  it('Deshacer una clase olvidada la devuelve a pendiente', () => {
    vi.useFakeTimers();
    const { onCambiarEstado } = montar(doc(['primer-paso', 'volviste'], { '2026-11-02': 'asistida' }));
    act(() => {
      screen.getByRole('button', { name: 'Sí, fui' }).click();
    });
    act(() => {
      screen.getByRole('button', { name: 'Deshacer' }).click();
    });
    expect(onCambiarEstado).toHaveBeenLastCalledWith('2026-11-04', 'pendiente');
  });

  it('la pregunta de olvidadas ignora un segundo toque inmediato y responde de nuevo a los 400 ms', () => {
    vi.useFakeTimers();
    const { onCambiarEstado } = montar(doc(['primer-paso', 'volviste'], { '2026-11-02': 'asistida' }), '2026-11-13');

    const botones = () => screen.getByRole('button', { name: 'No fui' }) as HTMLButtonElement;
    act(() => {
      botones().click();
      botones().click();
    });
    expect(onCambiarEstado).toHaveBeenCalledTimes(1);
    expect(botones().disabled).toBe(true);

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(botones().disabled).toBe(false);
    act(() => {
      botones().click();
    });
    expect(onCambiarEstado).toHaveBeenCalledTimes(2);
  });

  it('la racha de la celebración cuenta de N a N+1', async () => {
    montar(doc());
    await userEvent.setup().click(screen.getByRole('button', { name: 'Fui hoy' }));
    const numero = () => document.querySelector('.celebracion-racha span')!.textContent;
    expect(numero()).toBe('1');
    await waitFor(() => expect(numero()).toBe('2'), { timeout: 2000 });
  });

  it('con movimiento reducido la racha aparece ya en su valor final', async () => {
    mockMatchMedia(true);
    montar(doc());
    await userEvent.setup().click(screen.getByRole('button', { name: 'Fui hoy' }));
    expect(document.querySelector('.celebracion-racha span')!.textContent).toBe('2');
  });
});
