import { describe, expect, it } from 'vitest';
import type { ConfiguracionMembresia } from '../logica';
import {
  borrarDocumento,
  guardarDocumento,
  leerDocumento,
  type Almacen,
} from './almacenamiento';
import {
  CLAVE_ALMACENAMIENTO,
  crearDocumento,
  esDocumentoValido,
  VERSION_DOCUMENTO,
  type DocumentoApp,
} from './documento';

const MEMBRESIA: ConfiguracionMembresia = {
  precio: 160000,
  fechaInicio: '2026-11-02',
  meses: 1,
  diasSemana: [1, 3, 5],
};

const DOCUMENTO: DocumentoApp = {
  version: 2,
  membresia: MEMBRESIA,
  estadosClases: { '2026-11-02': 'asistida', '2026-11-04': 'faltada' },
  logrosVistos: [],
};

class AlmacenFalso implements Almacen {
  readonly datos = new Map<string, string>();

  getItem(clave: string): string | null {
    return this.datos.get(clave) ?? null;
  }

  setItem(clave: string, valor: string): void {
    this.datos.set(clave, valor);
  }

  removeItem(clave: string): void {
    this.datos.delete(clave);
  }
}

describe('validación del documento guardado', () => {
  it('acepta un documento versión 2 completo', () => {
    expect(esDocumentoValido(DOCUMENTO)).toBe(true);
  });

  it('rechaza versiones desconocidas y estructuras inválidas', () => {
    expect(esDocumentoValido(null)).toBe(false);
    expect(esDocumentoValido([])).toBe(false);
    expect(esDocumentoValido({ ...DOCUMENTO, version: 1 })).toBe(false);
    expect(esDocumentoValido({ ...DOCUMENTO, version: 3 })).toBe(false);
    expect(esDocumentoValido({ ...DOCUMENTO, logrosVistos: 'x' })).toBe(false);
    expect(esDocumentoValido({ ...DOCUMENTO, version: '1' })).toBe(false);
    expect(esDocumentoValido({ ...DOCUMENTO, membresia: null })).toBe(false);
    expect(
      esDocumentoValido({ ...DOCUMENTO, membresia: { ...MEMBRESIA, precio: 0 } }),
    ).toBe(false);
    expect(
      esDocumentoValido({ ...DOCUMENTO, membresia: { ...MEMBRESIA, precio: 1600.5 } }),
    ).toBe(false);
    expect(
      esDocumentoValido({ ...DOCUMENTO, membresia: { ...MEMBRESIA, fechaInicio: '2026-02-30' } }),
    ).toBe(false);
    expect(
      esDocumentoValido({ ...DOCUMENTO, membresia: { ...MEMBRESIA, meses: 25 } }),
    ).toBe(false);
    expect(
      esDocumentoValido({ ...DOCUMENTO, membresia: { ...MEMBRESIA, diasSemana: [] } }),
    ).toBe(false);
    expect(
      esDocumentoValido({ ...DOCUMENTO, membresia: { ...MEMBRESIA, diasSemana: [1, 1] } }),
    ).toBe(false);
    expect(
      esDocumentoValido({ ...DOCUMENTO, membresia: { ...MEMBRESIA, diasSemana: [7] } }),
    ).toBe(false);
    expect(esDocumentoValido({ ...DOCUMENTO, estadosClases: [] })).toBe(false);
    expect(
      esDocumentoValido({ ...DOCUMENTO, estadosClases: { '2026-11-02': 'pendiente' } }),
    ).toBe(false);
    expect(
      esDocumentoValido({ ...DOCUMENTO, estadosClases: { 'fecha-mala': 'asistida' } }),
    ).toBe(false);
  });
});

describe('crearDocumento', () => {
  it('crea un documento versión 2 con el mapa de estados', () => {
    const documento = crearDocumento(MEMBRESIA, DOCUMENTO.estadosClases);

    expect(documento.version).toBe(VERSION_DOCUMENTO);
    expect(documento.membresia).toEqual(MEMBRESIA);
    expect(documento.estadosClases).toEqual(DOCUMENTO.estadosClases);
  });

  it('conserva solo los estados de fechas que existen en el nuevo calendario', () => {
    const estadosPrevios = {
      '2026-11-02': 'asistida' as const,
      '2026-11-04': 'faltada' as const,
      '2026-12-15': 'asistida' as const,
      '2025-01-01': 'faltada' as const,
    };

    const documento = crearDocumento(MEMBRESIA, estadosPrevios);

    expect(documento.estadosClases).toEqual({
      '2026-11-02': 'asistida',
      '2026-11-04': 'faltada',
    });
  });
});

describe('lectura y guardado en localStorage', () => {
  it('informa "vacio" cuando no hay datos guardados', () => {
    expect(leerDocumento(new AlmacenFalso())).toEqual({ estado: 'vacio' });
  });

  it('guarda bajo una única clave y recupera el documento intacto', () => {
    const almacen = new AlmacenFalso();

    expect(guardarDocumento(DOCUMENTO, almacen)).toBe(true);
    expect(almacen.datos.size).toBe(1);
    expect(almacen.datos.has(CLAVE_ALMACENAMIENTO)).toBe(true);

    const crudo = almacen.getItem(CLAVE_ALMACENAMIENTO);
    expect(crudo).not.toBeNull();
    expect(JSON.parse(crudo ?? '{}')).toMatchObject({ version: 2 });

    expect(leerDocumento(almacen)).toEqual({ estado: 'valido', documento: DOCUMENTO });
  });

  it('informa "invalido" con JSON corrupto y no lanza', () => {
    const almacen = new AlmacenFalso();
    almacen.setItem(CLAVE_ALMACENAMIENTO, '{esto no es json');

    expect(leerDocumento(almacen)).toEqual({ estado: 'invalido' });
  });

  it('migra un documento v1 guardado a v2', () => {
    const almacen = new AlmacenFalso();
    const { logrosVistos: _omitido, ...resto } = DOCUMENTO;
    almacen.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify({ ...resto, version: 1 }));

    const lectura = leerDocumento(almacen);
    expect(lectura.estado).toBe('valido');
    expect(lectura.estado === 'valido' && lectura.documento.version).toBe(2);
  });

  it('informa "invalido" con una versión desconocida', () => {
    const almacen = new AlmacenFalso();
    almacen.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify({ ...DOCUMENTO, version: 99 }));

    expect(leerDocumento(almacen)).toEqual({ estado: 'invalido' });
  });

  it('devuelve false si no hay almacén disponible', () => {
    expect(guardarDocumento(DOCUMENTO, null)).toBe(false);
    expect(leerDocumento(null)).toEqual({ estado: 'vacio' });
  });

  it('borra el documento y deja el almacén vacío', () => {
    const almacen = new AlmacenFalso();
    guardarDocumento(DOCUMENTO, almacen);
    expect(almacen.datos.size).toBe(1);

    expect(borrarDocumento(almacen)).toBe(true);
    expect(almacen.datos.size).toBe(0);
    expect(leerDocumento(almacen)).toEqual({ estado: 'vacio' });
    expect(borrarDocumento(null)).toBe(false);
  });
});
