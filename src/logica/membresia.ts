import {
  diaDeSemana,
  entreFechas,
  finDeSemana,
  hoyISO,
  inicioDeSemana,
  sumarDias,
} from './fechas';
import type {
  ClaseCalculada,
  ConfiguracionMembresia,
  EstadosClases,
  ProgresoSemanal,
  ResumenMembresia,
} from './tipos';

/** Cada mes de la membresía cuenta como 4 semanas de 7 días. */
export function semanasDeMeses(meses: number): number {
  return meses * 4;
}

/** Total de clases programadas: semanas × días elegidos. */
export function calcularTotalClases(membresia: ConfiguracionMembresia): number {
  return semanasDeMeses(membresia.meses) * membresia.diasSemana.length;
}

/** Último día del periodo de la membresía (inclusive). */
export function fechaFinMembresia(membresia: ConfiguracionMembresia): string {
  return sumarDias(membresia.fechaInicio, semanasDeMeses(membresia.meses) * 7 - 1);
}

/** Fechas de todas las clases programadas, en orden cronológico. */
export function generarFechasClases(membresia: ConfiguracionMembresia): string[] {
  const diasElegidos = new Set<number>(membresia.diasSemana);
  const diasDelPeriodo = semanasDeMeses(membresia.meses) * 7;
  const fechas: string[] = [];

  for (let i = 0; i < diasDelPeriodo; i += 1) {
    const fecha = sumarDias(membresia.fechaInicio, i);
    if (diasElegidos.has(diaDeSemana(fecha))) {
      fechas.push(fecha);
    }
  }

  return fechas;
}

/**
 * Costo de una clase: precio ÷ clases que aún se pueden cumplir.
 * Devuelve `null` cuando no quedan clases (evita la división por cero).
 */
export function calcularCosto(
  precio: number,
  totalClases: number,
  faltasPrevias: number,
): number | null {
  const clasesPosibles = totalClases - faltasPrevias;
  if (clasesPosibles <= 0) {
    return null;
  }
  return precio / clasesPosibles;
}

/** Costo por clase antes de cualquier falta. */
export function costoInicial(membresia: ConfiguracionMembresia): number | null {
  return calcularCosto(membresia.precio, calcularTotalClases(membresia), 0);
}

/** Costo de la próxima clase con las faltas registradas hasta ahora. */
export function costoProximaClase(
  membresia: ConfiguracionMembresia,
  faltas: number,
): number | null {
  return calcularCosto(membresia.precio, calcularTotalClases(membresia), faltas);
}

/**
 * Racha actual: clases asistidas consecutivas contando hacia atrás desde la
 * clase registrada más reciente. Las pendientes de hoy o futuras se ignoran
 * (todavía no se pierden); una falta o una clase pasada sin registrar corta la
 * racha.
 */
export function rachaActual(clases: ClaseCalculada[], hoy: string): number {
  let indice = clases.length - 1;

  while (indice >= 0 && clases[indice].estado === 'pendiente' && clases[indice].fecha >= hoy) {
    indice -= 1;
  }

  let racha = 0;
  for (; indice >= 0; indice -= 1) {
    if (clases[indice].estado !== 'asistida') {
      break;
    }
    racha += 1;
  }
  return racha;
}

/** Mejor racha: mayor secuencia de clases asistidas consecutivas del historial. */
export function mejorRacha(clases: ClaseCalculada[]): number {
  let mejor = 0;
  let actual = 0;

  for (const clase of clases) {
    if (clase.estado === 'asistida') {
      actual += 1;
      mejor = Math.max(mejor, actual);
    } else {
      actual = 0;
    }
  }

  return mejor;
}

/**
 * Progreso de la semana en curso (lunes a domingo). Si hoy está fuera del
 * periodo de la membresía no hay clases programadas que mostrar.
 */
export function progresoSemanal(
  clases: ClaseCalculada[],
  membresia: ConfiguracionMembresia,
  hoy: string,
): ProgresoSemanal {
  const inicio = inicioDeSemana(hoy);
  const fin = finDeSemana(hoy);
  const dentroDelPeriodo = entreFechas(hoy, membresia.fechaInicio, fechaFinMembresia(membresia));

  const clasesDeLaSemana = dentroDelPeriodo
    ? clases.filter((clase) => entreFechas(clase.fecha, inicio, fin))
    : [];

  return {
    inicio,
    fin,
    dentroDelPeriodo,
    asistidas: clasesDeLaSemana.filter((clase) => clase.estado === 'asistida').length,
    programadas: clasesDeLaSemana.length,
    pendientesPorVenir: clasesDeLaSemana.filter(
      (clase) => clase.estado === 'pendiente' && clase.fecha >= hoy,
    ).length,
  };
}

/** Arma el calendario de clases con estados y costos, y calcula todos los agregados. */
export function analizarMembresia(
  membresia: ConfiguracionMembresia,
  estados: EstadosClases = {},
  opciones: { hoy?: string } = {},
): ResumenMembresia {
  const hoy = opciones.hoy ?? hoyISO();
  const totalClases = calcularTotalClases(membresia);
  const fechas = generarFechasClases(membresia);

  let faltasPrevias = 0;
  const clases: ClaseCalculada[] = fechas.map((fecha) => {
    const estado = estados[fecha] ?? 'pendiente';
    const clase: ClaseCalculada = {
      fecha,
      diaSemana: diaDeSemana(fecha),
      estado,
      costoVigente: calcularCosto(membresia.precio, totalClases, faltasPrevias),
      esFutura: fecha > hoy,
    };
    if (estado === 'faltada') {
      faltasPrevias += 1;
    }
    return clase;
  });

  const dineroPerdido = clases
    .filter((clase) => clase.estado === 'faltada')
    .reduce((suma, clase) => suma + (clase.costoVigente ?? 0), 0);

  const dineroAprovechado = clases
    .filter((clase) => clase.estado === 'asistida')
    .reduce((suma, clase) => suma + (clase.costoVigente ?? 0), 0);

  return {
    totalClases,
    fechaInicio: membresia.fechaInicio,
    fechaFin: fechaFinMembresia(membresia),
    clases,
    costoInicial: calcularCosto(membresia.precio, totalClases, 0),
    costoProximaClase: calcularCosto(membresia.precio, totalClases, faltasPrevias),
    dineroPerdido,
    dineroAprovechado,
    asistidas: clases.filter((clase) => clase.estado === 'asistida').length,
    faltadas: clases.filter((clase) => clase.estado === 'faltada').length,
    pendientes: clases.filter((clase) => clase.estado === 'pendiente').length,
    rachaActual: rachaActual(clases, hoy),
    mejorRacha: mejorRacha(clases),
    progresoSemanal: progresoSemanal(clases, membresia, hoy),
  };
}
