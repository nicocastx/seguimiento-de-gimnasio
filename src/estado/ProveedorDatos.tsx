import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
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

  const guardarConfiguracion = useCallback(
    (configuracion: ConfiguracionMembresia): boolean => {
      const documento = crearDocumento(
        configuracion,
        estado.documento?.estadosClases,
        estado.documento?.logrosVistos,
      );

      if (!guardarDocumento(documento)) {
        setEstado((previo) => ({ ...previo, aviso: MENSAJE_GUARDADO }));
        return false;
      }

      setEstado({ documento, aviso: null });
      setEditando(false);
      return true;
    },
    [estado.documento],
  );

  const actualizarEstadoClase = useCallback(
    (fecha: string, estadoClase: EstadoClase): boolean => {
      if (!estado.documento) {
        return false;
      }

      const documento = conEstadoClase(estado.documento, fecha, estadoClase);

      if (!guardarDocumento(documento)) {
        setEstado((previo) => ({ ...previo, aviso: MENSAJE_GUARDADO }));
        return false;
      }

      setEstado({ documento, aviso: null });
      return true;
    },
    [estado.documento],
  );

  const marcarLogrosVistos = useCallback(
    (ids: readonly string[]): boolean => {
      if (!estado.documento) {
        return false;
      }

      const documento = conLogrosVistos(estado.documento, ids);

      if (documento === estado.documento) {
        return true;
      }

      if (!guardarDocumento(documento)) {
        setEstado((previo) => ({ ...previo, aviso: MENSAJE_GUARDADO }));
        return false;
      }

      setEstado({ documento, aviso: null });
      return true;
    },
    [estado.documento],
  );

  const importarDocumento = useCallback((contenido: string): ResultadoImportacionApp => {
    const resultado = parsearDocumentoImportado(contenido);

    if (resultado.estado === 'invalido') {
      return 'invalido';
    }

    if (!guardarDocumento(resultado.documento)) {
      setEstado((previo) => ({ ...previo, aviso: MENSAJE_GUARDADO }));
      return 'error';
    }

    setEstado({ documento: resultado.documento, aviso: null });
    setEditando(false);
    return 'ok';
  }, []);

  const reiniciarMembresia = useCallback((): boolean => {
    if (!borrarDocumento()) {
      setEstado((previo) => ({ ...previo, aviso: MENSAJE_BORRADO }));
      return false;
    }

    setEstado({ documento: null, aviso: null });
    setEditando(false);
    return true;
  }, []);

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
