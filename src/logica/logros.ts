import { membresiaCompletada, porcentajeAsistencia } from './panel';
import { semanasDeMembresia } from './progreso';
import type { ConfiguracionMembresia, ResumenMembresia } from './tipos';

export type IdLogro =
  | 'primer-paso'
  | 'racha-5'
  | 'racha-10'
  | 'racha-15'
  | 'racha-20'
  | 'semana-perfecta'
  | 'mes-de-hierro'
  | 'volviste'
  | 'mitad-inversion'
  | 'hasta-el-final'
  | 'membresia-completa'
  | 'sin-faltas';

export interface LogroEvaluado {
  id: IdLogro;
  titulo: string;
  descripcion: string;
  desbloqueado: boolean;
  /** Fecha de la clase en la que se desbloqueó; `null` si sigue bloqueado. */
  fecha: string | null;
  progreso: { actual: number; meta: number } | null;
}

export const IDS_LOGROS: IdLogro[] = [
  'primer-paso',
  'racha-5',
  'racha-10',
  'racha-15',
  'racha-20',
  'semana-perfecta',
  'mes-de-hierro',
  'volviste',
  'mitad-inversion',
  'hasta-el-final',
  'membresia-completa',
  'sin-faltas',
];

const SEMANAS_MES_DE_HIERRO = 4;
const RACHAS = [5, 10, 15, 20] as const;

interface Definicion {
  titulo: string;
  descripcion: string;
}

const TEXTOS: Record<IdLogro, Definicion> = {
  'primer-paso': { titulo: 'Primer paso', descripcion: 'Tu primera clase' },
  'racha-5': { titulo: 'Racha de 5', descripcion: '5 clases seguidas' },
  'racha-10': { titulo: 'Racha de 10', descripcion: '10 clases seguidas' },
  'racha-15': { titulo: 'Racha de 15', descripcion: '15 clases seguidas' },
  'racha-20': { titulo: 'Racha de 20', descripcion: '20 clases seguidas' },
  'semana-perfecta': { titulo: 'Semana perfecta', descripcion: 'Fuiste a todas las clases de una semana' },
  'mes-de-hierro': { titulo: 'Mes de hierro', descripcion: '4 semanas perfectas seguidas' },
  volviste: { titulo: 'Volviste', descripcion: 'Fuiste después de faltar' },
  'mitad-inversion': {
    titulo: 'Mitad de la inversión',
    descripcion: 'Aprovechar la mitad de lo que pagaste',
  },
  'hasta-el-final': { titulo: 'Hasta el final', descripcion: 'Terminar con 90% o más de asistencia' },
  'membresia-completa': { titulo: 'Membresía completa', descripcion: 'Registrar todas las clases' },
  'sin-faltas': { titulo: 'Membresía sin faltas', descripcion: 'Terminar sin ninguna falta' },
};

/** Fecha en la que cada logro se cumplió por primera vez (`null` si no se cumplió). */
function fechasDeLogros(
  resumen: ResumenMembresia,
  membresia: ConfiguracionMembresia,
  hoy: string,
): Record<IdLogro, string | null> {
  const fechas = Object.fromEntries(IDS_LOGROS.map((id) => [id, null])) as Record<IdLogro, string | null>;
  const poner = (id: IdLogro, fecha: string) => {
    if (fechas[id] === null) {
      fechas[id] = fecha;
    }
  };

  let racha = 0;
  let aprovechado = 0;
  resumen.clases.forEach((clase, indice) => {
    if (clase.estado === 'asistida') {
      racha += 1;
      aprovechado += clase.costoVigente ?? 0;
      poner('primer-paso', clase.fecha);
      for (const meta of RACHAS) {
        if (racha >= meta) {
          poner(`racha-${meta}`, clase.fecha);
        }
      }
      if (indice > 0 && resumen.clases[indice - 1].estado === 'faltada') {
        poner('volviste', clase.fecha);
      }
      if (aprovechado >= membresia.precio / 2) {
        poner('mitad-inversion', clase.fecha);
      }
    } else {
      racha = 0;
    }
  });

  let consecutivas = 0;
  for (const semana of semanasDeMembresia(resumen, hoy)) {
    consecutivas = semana.perfecta ? consecutivas + 1 : 0;
    if (semana.perfecta) {
      const ultima = semana.clases[semana.clases.length - 1].fecha;
      poner('semana-perfecta', ultima);
      if (consecutivas >= SEMANAS_MES_DE_HIERRO) {
        poner('mes-de-hierro', ultima);
      }
    }
  }

  if (membresiaCompletada(resumen) && resumen.clases.length > 0) {
    const ultima = resumen.clases[resumen.clases.length - 1].fecha;
    poner('membresia-completa', ultima);
    if (porcentajeAsistencia(resumen) >= 90) {
      poner('hasta-el-final', ultima);
    }
    if (resumen.faltadas === 0) {
      poner('sin-faltas', ultima);
    }
  }

  return fechas;
}

function maxSemanasPerfectasSeguidas(resumen: ResumenMembresia, hoy: string): number {
  let maximo = 0;
  let actual = 0;
  for (const semana of semanasDeMembresia(resumen, hoy)) {
    actual = semana.perfecta ? actual + 1 : 0;
    maximo = Math.max(maximo, actual);
  }
  return maximo;
}

/** Evalúa los 12 logros a partir de los datos de la membresía. */
export function evaluarLogros(
  resumen: ResumenMembresia,
  membresia: ConfiguracionMembresia,
  hoy: string,
): LogroEvaluado[] {
  const fechas = fechasDeLogros(resumen, membresia, hoy);
  const mitad = membresia.precio / 2;

  const progresos: Partial<Record<IdLogro, { actual: number; meta: number }>> = {
    'primer-paso': { actual: Math.min(resumen.asistidas, 1), meta: 1 },
    'mes-de-hierro': {
      actual: Math.min(maxSemanasPerfectasSeguidas(resumen, hoy), SEMANAS_MES_DE_HIERRO),
      meta: SEMANAS_MES_DE_HIERRO,
    },
    'mitad-inversion': {
      // Mismo criterio que el desbloqueo: solo llega a la meta si `aprovechado >= mitad`.
      actual:
        resumen.dineroAprovechado >= mitad ? mitad : Math.floor(resumen.dineroAprovechado),
      meta: mitad,
    },
    'membresia-completa': {
      actual: resumen.asistidas + resumen.faltadas,
      meta: resumen.totalClases,
    },
  };
  for (const meta of RACHAS) {
    progresos[`racha-${meta}`] = { actual: Math.min(resumen.rachaActual, meta), meta };
  }

  return IDS_LOGROS.map((id) => ({
    id,
    ...TEXTOS[id],
    desbloqueado: fechas[id] !== null,
    fecha: fechas[id],
    progreso: progresos[id] ?? null,
  }));
}

/** El logro bloqueado más cercano de lograr; en empate, el primero de la lista. */
export function proximoLogro(logros: LogroEvaluado[]): LogroEvaluado | null {
  let mejor: LogroEvaluado | null = null;
  let mejorAvance = -1;
  for (const logro of logros) {
    if (logro.desbloqueado || logro.progreso === null || logro.progreso.meta <= 0) {
      continue;
    }
    const avance = logro.progreso.actual / logro.progreso.meta;
    if (avance > mejorAvance) {
      mejor = logro;
      mejorAvance = avance;
    }
  }
  return mejor;
}

/** Logros desbloqueados que todavía no se han mostrado. */
export function logrosNuevos(logros: LogroEvaluado[], vistos: readonly string[]): LogroEvaluado[] {
  return logros.filter((logro) => logro.desbloqueado && !vistos.includes(logro.id));
}
