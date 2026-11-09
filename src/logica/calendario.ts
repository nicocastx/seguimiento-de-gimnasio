import { formatearFechaISO } from './fechas';
import { fechaFinMembresia } from './membresia';
import type { ClaseCalculada, ConfiguracionMembresia, EstadoClase } from './tipos';

/** Mes del calendario; `mes` va de 1 (enero) a 12 (diciembre). */
export interface MesCalendario {
  anio: number;
  mes: number;
}

/** Encabezados de la cuadrícula, de lunes a domingo. */
export const DIAS_SEMANA_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;

const NOMBRES_MES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/** Estados visuales de un día de clase en el calendario mensual. */
export type EstadoCalendario =
  | 'asistida'
  | 'faltada'
  | 'pendiente-futura'
  | 'pasada-sin-registrar';

/** Mes al que pertenece una fecha `YYYY-MM-DD`. */
export function mesDeFecha(fecha: string): MesCalendario {
  const [anio, mes] = fecha.split('-').map(Number);
  return { anio, mes };
}

/** Título del mes en español, en minúsculas: `noviembre 2026`. */
export function formatearMes(anio: number, mes: number): string {
  return `${NOMBRES_MES[mes - 1] ?? ''} ${anio}`;
}

/** Todos los meses que tocan el periodo de la membresía, en orden. */
export function mesesEntre(inicio: string, fin: string): MesCalendario[] {
  const desde = mesDeFecha(inicio);
  const hasta = mesDeFecha(fin);
  const meses: MesCalendario[] = [];

  let { anio, mes } = desde;
  while (anio < hasta.anio || (anio === hasta.anio && mes <= hasta.mes)) {
    meses.push({ anio, mes });
    mes += 1;
    if (mes > 12) {
      mes = 1;
      anio += 1;
    }
  }

  return meses;
}

/** Meses que tocan el periodo de la membresía. */
export function mesesDeMembresia(membresia: ConfiguracionMembresia): MesCalendario[] {
  return mesesEntre(membresia.fechaInicio, fechaFinMembresia(membresia));
}

/**
 * Mes que se muestra al abrir el calendario: el actual si hoy está dentro del
 * periodo de la membresía; si no, el mes de inicio.
 */
export function indiceMesInicial(
  meses: MesCalendario[],
  membresia: ConfiguracionMembresia,
  hoy: string,
): number {
  const fin = fechaFinMembresia(membresia);
  const dentroDelPeriodo = hoy >= membresia.fechaInicio && hoy <= fin;
  const objetivo = mesDeFecha(dentroDelPeriodo ? hoy : membresia.fechaInicio);
  const indice = meses.findIndex(
    (item) => item.anio === objetivo.anio && item.mes === objetivo.mes,
  );
  return indice >= 0 ? indice : 0;
}

/** Avanza o retrocede el índice de mes sin salir de los meses permitidos. */
export function desplazarIndiceMes(indice: number, delta: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return Math.min(Math.max(indice + delta, 0), total - 1);
}

/**
 * Cuadrícula del mes en semanas de 7 días que empiezan en lunes. Las celdas
 * fuera del mes son `null`; el resto son fechas `YYYY-MM-DD`.
 */
export function crearCuadriculaMes(anio: number, mes: number): (string | null)[][] {
  const primerDia = new Date(anio, mes - 1, 1);
  const desplazamiento = (primerDia.getDay() + 6) % 7;
  const diasEnMes = new Date(anio, mes, 0).getDate();

  const celdas: (string | null)[] = Array.from({ length: desplazamiento }, () => null);
  for (let dia = 1; dia <= diasEnMes; dia += 1) {
    celdas.push(formatearFechaISO(new Date(anio, mes - 1, dia)));
  }
  while (celdas.length % 7 !== 0) {
    celdas.push(null);
  }

  const semanas: (string | null)[][] = [];
  for (let indice = 0; indice < celdas.length; indice += 7) {
    semanas.push(celdas.slice(indice, indice + 7));
  }
  return semanas;
}

/**
 * Estado visual de una clase: asistida, faltada, pendiente si todavía es
 * futura, o "sin registrar" si ya pasó (incluido hoy) y no tiene registro.
 */
export function estadoCalendario(clase: ClaseCalculada, hoy: string): EstadoCalendario {
  if (clase.estado === 'asistida' || clase.estado === 'faltada') {
    return clase.estado;
  }
  return clase.fecha > hoy ? 'pendiente-futura' : 'pasada-sin-registrar';
}

/**
 * Siguiente estado al pulsar un día del calendario:
 * asistida → faltada → pendiente → asistida.
 */
export function siguienteEstadoCalendario(estado: EstadoClase): EstadoClase {
  if (estado === 'asistida') {
    return 'faltada';
  }
  if (estado === 'faltada') {
    return 'pendiente';
  }
  return 'asistida';
}
