import { calcularCosto } from './membresia';
import { inicioDeSemana, sumarDias } from './fechas';
import type { ClaseCalculada, ConfiguracionMembresia, ResumenMembresia } from './tipos';

/** Qué pasa hoy respecto a la membresía. */
export type SituacionHoy =
  | 'toca'
  | 'asistida'
  | 'faltada'
  | 'descanso'
  | 'antesDeEmpezar'
  | 'terminada';

export interface EstadoHoy {
  situacion: SituacionHoy;
  /** Clase programada para hoy, si la hay. */
  claseDeHoy: ClaseCalculada | null;
  /** Primera clase posterior a hoy, si la hay. */
  proximaClase: ClaseCalculada | null;
}

/** Situación de hoy: toca ir, ya se marcó, descanso, o fuera del periodo. */
export function estadoDeHoy(resumen: ResumenMembresia, hoy: string): EstadoHoy {
  const claseDeHoy = resumen.clases.find((clase) => clase.fecha === hoy) ?? null;
  const proximaClase = resumen.clases.find((clase) => clase.fecha > hoy) ?? null;

  if (hoy < resumen.fechaInicio) {
    return { situacion: 'antesDeEmpezar', claseDeHoy: null, proximaClase };
  }
  if (hoy > resumen.fechaFin) {
    return { situacion: 'terminada', claseDeHoy: null, proximaClase: null };
  }
  if (!claseDeHoy) {
    return { situacion: 'descanso', claseDeHoy: null, proximaClase };
  }

  const situacion: SituacionHoy = claseDeHoy.estado === 'pendiente' ? 'toca' : claseDeHoy.estado;
  return { situacion, claseDeHoy, proximaClase };
}

export interface RiesgoDeFaltar {
  /** Costo de la clase en juego; `null` si no hay una clase por jugar. */
  plata: number | null;
  /** Clases consecutivas asistidas que se perderían. */
  rachaPerdida: number;
  /** Costo por clase si se falta a la clase en juego. */
  nuevoCosto: number | null;
  /** `true` si faltar rompe una semana (lun–dom) que aún puede salir perfecta. */
  pierdeSemanaPerfecta: boolean;
}

/** Qué se pierde si se falta a la clase de hoy (o a la próxima si hoy no toca). */
export function riesgoDeFaltar(
  resumen: ResumenMembresia,
  membresia: ConfiguracionMembresia,
  hoy: string,
): RiesgoDeFaltar {
  const { claseDeHoy, proximaClase } = estadoDeHoy(resumen, hoy);
  const enJuego = claseDeHoy?.estado === 'pendiente' ? claseDeHoy : proximaClase;

  const inicio = inicioDeSemana(hoy);
  const fin = sumarDias(inicio, 6);
  const clasesDeLaSemana = resumen.clases.filter(
    (clase) => clase.fecha >= inicio && clase.fecha <= fin,
  );
  const pierdeSemanaPerfecta =
    clasesDeLaSemana.length > 0 &&
    clasesDeLaSemana.every(
      (clase) => clase.estado === 'asistida' || (clase.estado === 'pendiente' && clase.fecha >= hoy),
    );

  return {
    plata: enJuego?.costoVigente ?? null,
    rachaPerdida: resumen.rachaActual,
    nuevoCosto: calcularCosto(membresia.precio, resumen.totalClases, resumen.faltadas + 1),
    pierdeSemanaPerfecta,
  };
}

/** Clases pasadas (anteriores a hoy) que siguen sin marcar. */
export function clasesSinMarcar(resumen: ResumenMembresia, hoy: string): ClaseCalculada[] {
  return resumen.clases.filter((clase) => clase.estado === 'pendiente' && clase.fecha < hoy);
}

export type TipoDiaSemana = 'asistida' | 'faltada' | 'hoy' | 'clase' | 'descanso';

export interface DiaTira {
  fecha: string;
  letra: 'L' | 'M' | 'X' | 'J' | 'V' | 'S' | 'D';
  tipo: TipoDiaSemana;
}

const LETRAS: DiaTira['letra'][] = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/** Los 7 días (lunes a domingo) de la semana de hoy con el tipo de cada uno. */
export function tiraSemana(resumen: ResumenMembresia, hoy: string): DiaTira[] {
  const inicio = inicioDeSemana(hoy);

  return LETRAS.map((letra, indice) => {
    const fecha = sumarDias(inicio, indice);
    const clase = resumen.clases.find((c) => c.fecha === fecha);

    let tipo: TipoDiaSemana;
    if (!clase) {
      tipo = 'descanso';
    } else if (clase.estado !== 'pendiente') {
      tipo = clase.estado;
    } else {
      tipo = fecha === hoy ? 'hoy' : 'clase';
    }
    return { fecha, letra, tipo };
  });
}
