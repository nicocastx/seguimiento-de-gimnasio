import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { borrarDocumento, guardarDocumento, leerDocumento } from '../datos/almacenamiento';
import { conEstadoClase, conLogrosVistos, crearDocumento, type DocumentoApp } from '../datos/documento';
import { parsearDocumentoImportado } from '../datos/transferencia';
import type { ConfiguracionMembresia, EstadoClase } from '../logica';

export const MENSAJE_LECTURA = 'No se pudieron leer los datos guardados';
const MENSAJE_GUARDADO = 'No se pudieron guardar los datos';
const MENSAJE_BORRADO = 'No se pudieron borrar los datos';

/** Resultado de intentar restaurar un respaldo importado. */
export type ResultadoImportacionApp = 'ok' | 'invalido' | 'error';

interface EstadoDatos {
  documento: DocumentoApp | null;
  /** Aviso visible en el formulario (lectura corrupta o guardado fallido). */
  aviso: string | null;
}

export interface ValorDatos extends EstadoDatos {
  editando: boolean;
  iniciarEdicion(): void;
  cancelarEdicion(): void;
  /** Guarda la configuración y devuelve `false` si la persistencia falló. */
  guardarConfiguracion(configuracion: ConfiguracionMembresia): boolean;
  /** Actualiza el estado de una clase y lo persiste de inmediato. */
  actualizarEstadoClase(fecha: string, estado: EstadoClase): boolean;
  /** Registra logros ya celebrados y los persiste. */
  marcarLogrosVistos(ids: readonly string[]): boolean;
  /**
   * Reemplaza los datos por los de un respaldo. Con un archivo inválido no
   * cambia nada y devuelve `'invalido'`.
   */
  importarDocumento(contenido: string): ResultadoImportacionApp;
  /** Borra todos los datos y vuelve al formulario de configuración. */
  reiniciarMembresia(): boolean;
}

const DatosContexto = createContext<ValorDatos | null>(null);

function leerEstadoInicial(): EstadoDatos {
  const resultado = leerDocumento();

  if (resultado.estado === 'valido') {
    return { documento: resultado.documento, aviso: null };
  }
  if (resultado.estado === 'invalido') {
    return { documento: null, aviso: MENSAJE_LECTURA };
  }
  return { documento: null, aviso: null };
}

export function ProveedorDatos({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoDatos>(leerEstadoInicial);
  const [editando, setEditando] = useState(false);
  // Último documento escrito: permite encadenar escrituras antes de re-renderizar.
  const documentoRef = useRef<DocumentoApp | null>(estado.documento);

  const publicar = useCallback((documento: DocumentoApp | null) => {
    documentoRef.current = documento;
    setEstado({ documento, aviso: null });
  }, []);

  const fallo = useCallback((mensaje: string) => {
    setEstado((previo) => ({ ...previo, aviso: mensaje }));
  }, []);

  const guardarConfiguracion = useCallback(
    (configuracion: ConfiguracionMembresia): boolean => {
      const actual = documentoRef.current;
      const documento = crearDocumento(configuracion, actual?.estadosClases, actual?.logrosVistos);

      if (!guardarDocumento(documento)) {
        fallo(MENSAJE_GUARDADO);
        return false;
      }

      publicar(documento);
      setEditando(false);
      return true;
    },
    [publicar, fallo],
  );

  const actualizarEstadoClase = useCallback(
    (fecha: string, estadoClase: EstadoClase): boolean => {
      const actual = documentoRef.current;
      if (!actual) {
        return false;
      }

      const documento = conEstadoClase(actual, fecha, estadoClase);

      if (!guardarDocumento(documento)) {
        fallo(MENSAJE_GUARDADO);
        return false;
      }

      publicar(documento);
      return true;
    },
    [publicar, fallo],
  );

  const marcarLogrosVistos = useCallback(
    (ids: readonly string[]): boolean => {
      const actual = documentoRef.current;
      if (!actual) {
        return false;
      }

      const documento = conLogrosVistos(actual, ids);

      if (documento === actual) {
        return true;
      }

      if (!guardarDocumento(documento)) {
        fallo(MENSAJE_GUARDADO);
        return false;
      }

      publicar(documento);
      return true;
    },
    [publicar, fallo],
  );

  const importarDocumento = useCallback(
    (contenido: string): ResultadoImportacionApp => {
      const resultado = parsearDocumentoImportado(contenido);

      if (resultado.estado === 'invalido') {
        return 'invalido';
      }

      if (!guardarDocumento(resultado.documento)) {
        fallo(MENSAJE_GUARDADO);
        return 'error';
      }

      publicar(resultado.documento);
      setEditando(false);
      return 'ok';
    },
    [publicar, fallo],
  );

  const reiniciarMembresia = useCallback((): boolean => {
    if (!borrarDocumento()) {
      fallo(MENSAJE_BORRADO);
      return false;
    }

    publicar(null);
    setEditando(false);
    return true;
  }, [publicar, fallo]);

  const valor = useMemo<ValorDatos>(
    () => ({
      ...estado,
      editando,
      iniciarEdicion: () => setEditando(true),
      cancelarEdicion: () => setEditando(false),
      guardarConfiguracion,
      actualizarEstadoClase,
      marcarLogrosVistos,
      importarDocumento,
      reiniciarMembresia,
    }),
    [estado, editando, guardarConfiguracion, actualizarEstadoClase, marcarLogrosVistos, importarDocumento, reiniciarMembresia],
  );

  return <DatosContexto.Provider value={valor}>{children}</DatosContexto.Provider>;
}

export function useDatos(): ValorDatos {
  const valor = useContext(DatosContexto);

  if (!valor) {
    throw new Error('useDatos debe usarse dentro de ProveedorDatos');
  }

  return valor;
}
