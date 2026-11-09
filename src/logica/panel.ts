import { formatearMoneda } from './moneda';
import type { ClaseCalculada, ProgresoSemanal, ResumenMembresia } from './tipos';

/** Variación del costo por clase respecto al costo inicial. */
export interface AumentoCosto {
  /** Diferencia en pesos entre el costo actual y el inicial (sin redondear). */
  diferencia: number;
  /** Variación porcentual respecto al costo inicial. */
  porcentaje: number;
  /** Texto listo para mostrar: `+$71 (+2,1%)` o `Sin cambios`. */
  texto: string;
}

export type TonoMensaje = 'completada' | 'perfecto' | 'alerta' | 'neutral';

export interface MensajeMotivacional {
  tono: TonoMensaje;
  texto: string;
}

/** Porcentaje con un decimal y coma decimal (`2,1%`), como en el ejemplo. */
export function formatearPorcentaje(valor: number): string {
  const redondeado = Math.round(valor * 10) / 10;
  return `${redondeado.toFixed(1).replace('.', ',')}%`;
}

function formatearDiferencia(diferencia: number): string {
  const signo = diferencia < 0 ? '-' : '+';
  return `${signo}${formatearMoneda(Math.abs(diferencia))}`;
}

/**
 * Compara el costo de la próxima clase con el costo inicial. Sin faltas no hay
 * variación y el texto es "Sin cambios"; con faltas se muestra la diferencia y
 * el porcentaje, por ejemplo `+$71 (+2,1%)`.
 */
export function calcularAumentoCosto(resumen: ResumenMembresia): AumentoCosto {
  const { costoInicial, costoProximaClase, faltadas } = resumen;

  if (costoInicial === null || costoProximaClase === null) {
    return { diferencia: 0, porcentaje: 0, texto: 'Sin cambios' };
  }

  const diferencia = costoProximaClase - costoInicial;
  const porcentaje = costoInicial === 0 ? 0 : (diferencia / costoInicial) * 100;

  if (faltadas === 0) {
    return { diferencia, porcentaje, texto: 'Sin cambios' };
  }

  const signo = diferencia < 0 ? '-' : '+';
  return {
    diferencia,
    porcentaje,
    texto: `${formatearDiferencia(diferencia)} (${signo}${formatearPorcentaje(Math.abs(porcentaje))})`,
  };
}

/** Porcentaje de clases asistidas sobre el total planificado. */
export function porcentajeAsistencia(resumen: ResumenMembresia): number {
  if (resumen.totalClases === 0) {
    return 0;
  }
  return (resumen.asistidas / resumen.totalClases) * 100;
}

/** `true` si ya no queda ninguna clase por registrar ni clases futuras. */
export function membresiaCompletada(resumen: ResumenMembresia): boolean {
  return resumen.pendientes === 0 && resumen.clases.every((clase) => !clase.esFutura);
}

/** Última clase del historial que tiene un estado registrado. */
export function ultimaClaseRegistrada(resumen: ResumenMembresia): ClaseCalculada | null {
  for (let indice = resumen.clases.length - 1; indice >= 0; indice -= 1) {
    if (resumen.clases[indice].estado !== 'pendiente') {
      return resumen.clases[indice];
    }
  }
  return null;
}

/**
 * Mensaje motivacional con la prioridad definida en HU-04:
 * membresía completada → sin faltas → última registrada fue falta → resto.
 */
export function mensajeMotivacional(resumen: ResumenMembresia): MensajeMotivacional {
  if (membresiaCompletada(resumen)) {
    return {
      tono: 'completada',
      texto: `¡Membresía completada! Asististe a ${resumen.asistidas} de ${resumen.totalClases} clases.`,
    };
  }

  if (resumen.faltadas === 0) {
    return {
      tono: 'perfecto',
      texto: '¡Vas perfecto! Cada clase te cuesta lo mínimo.',
    };
  }

  const ultima = ultimaClaseRegistrada(resumen);
  if (ultima !== null && ultima.estado === 'faltada') {
    return {
      tono: 'alerta',
      texto: `Faltar te costó ${formatearMoneda(ultima.costoVigente)}. La próxima clase ya vale ${formatearMoneda(
        resumen.costoProximaClase,
      )}: ¡ve hoy!`,
    };
  }

  return {
    tono: 'neutral',
    texto: `Llevas ${formatearMoneda(resumen.dineroPerdido)} perdidos. Cada clase a la que vas lo compensa.`,
  };
}

export type TonoMetaSemanal = 'cumplida' | 'casi';

export interface AvisoMetaSemanal {
  tono: TonoMetaSemanal;
  texto: string;
}

/**
 * Texto del avance de la semana en curso: `X/Y clases`. Si hoy está fuera del
 * periodo de la membresía la tarjeta lo indica en lugar de mostrar el conteo.
 */
export function textoMetaSemanal(progreso: ProgresoSemanal): string {
  if (!progreso.dentroDelPeriodo) {
    return 'Sin clases programadas esta semana';
  }
  return `${progreso.asistidas}/${progreso.programadas} clases`;
}

/**
 * Aviso de la meta semanal: se cumple cuando las asistencias igualan las clases
 * programadas de la semana; falta una cuando queda exactamente una y todavía
 * hay clases pendientes de hoy en adelante en la semana.
 */
export function avisoMetaSemanal(progreso: ProgresoSemanal): AvisoMetaSemanal | null {
  if (!progreso.dentroDelPeriodo || progreso.programadas === 0) {
    return null;
  }

  if (progreso.asistidas === progreso.programadas) {
    return { tono: 'cumplida', texto: '¡Meta semanal cumplida!' };
  }

  const faltan = progreso.programadas - progreso.asistidas;
  if (faltan === 1 && progreso.pendientesPorVenir >= 1) {
    return { tono: 'casi', texto: '¡Te falta 1 clase para cumplir tu meta semanal!' };
  }

  return null;
}

/** Descripción de una racha para acompañar el número en el panel. */
export function describirRacha(cantidad: number): string {
  if (cantidad <= 0) {
    return 'Sin clases consecutivas';
  }
  if (cantidad === 1) {
    return '1 clase consecutiva';
  }
  return `${cantidad} clases consecutivas`;
}
