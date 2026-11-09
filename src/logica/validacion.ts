export const MENSAJE_PRECIO = 'El precio debe ser mayor a 0';
export const MENSAJE_DURACION = 'La duración debe ser entre 1 y 24 meses';
export const MENSAJE_DIAS = 'Elige al menos un día de la semana';

/** Valores ya convertidos del formulario de configuración. */
export interface DatosFormulario {
  precio: number;
  meses: number;
  diasSemana: readonly number[];
}

export interface ErroresMembresia {
  precio?: string;
  duracion?: string;
  diasSemana?: string;
}

/**
 * Valida la configuración escrita por el usuario. Devuelve solo los campos
 * con error, cada uno con el mensaje exacto que se muestra en pantalla.
 */
export function validarMembresia(datos: DatosFormulario): ErroresMembresia {
  const errores: ErroresMembresia = {};

  if (!Number.isInteger(datos.precio) || datos.precio <= 0) {
    errores.precio = MENSAJE_PRECIO;
  }

  if (!Number.isInteger(datos.meses) || datos.meses < 1 || datos.meses > 24) {
    errores.duracion = MENSAJE_DURACION;
  }

  if (datos.diasSemana.length === 0) {
    errores.diasSemana = MENSAJE_DIAS;
  }

  return errores;
}

export function tieneErrores(errores: ErroresMembresia): boolean {
  return Object.keys(errores).length > 0;
}

export interface VistaPreviaMembresia {
  totalClases: number;
  costoPorClase: number | null;
}

/** Calcula la vista previa del formulario con los valores actuales. */
export function previsualizarMembresia(
  precio: number,
  meses: number,
  diasSemana: readonly number[],
): VistaPreviaMembresia {
  const mesesValidos = Number.isInteger(meses) && meses > 0 && meses <= 24;
  const totalClases = mesesValidos ? meses * 4 * diasSemana.length : 0;
  const costoPorClase = precio > 0 && totalClases > 0 ? precio / totalClases : null;

  return { totalClases, costoPorClase };
}
