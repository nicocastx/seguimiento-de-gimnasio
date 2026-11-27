// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { CLAVE_ALMACENAMIENTO, type DocumentoApp } from './datos/documento';
import { NOMBRE_ARCHIVO_RESPALDO } from './datos/transferencia';

const DOCUMENTO_BASE: DocumentoApp = {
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

const DOCUMENTO_IMPORTADO: DocumentoApp = {
  version: 2,
  membresia: {
    precio: 50000,
    fechaInicio: '2026-11-02',
    meses: 1,
    diasSemana: [1, 3],
  },
  estadosClases: { '2026-11-02': 'faltada' },
  logrosVistos: [],
};

function sembrar(documento: DocumentoApp) {
  localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(documento));
}

function leerGuardado(): DocumentoApp | null {
  const crudo = localStorage.getItem(CLAVE_ALMACENAMIENTO);
  return crudo === null ? null : (JSON.parse(crudo) as DocumentoApp);
}

function archivoJson(contenido: string, nombre = 'respaldo.json'): File {
  return new File([contenido], nombre, { type: 'application/json' });
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete (URL as unknown as Record<string, unknown>).createObjectURL;
  delete (URL as unknown as Record<string, unknown>).revokeObjectURL;
});

describe('exportar respaldo', () => {
  it('descarga seguimiento-gimnasio.json con el documento guardado', async () => {
    sembrar(DOCUMENTO_BASE);
    const crearUrl = vi.fn<(blob: Blob) => string>(() => 'blob:respaldo');
    const revocarUrl = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: crearUrl });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revocarUrl });

    const descargas: { nombre: string; href: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      descargas.push({ nombre: this.download, href: this.href });
    });

    const usuario = userEvent.setup();
    render(<App />);

    await usuario.click(screen.getByRole('button', { name: 'Exportar' }));

    expect(descargas).toHaveLength(1);
    expect(descargas[0].nombre).toBe(NOMBRE_ARCHIVO_RESPALDO);
    expect(descargas[0].href).toBe('blob:respaldo');
    expect(revocarUrl).toHaveBeenCalledWith('blob:respaldo');

    const blob = crearUrl.mock.calls[0][0];
    expect(JSON.parse(await blob.text())).toEqual(DOCUMENTO_BASE);
    expect(screen.getByText('Respaldo descargado.')).toBeTruthy();
  });
});

describe('importar respaldo', () => {
  it('reemplaza los datos y refresca el panel con un archivo válido', async () => {
    sembrar(DOCUMENTO_BASE);
    const usuario = userEvent.setup();
    render(<App />);

    await usuario.upload(
      screen.getByLabelText('Importar archivo'),
      archivoJson(JSON.stringify(DOCUMENTO_IMPORTADO)),
    );

    expect(await screen.findByText('Datos importados correctamente')).toBeTruthy();
    expect(leerGuardado()).toEqual(DOCUMENTO_IMPORTADO);
    // El panel se recalcula: tras la falta, 50000 ÷ 7 clases = $7.143.
    expect(document.querySelector('.destacado-valor')?.textContent).toBe('$7.143');
  });

  it('importa un respaldo v1 y lo guarda como v2 con los logros ya desbloqueados como vistos', async () => {
    sembrar(DOCUMENTO_BASE);
    const usuario = userEvent.setup();
    render(<App />);

    const v1 = {
      version: 1,
      membresia: DOCUMENTO_BASE.membresia,
      estadosClases: {
        '2026-11-02': 'asistida',
        '2026-11-04': 'asistida',
        '2026-11-06': 'asistida',
        '2026-11-09': 'asistida',
        '2026-11-11': 'asistida',
      },
    };
    await usuario.upload(screen.getByLabelText('Importar archivo'), archivoJson(JSON.stringify(v1)));

    expect(await screen.findByText('Datos importados correctamente')).toBeTruthy();
    const guardado = leerGuardado();
    expect(guardado?.version).toBe(2);
    expect(guardado?.logrosVistos).toContain('primer-paso');
    expect(guardado?.logrosVistos).toContain('racha-5');
  });

  it('muestra "Archivo inválido" y no cambia nada con un archivo incorrecto', async () => {
    sembrar(DOCUMENTO_BASE);
    const usuario = userEvent.setup();
    render(<App />);

    await usuario.upload(
      screen.getByLabelText('Importar archivo'),
      archivoJson(JSON.stringify({ ...DOCUMENTO_IMPORTADO, version: 3 })),
    );

    expect(await screen.findByText('Archivo inválido')).toBeTruthy();
    expect(leerGuardado()).toEqual(DOCUMENTO_BASE);
  });

  it('muestra "Archivo inválido" con JSON corrupto', async () => {
    sembrar(DOCUMENTO_BASE);
    const usuario = userEvent.setup();
    render(<App />);

    await usuario.upload(screen.getByLabelText('Importar archivo'), archivoJson('{no es json'));

    expect(await screen.findByText('Archivo inválido')).toBeTruthy();
    expect(leerGuardado()).toEqual(DOCUMENTO_BASE);
  });
});

describe('reiniciar membresía', () => {
  it('pide confirmación y no cambia nada al cancelar', async () => {
    sembrar(DOCUMENTO_BASE);
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const usuario = userEvent.setup();
    render(<App />);

    await usuario.click(screen.getByRole('button', { name: 'Reiniciar membresía' }));

    expect(confirmar).toHaveBeenCalledWith('Se borrarán todos los datos. ¿Continuar?');
    expect(leerGuardado()).toEqual(DOCUMENTO_BASE);
    expect(screen.getByRole('heading', { name: 'Tu membresía' })).toBeTruthy();
  });

  it('borra los datos y vuelve al formulario al confirmar', async () => {
    sembrar(DOCUMENTO_BASE);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const usuario = userEvent.setup();
    render(<App />);

    await usuario.click(screen.getByRole('button', { name: 'Reiniciar membresía' }));

    expect(localStorage.getItem(CLAVE_ALMACENAMIENTO)).toBeNull();
    expect(screen.getByRole('heading', { name: 'Configura tu membresía' })).toBeTruthy();
  });
});

describe('navegación entre secciones', () => {
  it('ofrece Panel, Clases, Calendario y Configuración y marca la sección activa', async () => {
    sembrar(DOCUMENTO_BASE);
    const usuario = userEvent.setup();
    render(<App />);

    const panel = screen.getByRole('button', { name: 'Panel' });
    const clases = screen.getByRole('button', { name: 'Clases' });
    const calendario = screen.getByRole('button', { name: 'Calendario' });
    const configuracion = screen.getByRole('button', { name: 'Configuración' });

    expect(screen.getByRole('navigation', { name: 'Secciones de la aplicación' })).toBeTruthy();
    expect(panel.getAttribute('aria-current')).toBe('page');

    for (const id of ['panel', 'clases', 'calendario', 'configuracion']) {
      expect(document.getElementById(id)).toBeTruthy();
    }

    await usuario.click(clases);
    expect(clases.getAttribute('aria-current')).toBe('page');
    expect(panel.getAttribute('aria-current')).toBeNull();

    await usuario.click(calendario);
    expect(calendario.getAttribute('aria-current')).toBe('page');

    await usuario.click(configuracion);
    expect(configuracion.getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('button', { name: 'Editar membresía' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Exportar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Importar' })).toBeTruthy();
  });
});

describe('persistencia tras importar', () => {
  it('los datos importados siguen ahí al recargar la app', async () => {
    sembrar(DOCUMENTO_BASE);
    const usuario = userEvent.setup();
    const { unmount } = render(<App />);

    await usuario.upload(
      screen.getByLabelText('Importar archivo'),
      archivoJson(JSON.stringify(DOCUMENTO_IMPORTADO)),
    );
    await waitFor(() => expect(leerGuardado()).toEqual(DOCUMENTO_IMPORTADO));

    unmount();
    render(<App />);

    expect(document.querySelector('.destacado-valor')?.textContent).toBe('$7.143');
    expect(screen.getByRole('heading', { name: 'Tu membresía' })).toBeTruthy();
  });
});
