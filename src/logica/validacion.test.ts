import { describe, expect, it } from 'vitest';
import {
  MENSAJE_DIAS,
  MENSAJE_DURACION,
  MENSAJE_PRECIO,
  previsualizarMembresia,
  tieneErrores,
  validarMembresia,
} from './validacion';

describe('validación del formulario de membresía', () => {
  it('acepta una configuración válida', () => {
    const errores = validarMembresia({ precio: 160000, meses: 4, diasSemana: [1, 3, 5] });

    expect(errores).toEqual({});
    expect(tieneErrores(errores)).toBe(false);
  });

  it('exige un precio entero mayor a 0 con el mensaje exacto', () => {
    for (const precio of [0, -100, 1200.5, Number.NaN]) {
      const errores = validarMembresia({ precio, meses: 4, diasSemana: [1] });
      expect(errores.precio).toBe(MENSAJE_PRECIO);
      expect(tieneErrores(errores)).toBe(true);
    }
  });

  it('exige una duración entera entre 1 y 24 meses con el mensaje exacto', () => {
    for (const meses of [0, 25, -1, 2.5, Number.NaN]) {
      const errores = validarMembresia({ precio: 160000, meses, diasSemana: [1] });
      expect(errores.duracion).toBe(MENSAJE_DURACION);
    }
  });

  it('exige al menos un día de la semana con el mensaje exacto', () => {
    const errores = validarMembresia({ precio: 160000, meses: 4, diasSemana: [] });

    expect(errores.diasSemana).toBe(MENSAJE_DIAS);
  });

  it('acumula todos los errores presentes', () => {
    const errores = validarMembresia({ precio: 0, meses: 30, diasSemana: [] });

    expect(errores).toEqual({
      precio: MENSAJE_PRECIO,
      duracion: MENSAJE_DURACION,
      diasSemana: MENSAJE_DIAS,
    });
  });
});

describe('vista previa del formulario', () => {
  it('calcula 48 clases y $3.333 para 160000, 4 meses y 3 días', () => {
    const vista = previsualizarMembresia(160000, 4, [1, 3, 5]);

    expect(vista.totalClases).toBe(48);
    expect(vista.costoPorClase).toBeCloseTo(160000 / 48, 6);
  });

  it('muestra 0 clases y costo nulo cuando faltan datos válidos', () => {
    expect(previsualizarMembresia(160000, 4, [])).toEqual({
      totalClases: 0,
      costoPorClase: null,
    });
    expect(previsualizarMembresia(0, 4, [1])).toEqual({
      totalClases: 16,
      costoPorClase: null,
    });
  });
});
