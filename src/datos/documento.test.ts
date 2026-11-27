import { describe, expect, it } from 'vitest';
import type { ConfiguracionMembresia } from '../logica';
import { conLogrosVistos, crearDocumento, migrarDocumento, type DocumentoApp } from './documento';

const MEMBRESIA: ConfiguracionMembresia = {
  precio: 160000,
  fechaInicio: '2026-11-02',
  meses: 1,
  diasSemana: [1, 3, 5],
};

const CINCO_ASISTIDAS = {
  '2026-11-02': 'asistida',
  '2026-11-04': 'asistida',
  '2026-11-06': 'asistida',
  '2026-11-09': 'asistida',
  '2026-11-11': 'asistida',
};

describe('migrarDocumento', () => {
  it('migra un v1 marcando como vistos los logros ya desbloqueados', () => {
    const v1 = { version: 1, membresia: MEMBRESIA, estadosClases: CINCO_ASISTIDAS };
    const migrado = migrarDocumento(v1, '2026-11-12');

    expect(migrado?.version).toBe(2);
    expect(migrado?.logrosVistos).toContain('primer-paso');
    expect(migrado?.logrosVistos).toContain('racha-5');
    expect(migrado?.estadosClases).toEqual(CINCO_ASISTIDAS);
  });

  it('devuelve un v2 válido igual', () => {
    const v2: DocumentoApp = {
      version: 2,
      membresia: MEMBRESIA,
      estadosClases: { '2026-11-02': 'asistida' },
      logrosVistos: ['primer-paso'],
    };
    expect(migrarDocumento(v2, '2026-11-12')).toEqual(v2);
  });

  it('rechaza versiones desconocidas, logrosVistos inválidos y basura', () => {
    const base = { membresia: MEMBRESIA, estadosClases: {} };
    expect(migrarDocumento({ ...base, version: 3, logrosVistos: [] })).toBeNull();
    expect(migrarDocumento({ ...base, version: 2, logrosVistos: 'x' })).toBeNull();
    expect(migrarDocumento({ ...base, version: 2, logrosVistos: [1] })).toBeNull();
    expect(migrarDocumento({ ...base, version: 2 })).toBeNull();
    expect(migrarDocumento(null)).toBeNull();
    expect(migrarDocumento('basura')).toBeNull();
    expect(migrarDocumento({ version: 1, membresia: null, estadosClases: {} })).toBeNull();
  });
});

describe('conLogrosVistos', () => {
  it('agrega ids sin duplicados', () => {
    const doc = crearDocumento(MEMBRESIA);
    const nuevo = conLogrosVistos(doc, ['volviste', 'volviste']);
    expect(nuevo.logrosVistos).toEqual(['volviste']);
    expect(conLogrosVistos(nuevo, ['volviste'])).toBe(nuevo);
  });
});

describe('crearDocumento', () => {
  it('conserva los logros vistos previos', () => {
    const doc = crearDocumento(MEMBRESIA, {}, ['primer-paso']);
    expect(doc.version).toBe(2);
    expect(doc.logrosVistos).toEqual(['primer-paso']);
    expect(crearDocumento(MEMBRESIA).logrosVistos).toEqual([]);
  });
});
