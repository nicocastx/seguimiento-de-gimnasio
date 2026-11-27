import { describe, expect, it, vi } from 'vitest';
import type { DocumentoApp } from './documento';
import {
  NOMBRE_ARCHIVO_RESPALDO,
  exportarDocumento,
  generarRespaldo,
  parsearDocumentoImportado,
} from './transferencia';

const DOCUMENTO: DocumentoApp = {
  version: 2,
  membresia: {
    precio: 160000,
    fechaInicio: '2026-11-02',
    meses: 4,
    diasSemana: [1, 3, 5],
  },
  estadosClases: { '2026-11-02': 'asistida', '2026-11-04': 'faltada' },
  logrosVistos: [],
};

describe('respaldo: exportación', () => {
  it('genera el archivo seguimiento-gimnasio.json con el mismo documento', () => {
    const respaldo = generarRespaldo(DOCUMENTO);

    expect(respaldo.nombre).toBe(NOMBRE_ARCHIVO_RESPALDO);
    expect(JSON.parse(respaldo.contenido)).toEqual(DOCUMENTO);
  });

  it('entrega el archivo al descargador inyectado', () => {
    const descargar = vi.fn();

    const respaldo = exportarDocumento(DOCUMENTO, descargar);

    expect(descargar).toHaveBeenCalledTimes(1);
    expect(descargar).toHaveBeenCalledWith(respaldo);
    expect(respaldo.nombre).toBe(NOMBRE_ARCHIVO_RESPALDO);
  });
});

describe('respaldo: importación', () => {
  it('acepta un documento versión 2 con estructura correcta', () => {
    const resultado = parsearDocumentoImportado(JSON.stringify(DOCUMENTO));

    expect(resultado).toEqual({ estado: 'valido', documento: DOCUMENTO });
  });

  it('acepta un respaldo v1 y lo migra a v2', () => {
    const { logrosVistos: _omitido, ...resto } = DOCUMENTO;
    const resultado = parsearDocumentoImportado(JSON.stringify({ ...resto, version: 1 }));

    expect(resultado.estado).toBe('valido');
    expect(resultado.estado === 'valido' && resultado.documento.version).toBe(2);
    expect(resultado.estado === 'valido' && Array.isArray(resultado.documento.logrosVistos)).toBe(true);
  });

  it('rechaza JSON corrupto sin lanzar', () => {
    expect(parsearDocumentoImportado('{esto no es json')).toEqual({ estado: 'invalido' });
  });

  it('rechaza versiones desconocidas y estructuras incorrectas', () => {
    expect(parsearDocumentoImportado(JSON.stringify({ ...DOCUMENTO, version: 3 }))).toEqual({
      estado: 'invalido',
    });
    expect(
      parsearDocumentoImportado(
        JSON.stringify({ ...DOCUMENTO, membresia: { ...DOCUMENTO.membresia, precio: 0 } }),
      ),
    ).toEqual({ estado: 'invalido' });
    expect(parsearDocumentoImportado(JSON.stringify({ ...DOCUMENTO, estadosClases: [] }))).toEqual({
      estado: 'invalido',
    });
    expect(parsearDocumentoImportado('[]')).toEqual({ estado: 'invalido' });
  });
});
