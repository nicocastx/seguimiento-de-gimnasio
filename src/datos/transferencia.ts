import { migrarDocumento, type DocumentoApp } from './documento';

/** Nombre del archivo que se descarga al exportar el respaldo. */
export const NOMBRE_ARCHIVO_RESPALDO = 'seguimiento-gimnasio.json';

/** Archivo listo para descargar. */
export interface Descarga {
  nombre: string;
  contenido: string;
}

export type ResultadoImportacion =
  | { estado: 'valido'; documento: DocumentoApp }
  | { estado: 'invalido' };

/**
 * Arma el respaldo con el mismo documento que vive en `localStorage`
 * (versión 2: membresía, estados de clases y logros vistos), formateado para ser legible.
 */
export function generarRespaldo(documento: DocumentoApp): Descarga {
  return {
    nombre: NOMBRE_ARCHIVO_RESPALDO,
    contenido: JSON.stringify(documento, null, 2),
  };
}

/**
 * Valida el contenido de un archivo `.json` antes de importarlo. Un archivo
 * corrupto, con una versión desconocida (se aceptan v1 y v2, migrando a v2) o con estructura incorrecta se rechaza.
 */
export function parsearDocumentoImportado(contenido: string): ResultadoImportacion {
  try {
    const valor: unknown = JSON.parse(contenido);
    const documento = migrarDocumento(valor);
    return documento ? { estado: 'valido', documento } : { estado: 'invalido' };
  } catch {
    return { estado: 'invalido' };
  }
}

/** Descarga el archivo en el navegador mediante un enlace temporal. */
export function descargarEnNavegador({ nombre, contenido }: Descarga): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return;
  }
  if (typeof URL.createObjectURL !== 'function') {
    return;
  }

  const blob = new Blob([contenido], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');

  enlace.href = url;
  enlace.download = nombre;
  enlace.rel = 'noopener';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();

  if (typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(url);
  }
}

/**
 * Genera y descarga el respaldo. Acepta un descargador inyectable para poder
 * probar el flujo sin depender de las APIs de descarga del navegador.
 */
export function exportarDocumento(
  documento: DocumentoApp,
  descargar: (descarga: Descarga) => void = descargarEnNavegador,
): Descarga {
  const respaldo = generarRespaldo(documento);
  descargar(respaldo);
  return respaldo;
}
