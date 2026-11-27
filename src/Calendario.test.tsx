// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import CalendarioMensual from './componentes/CalendarioMensual';
import { CLAVE_ALMACENAMIENTO, type DocumentoApp } from './datos/documento';
import {
  analizarMembresia,
  hoyISO,
  sumarDias,
  type ConfiguracionMembresia,
  type EstadosClases,
} from './logica';

const MEMBRESIA: ConfiguracionMembresia = {
  precio: 80000,
  fechaInicio: '2026-11-02', // lunes
  meses: 1, // 28 días: del 2 al 29 de noviembre
  diasSemana: [1, 4], // lunes y jueves
};

const HOY = '2026-11-12'; // jueves

const ESTADOS_INICIALES: EstadosClases = {
  '2026-11-02': 'asistida',
  '2026-11-05': 'faltada',
};

/** Filas de la lista de clases que muestran el estado dado. */
function filasCon(estado: string): HTMLElement[] {
  return screen.getAllByRole('listitem').filter((fila) => fila.textContent?.includes(estado));
}

function celda(fecha: string): HTMLElement {
  return document.querySelector(`[data-fecha="${fecha}"]`) as HTMLElement;
}

/** Calendario con estado local para probar el recorrido de estados. */
function CalendarioConEstado() {
  const [estados, setEstados] = useState<EstadosClases>(ESTADOS_INICIALES);
  const resumen = analizarMembresia(MEMBRESIA, estados, { hoy: HOY });

  return (
    <CalendarioMensual
      clases={resumen.clases}
      membresia={MEMBRESIA}
      hoy={HOY}
      onCambiarEstado={(fecha, estado) =>
        setEstados((previo) => {
          const nuevo = { ...previo };
          if (estado === 'pendiente') {
            delete nuevo[fecha];
          } else {
            nuevo[fecha] = estado;
          }
          return nuevo;
        })
      }
    />
  );
}

function sembrar(documento: DocumentoApp) {
  localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(documento));
}

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '#calendario';
});

afterEach(() => {
  cleanup();
});

describe('calendario mensual', () => {
  it('muestra la cuadrícula, los cuatro colores, el día de hoy y la leyenda', () => {
    render(<CalendarioConEstado />);

    expect(screen.getByText('noviembre 2026')).toBeTruthy();

    const encabezados = Array.from(
      document.querySelectorAll('.calendario-encabezados span'),
    ).map((nodo) => nodo.textContent);
    expect(encabezados).toEqual(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']);
    expect(document.querySelectorAll('.calendario-cuadricula > *')).toHaveLength(42);

    expect(celda('2026-11-02').className).toContain('calendario-dia-asistida');
    expect(celda('2026-11-05').className).toContain('calendario-dia-faltada');
    expect(celda('2026-11-09').className).toContain('calendario-dia-sin-registrar');
    expect(celda('2026-11-16').className).toContain('calendario-dia-pendiente');

    // El 3 de noviembre (martes) no es día de gimnasio: se ve neutro.
    const sinClase = Array.from(document.querySelectorAll('.calendario-sin-clase')).map(
      (nodo) => nodo.textContent,
    );
    expect(sinClase).toContain('3');

    expect(celda('2026-11-12').className).toContain('calendario-hoy');

    expect(celda('2026-11-12').getAttribute('aria-label')).toMatch(/\(hoy\)$/);
    expect(celda('2026-11-09').getAttribute('aria-label')).not.toContain('(hoy)');

    const leyenda = document.querySelector('.calendario-leyenda') as HTMLElement;
    expect(leyenda.getAttribute('aria-label')).toBe('Leyenda del calendario');
    expect(leyenda.textContent).toContain('Asistida');
    expect(leyenda.textContent).toContain('Faltada');
    expect(leyenda.textContent).toContain('Pendiente');
    expect(leyenda.textContent).toContain('Sin registrar');
    expect(leyenda.querySelectorAll('.calendario-leyenda-item')).toHaveLength(4);
  });

  it('solo permite pulsar clases de hoy o pasadas', () => {
    render(<CalendarioConEstado />);

    expect(celda('2026-11-09').hasAttribute('disabled')).toBe(false);
    expect(celda('2026-11-12').hasAttribute('disabled')).toBe(false);
    expect(celda('2026-11-16').hasAttribute('disabled')).toBe(true);
  });

  it('alterna asistida → faltada → pendiente al pulsar un día de clase', async () => {
    const usuario = userEvent.setup();
    render(<CalendarioConEstado />);

    expect(celda('2026-11-09').className).toContain('calendario-dia-sin-registrar');

    await usuario.click(celda('2026-11-09'));
    expect(celda('2026-11-09').className).toContain('calendario-dia-asistida');

    await usuario.click(celda('2026-11-09'));
    expect(celda('2026-11-09').className).toContain('calendario-dia-faltada');

    await usuario.click(celda('2026-11-09'));
    expect(celda('2026-11-09').className).toContain('calendario-dia-sin-registrar');
  });

  it('navega entre meses sin salir del periodo de la membresía', async () => {
    const usuario = userEvent.setup();
    const membresia: ConfiguracionMembresia = {
      precio: 80000,
      fechaInicio: '2026-10-15',
      meses: 2,
      diasSemana: [1],
    };
    const resumen = analizarMembresia(membresia, {}, { hoy: HOY });

    render(
      <CalendarioMensual
        clases={resumen.clases}
        membresia={membresia}
        hoy={HOY}
        onCambiarEstado={() => undefined}
      />,
    );

    const anterior = screen.getByRole('button', { name: 'Mes anterior' });
    const siguiente = screen.getByRole('button', { name: 'Mes siguiente' });

    expect(screen.getByText('noviembre 2026')).toBeTruthy();
    expect(anterior.hasAttribute('disabled')).toBe(false);

    await usuario.click(anterior);
    expect(screen.getByText('octubre 2026')).toBeTruthy();
    expect(anterior.hasAttribute('disabled')).toBe(true);

    await usuario.click(siguiente);
    expect(screen.getByText('noviembre 2026')).toBeTruthy();

    await usuario.click(siguiente);
    expect(screen.getByText('diciembre 2026')).toBeTruthy();
    expect(siguiente.hasAttribute('disabled')).toBe(true);

    await usuario.click(anterior);
    expect(screen.getByText('noviembre 2026')).toBeTruthy();
  });

  it('se abre en el mes de inicio cuando hoy está fuera del periodo', () => {
    const resumen = analizarMembresia(MEMBRESIA, {}, { hoy: '2026-12-20' });

    render(
      <CalendarioMensual
        clases={resumen.clases}
        membresia={MEMBRESIA}
        hoy="2026-12-20"
        onCambiarEstado={() => undefined}
      />,
    );

    expect(screen.getByText('noviembre 2026')).toBeTruthy();
  });
});

describe('calendario integrado en la app', () => {
  it('guarda el estado al pulsar un día y la lista se actualiza', async () => {
    const inicio = sumarDias(hoyISO(), -14);
    const membresia: ConfiguracionMembresia = {
      precio: 80000,
      fechaInicio: inicio,
      meses: 2,
      diasSemana: [0, 1, 2, 3, 4, 5, 6],
    };
    sembrar({ version: 2, membresia, estadosClases: {}, logrosVistos: [] });

    const usuario = userEvent.setup();
    render(<App />);

    await usuario.click(screen.getByRole('button', { name: 'Mes anterior' }));

    const botones = Array.from(
      document.querySelectorAll<HTMLButtonElement>('button[data-fecha]'),
    );
    expect(botones.length).toBeGreaterThan(0);

    const fecha = botones[0].getAttribute('data-fecha') as string;
    expect(fecha <= hoyISO()).toBe(true);
    expect(filasCon('Asistida')).toHaveLength(0);

    const documentoGuardado = () =>
      JSON.parse(localStorage.getItem(CLAVE_ALMACENAMIENTO) as string) as DocumentoApp;

    await usuario.click(celda(fecha));
    expect(documentoGuardado().estadosClases[fecha]).toBe('asistida');
    expect(filasCon('Asistida')).toHaveLength(1);

    await usuario.click(celda(fecha));
    expect(documentoGuardado().estadosClases[fecha]).toBe('faltada');
    expect(filasCon('Faltada')).toHaveLength(1);

    await usuario.click(celda(fecha));
    expect(documentoGuardado().estadosClases[fecha]).toBeUndefined();
    expect(filasCon('Asistida')).toHaveLength(0);
  });

  it('marca el día de hoy del calendario con borde resaltado', () => {
    const hoy = hoyISO();
    const membresia: ConfiguracionMembresia = {
      precio: 80000,
      fechaInicio: sumarDias(hoy, -14),
      meses: 2,
      diasSemana: [0, 1, 2, 3, 4, 5, 6],
    };
    sembrar({ version: 2, membresia, estadosClases: {}, logrosVistos: [] });
    render(<App />);

    const celdaHoy = celda(hoy);
    expect(celdaHoy).toBeTruthy();
    expect(celdaHoy.className).toContain('calendario-hoy');
  });
});

describe('calendario y pestaña Hoy', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 9, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('marcar hoy en Calendario actualiza la racha al volver a Hoy', async () => {
    sembrar({
      version: 2,
      membresia: { precio: 160000, fechaInicio: '2026-11-02', meses: 1, diasSemana: [1, 3, 5] },
      estadosClases: { '2026-11-02': 'asistida', '2026-11-04': 'asistida', '2026-11-06': 'asistida' },
      logrosVistos: [],
    });
    const usuario = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Calendario' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Todas las clases' })).toBeTruthy();

    await usuario.click(screen.getByRole('button', { name: 'Hoy' }));
    expect(document.querySelector('.racha-numero')?.textContent).toBe('3');

    await usuario.click(screen.getByRole('button', { name: 'Calendario' }));
    await usuario.click(celda('2026-11-09'));
    expect(celda('2026-11-09').className).toContain('calendario-dia-asistida');

    await usuario.click(screen.getByRole('button', { name: 'Hoy' }));
    expect(document.querySelector('.racha-numero')?.textContent).toBe('4');
  });
});
