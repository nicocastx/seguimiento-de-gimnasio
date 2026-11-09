const formateadorNumero = new Intl.NumberFormat('es-CO', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Formatea pesos sin decimales con separador de miles (ej. `$160.000`).
 * El redondeo ocurre solo al mostrar el valor.
 */
export function formatearMoneda(valor: number | null): string {
  if (valor === null || !Number.isFinite(valor)) {
    return '—';
  }
  const signo = valor < 0 ? '-' : '';
  return `${signo}$${formateadorNumero.format(Math.abs(valor))}`;
}
