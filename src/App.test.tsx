// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { CLAVE_ALMACENAMIENTO, type DocumentoApp } from './datos/documento';
import { hoyISO } from './logica';

type Usuario = ReturnType<typeof userEvent.setup>;

async function completarFormulario(usuario: Usuario) {
  await usuario.type(screen.getByLabelText('Precio total'), '160000');
  fireEvent.change(screen.getByLabelText('Fecha de inicio'), {
    target: { value: '2026-11-02' },
  });
  const meses = screen.getByLabelText('Duración en meses');
  await usuario.clear(meses);
  await usuario.type(meses, '4');
  await usuario.click(screen.getByLabelText('Lun'));
  await usuario.click(screen.getByLabelText('Mié'));
  await usuario.click(screen.getByLabelText('Vie'));
}

function leerGuardado(): DocumentoApp {
  const crudo = localStorage.getItem(CLAVE_ALMACENAMIENTO);
  if (crudo === null) {
    throw new Error('No hay documento guardado');
  }
  return JSON.parse(crudo) as DocumentoApp;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 9, 12));
  localStorage.clear();
  window.location.hash = '';
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('formulario de configuración', () => {
  it('se muestra al abrir la app sin datos guardados', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Configura tu membresía' })).toBeTruthy();
    expect((screen.getByLabelText('Precio total') as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('Fecha de inicio') as HTMLInputElement).value).toBe(hoyISO());
    expect((screen.getByLabelText('Duración en meses') as HTMLInputElement).value).toBe('1');
    expect((screen.getByLabelText('Lun') as HTMLInputElement).checked).toBe(false);
    expect(screen.getByText(/Total de clases:/).textContent).toBe('Total de clases: 0');
    expect(screen.getByText(/Costo por clase:/).textContent).toBe('Costo por clase: —');
  });

  it('muestra los mensajes exactos y no guarda si hay errores', async () => {
    const usuario = userEvent.setup();
    render(<App />);

    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getByText('El precio debe ser mayor a 0')).toBeTruthy();
    expect(screen.getByText('Elige al menos un día de la semana')).toBeTruthy();

    const meses = screen.getByLabelText('Duración en meses');
    await usuario.clear(meses);
    await usuario.type(meses, '25');
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getByText('La duración debe ser entre 1 y 24 meses')).toBeTruthy();
    expect(localStorage.getItem(CLAVE_ALMACENAMIENTO)).toBeNull();
  });

  it('previsualiza las clases y el costo mientras se completa', async () => {
    const usuario = userEvent.setup();
    render(<App />);

    await completarFormulario(usuario);

    expect(screen.getByText(/Total de clases:/).textContent).toBe('Total de clases: 48');
    expect(screen.getByText(/Costo por clase:/).textContent).toBe('Costo por clase: $3.333');
  });

  it('guarda el documento versión 2 y muestra el panel al recargar', async () => {
    const usuario = userEvent.setup();
    const { unmount } = render(<App />);

    await completarFormulario(usuario);
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Hoy toca entrenar' })).toBeTruthy();

    const guardado = leerGuardado();
    expect(guardado.version).toBe(2);
    expect(guardado.membresia).toEqual({
      precio: 160000,
      fechaInicio: '2026-11-02',
      meses: 4,
      diasSemana: [1, 3, 5],
    });
    expect(guardado.estadosClases).toEqual({});
    expect(guardado.logrosVistos).toEqual([]);
    expect(localStorage.length).toBe(1);

    unmount();
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Hoy toca entrenar' })).toBeTruthy();
    expect(screen.queryByLabelText('Precio total')).toBeNull();
  });
});

describe('datos guardados inválidos', () => {
  it('muestra el formulario y un aviso si el JSON está corrupto', () => {
    localStorage.setItem(CLAVE_ALMACENAMIENTO, '{esto no es json');

    render(<App />);

    expect(screen.getByRole('alert').textContent).toBe('No se pudieron leer los datos guardados');
    expect(screen.getByRole('heading', { name: 'Configura tu membresía' })).toBeTruthy();
  });

  it('muestra el formulario y un aviso si la versión es desconocida', () => {
    localStorage.setItem(
      CLAVE_ALMACENAMIENTO,
      JSON.stringify({
        version: 7,
        membresia: {
          precio: 160000,
          fechaInicio: '2026-11-02',
          meses: 4,
          diasSemana: [1, 3, 5],
        },
        estadosClases: {},
      }),
    );

    render(<App />);

    expect(screen.getByRole('alert').textContent).toBe('No se pudieron leer los datos guardados');
    expect(screen.getByRole('heading', { name: 'Configura tu membresía' })).toBeTruthy();
  });
});

describe('editar membresía', () => {
  it('conserva los estados de las fechas que siguen existiendo en el calendario', async () => {
    localStorage.setItem(
      CLAVE_ALMACENAMIENTO,
      JSON.stringify({
        version: 1,
        membresia: {
          precio: 160000,
          fechaInicio: '2026-11-02',
          meses: 1,
          diasSemana: [1, 3, 5],
        },
        estadosClases: {
          '2026-11-02': 'asistida',
          '2026-12-15': 'faltada',
        },
      }),
    );

    const usuario = userEvent.setup();
    render(<App />);

    await usuario.click(screen.getByRole('button', { name: 'Ajustes' }));
    await usuario.click(screen.getByRole('button', { name: 'Editar membresía' }));

    expect(screen.getByRole('heading', { name: 'Editar membresía' })).toBeTruthy();
    expect((screen.getByLabelText('Precio total') as HTMLInputElement).value).toBe('160000');
    expect((screen.getByLabelText('Lun') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Mié') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('Vie') as HTMLInputElement).checked).toBe(true);

    const precio = screen.getByLabelText('Precio total');
    await usuario.clear(precio);
    await usuario.type(precio, '200000');
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }));

    const guardado = leerGuardado();
    expect(guardado.version).toBe(2);
    expect(guardado.membresia.precio).toBe(200000);
    expect(guardado.estadosClases).toEqual({ '2026-11-02': 'asistida' });
    expect(screen.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeTruthy();
  });

  it('cancelar la edición conserva los datos originales', async () => {
    const documento: DocumentoApp = {
      version: 2,
      membresia: {
        precio: 160000,
        fechaInicio: '2026-11-02',
        meses: 1,
        diasSemana: [1, 3, 5],
      },
      estadosClases: { '2026-11-02': 'asistida' },
      logrosVistos: [],
    };
    localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(documento));

    const usuario = userEvent.setup();
    render(<App />);

    await usuario.click(screen.getByRole('button', { name: 'Ajustes' }));
    await usuario.click(screen.getByRole('button', { name: 'Editar membresía' }));
    const precio = screen.getByLabelText('Precio total');
    await usuario.clear(precio);
    await usuario.type(precio, '999999');
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeTruthy();
    expect(leerGuardado()).toEqual(documento);
  });
});
