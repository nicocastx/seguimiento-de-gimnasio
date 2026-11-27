import {
  analizarMembresia,
  esFechaISOValida,
  evaluarLogros,
  generarFechasClases,
  hoyISO,
  type ConfiguracionMembresia,
  type EstadoClase,
  type EstadosClases,
} from '../logica';

/** Única clave de `localStorage` donde vive todo el estado de la aplicación. */
export const CLAVE_ALMACENAMIENTO = 'seguimiento-gimnasio';
export const VERSION_DOCUMENTO = 2;

/** Documento JSON versionado que se guarda en el navegador. */
export interface DocumentoApp {
  version: 2;
  membresia: ConfiguracionMembresia;
  /** Fecha `YYYY-MM-DD` → estado registrado. `pendiente` no se guarda. */
  estadosClases: EstadosClases;
  /** Ids de logros cuya celebración ya se mostró. */
  logrosVistos: string[];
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

function sonLogrosVistosValidos(valor: unknown): valor is string[] {
  return Array.isArray(valor) && valor.every((id) => typeof id === 'string');
}

/** Valida la estructura completa de un documento v2. */
export function esDocumentoValido(valor: unknown): valor is DocumentoApp {
  if (!esObjeto(valor) || valor.version !== VERSION_DOCUMENTO) {
    return false;
  }

  return (
    esConfiguracionValida(valor.membresia) &&
    esMapaEstadosValido(valor.estadosClases) &&
    sonLogrosVistosValidos(valor.logrosVistos)
  );
}

/**
 * Convierte un documento v1 o v2 válido en v2; cualquier otra cosa da `null`.
 * Al migrar un v1, los logros que ya estaban desbloqueados quedan como vistos
 * para no celebrarlos de golpe.
 */
export function migrarDocumento(valor: unknown, hoy: string = hoyISO()): DocumentoApp | null {
  if (esDocumentoValido(valor)) {
    return valor;
  }

  if (
    !esObjeto(valor) ||
    valor.version !== 1 ||
    !esConfiguracionValida(valor.membresia) ||
    !esMapaEstadosValido(valor.estadosClases)
  ) {
    return null;
  }

  const { membresia, estadosClases } = valor;
  const resumen = analizarMembresia(membresia, estadosClases, { hoy });
  const logrosVistos = evaluarLogros(resumen, membresia, hoy)
    .filter((logro) => logro.desbloqueado)
    .map((logro) => logro.id);

  return { version: 2, membresia, estadosClases, logrosVistos };
}

/**
 * Crea el documento a guardar. Al editar la membresía conserva únicamente los
 * estados de las fechas que siguen existiendo en el nuevo calendario.
 */
export function crearDocumento(
  membresia: ConfiguracionMembresia,
  estadosPrevios: EstadosClases = {},
  logrosVistos: readonly string[] = [],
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
    logrosVistos: [...logrosVistos],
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

/** Devuelve un documento con los ids agregados a `logrosVistos` (sin duplicados). */
export function conLogrosVistos(documento: DocumentoApp, ids: readonly string[]): DocumentoApp {
  const logrosVistos = [...documento.logrosVistos];
  for (const id of ids) {
    if (!logrosVistos.includes(id)) {
      logrosVistos.push(id);
    }
  }

  return logrosVistos.length === documento.logrosVistos.length
    ? documento
    : { ...documento, logrosVistos };
}
