import type { DiaSemana } from './tipos';

/**
 * Fechas sin hora: se construyen con componentes locales para que no haya
 * corrimientos por zona horaria ni por horario de verano.
 */

export function parsearFecha(fecha: string): Date {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return new Date(anio, mes - 1, dia);
}

export function formatearFechaISO(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

/** `true` si `fecha` es una fecha real en formato `YYYY-MM-DD`. */
export function esFechaISOValida(fecha: unknown): fecha is string {
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return false;
  }
  return formatearFechaISO(parsearFecha(fecha)) === fecha;
}

const formateadorFechaLarga = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** Fecha legible en español (ej. "2 de noviembre de 2026"). */
export function formatearFechaLarga(fecha: string): string {
  return formateadorFechaLarga.format(parsearFecha(fecha));
}

const formateadorFechaCorta = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** Fecha compacta para listas (ej. "2 nov 2026"). */
export function formatearFechaCorta(fecha: string): string {
  return formateadorFechaCorta.format(parsearFecha(fecha));
}

const formateadorDiaSemana = new Intl.DateTimeFormat('es-CO', { weekday: 'long' });

/** Nombre del día de la semana con inicial mayúscula (ej. "Lunes"). */
export function nombreDiaSemana(fecha: string): string {
  const nombre = formateadorDiaSemana.format(parsearFecha(fecha));
  return nombre.charAt(0).toUpperCase() + nombre.slice(1);
}

export function sumarDias(fecha: string, dias: number): string {
  const resultado = parsearFecha(fecha);
  resultado.setDate(resultado.getDate() + dias);
  return formatearFechaISO(resultado);
}

export function diaDeSemana(fecha: string): DiaSemana {
  return parsearFecha(fecha).getDay() as DiaSemana;
}

/** Fecha de hoy según el reloj del navegador, en formato `YYYY-MM-DD`. */
export function hoyISO(): string {
  return formatearFechaISO(new Date());
}

/** Lunes de la semana que contiene la fecha. */
export function inicioDeSemana(fecha: string): string {
  const dia = parsearFecha(fecha).getDay();
  const diasDesdeLunes = (dia + 6) % 7;
  return sumarDias(fecha, -diasDesdeLunes);
}

/** Domingo de la semana que contiene la fecha. */
export function finDeSemana(fecha: string): string {
  return sumarDias(inicioDeSemana(fecha), 6);
}

/** `true` si `fecha` está entre `desde` y `hasta` (ambos inclusive). */
export function entreFechas(fecha: string, desde: string, hasta: string): boolean {
  return fecha >= desde && fecha <= hasta;
}
