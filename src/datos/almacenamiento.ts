import { CLAVE_ALMACENAMIENTO, migrarDocumento, type DocumentoApp } from './documento';

/** Lo mínimo que necesitamos de `localStorage`; permite inyectar uno falso en pruebas. */
export interface Almacen {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
  removeItem(clave: string): void;
}

export type ResultadoLectura =
  | { estado: 'vacio' }
  | { estado: 'valido'; documento: DocumentoApp }
  | { estado: 'invalido' };

/** `localStorage` del navegador, o `null` si no está disponible. */
export function obtenerAlmacen(): Almacen | null {
  try {
    if (typeof window === 'undefined') {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Lee y valida el documento guardado. Nunca lanza: informa el resultado. */
export function leerDocumento(almacen: Almacen | null = obtenerAlmacen()): ResultadoLectura {
  if (!almacen) {
    return { estado: 'vacio' };
  }

  let crudo: string | null;
  try {
    crudo = almacen.getItem(CLAVE_ALMACENAMIENTO);
  } catch {
    return { estado: 'invalido' };
  }

  if (crudo === null) {
    return { estado: 'vacio' };
  }

  try {
    const valor: unknown = JSON.parse(crudo);
    const documento = migrarDocumento(valor);
    return documento ? { estado: 'valido', documento } : { estado: 'invalido' };
  } catch {
    return { estado: 'invalido' };
  }
}

/** Borra el documento guardado. Devuelve `false` si el navegador no lo permite. */
export function borrarDocumento(almacen: Almacen | null = obtenerAlmacen()): boolean {
  if (!almacen) {
    return false;
  }

  try {
    almacen.removeItem(CLAVE_ALMACENAMIENTO);
    return true;
  } catch {
    return false;
  }
}

/** Guarda el documento. Devuelve `false` si el navegador no lo permite. */
export function guardarDocumento(
  documento: DocumentoApp,
  almacen: Almacen | null = obtenerAlmacen(),
): boolean {
  if (!almacen) {
    return false;
  }

  try {
    almacen.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(documento));
    return true;
  } catch {
    return false;
  }
}
