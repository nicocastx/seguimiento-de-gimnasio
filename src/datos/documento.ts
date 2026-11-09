import {
  esFechaISOValida,
  generarFechasClases,
  type ConfiguracionMembresia,
  type EstadoClase,
  type EstadosClases,
} from '../logica';

/** Única clave de `localStorage` donde vive todo el estado de la aplicación. */
export const CLAVE_ALMACENAMIENTO = 'seguimiento-gimnasio';
export const VERSION_DOCUMENTO = 1;

/** Documento JSON versionado que se guarda en el navegador. */
export interface DocumentoApp {
  version: 1;
  membresia: ConfiguracionMembresia;
  /** Fecha `YYYY-MM-DD` → estado registrado. `pendiente` no se guarda. */
  estadosClases: EstadosClases;
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function esConfiguracionValida(valor: unknown): valor is ConfiguracionMembresia {
  if (!esObjeto(valor)) {
    return false;
  }

  const { precio, fechaInicio, meses, diasSemana } = valor;

  if (typeof precio !== 'number' || !Number.isInteger(precio) || precio <= 0) {
    return false;
  }

  if (!esFechaISOValida(fechaInicio)) {
    return false;
  }

  if (typeof meses !== 'number' || !Number.isInteger(meses) || meses < 1 || meses > 24) {
    return false;
  }

  if (!Array.isArray(diasSemana) || diasSemana.length === 0) {
    return false;
  }

  const vistos = new Set<number>();
  for (const dia of diasSemana) {
    if (typeof dia !== 'number' || !Number.isInteger(dia) || dia < 0 || dia > 6 || vistos.has(dia)) {
      return false;
    }
    vistos.add(dia);
  }

  return true;
}

function esMapaEstadosValido(valor: unknown): valor is EstadosClases {
  if (!esObjeto(valor)) {
    return false;
  }

  return Object.entries(valor).every(
    ([fecha, estado]) =>
      esFechaISOValida(fecha) && (estado === 'asistida' || estado === 'faltada'),
  );
}

/** Valida la estructura completa de un documento leído de `localStorage`. */
export function esDocumentoValido(valor: unknown): valor is DocumentoApp {
  if (!esObjeto(valor) || valor.version !== VERSION_DOCUMENTO) {
    return false;
  }

  return esConfiguracionValida(valor.membresia) && esMapaEstadosValido(valor.estadosClases);
}

/**
 * Crea el documento a guardar. Al editar la membresía conserva únicamente los
 * estados de las fechas que siguen existiendo en el nuevo calendario.
 */
export function crearDocumento(
  membresia: ConfiguracionMembresia,
  estadosPrevios: EstadosClases = {},
): DocumentoApp {
  const fechasVigentes = new Set(generarFechasClases(membresia));
  const estadosClases: EstadosClases = {};

  for (const [fecha, estado] of Object.entries(estadosPrevios)) {
    if (fechasVigentes.has(fecha) && (estado === 'asistida' || estado === 'faltada')) {
      estadosClases[fecha] = estado;
    }
  }

  return {
    version: VERSION_DOCUMENTO,
    membresia: { ...membresia, diasSemana: [...membresia.diasSemana] },
    estadosClases,
  };
}

/**
 * Devuelve un documento nuevo con el estado de una clase actualizado.
 * `pendiente` elimina el registro (es la ausencia de estado). Las fechas que
 * no pertenecen al calendario de la membresía se ignoran.
 */
export function conEstadoClase(
  documento: DocumentoApp,
  fecha: string,
  estado: EstadoClase,
): DocumentoApp {
  const fechasVigentes = new Set(generarFechasClases(documento.membresia));

  if (!fechasVigentes.has(fecha)) {
    return documento;
  }

  const estadosClases = { ...documento.estadosClases };

  if (estado === 'pendiente') {
    delete estadosClases[fecha];
  } else {
    estadosClases[fecha] = estado;
  }

  return { ...documento, estadosClases };
}
