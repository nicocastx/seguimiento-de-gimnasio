import { sumarDias } from './fechas';
import type { ClaseCalculada, ResumenMembresia } from './tipos';

export interface Proyeccion {
  /** Asistidas ÷ (asistidas + faltadas); `null` si aún no hay clases marcadas. */
  ritmo: number | null;
  /** Dinero aprovechado si se mantiene el ritmo actual; `null` sin ritmo. */
  estimado: number | null;
  /** Dinero aprovechado si no se falta a ninguna clase pendiente. */
  sinFaltarMas: number | null;
}

/** Cuánto dinero se aprovechará al final según el ritmo y si no se falta más. */
export function proyeccion(resumen: ResumenMembresia): Proyeccion {
  const marcadas = resumen.asistidas + resumen.faltadas;
  const ritmo = marcadas > 0 ? resumen.asistidas / marcadas : null;
  const costo = resumen.costoProximaClase;

  if (costo === null) {
    return {
      ritmo,
      estimado: ritmo === null ? null : resumen.dineroAprovechado,
      sinFaltarMas: resumen.dineroAprovechado,
    };
  }

  return {
    ritmo,
    estimado: ritmo === null ? null : resumen.dineroAprovechado + resumen.pendientes * ritmo * costo,
    sinFaltarMas: resumen.dineroAprovechado + resumen.pendientes * costo,
  };
}

export interface SemanaMembresia {
  /** Número de semana desde 1. */
  numero: number;
  inicio: string;
  fin: string;
  clases: ClaseCalculada[];
  esActual: boolean;
  /** `true` si la semana tiene clases y todas fueron asistidas. */
  perfecta: boolean;
}

/** Semanas de 7 días contadas desde el inicio de la membresía. */
export function semanasDeMembresia(resumen: ResumenMembresia, hoy: string): SemanaMembresia[] {
  const total = Math.ceil(
    (Date.parse(`${resumen.fechaFin}T00:00:00Z`) -
      Date.parse(`${resumen.fechaInicio}T00:00:00Z`) +
      86_400_000) /
      (7 * 86_400_000),
  );

  return Array.from({ length: total }, (_, indice) => {
    const inicio = sumarDias(resumen.fechaInicio, indice * 7);
    const fin = sumarDias(inicio, 6);
    const clases = resumen.clases.filter((clase) => clase.fecha >= inicio && clase.fecha <= fin);
    return {
      numero: indice + 1,
      inicio,
      fin,
      clases,
      esActual: hoy >= inicio && hoy <= fin,
      perfecta: clases.length > 0 && clases.every((clase) => clase.estado === 'asistida'),
    };
  });
}

export interface HistorialCosto {
  /** Veces que subió el costo por clase (una por cada falta). */
  subidas: number;
  ultimaFalta: string | null;
  inicial: number | null;
  actual: number | null;
}

/** Cómo ha cambiado el costo por clase a causa de las faltas. */
export function historialCosto(resumen: ResumenMembresia): HistorialCosto {
  const faltas = resumen.clases.filter((clase) => clase.estado === 'faltada');
  return {
    subidas: faltas.length,
    ultimaFalta: faltas.length > 0 ? faltas[faltas.length - 1].fecha : null,
    inicial: resumen.costoInicial,
    actual: resumen.costoProximaClase,
  };
}
