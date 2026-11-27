import { useEffect, useState } from 'react';

const CONSULTA = '(prefers-reduced-motion: reduce)';

/** `true` si la persona pidió menos movimiento. */
export function usaMovimientoReducido(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(CONSULTA).matches
    : false;
}

/** Anima de `origen` (0 por defecto) hacia `destino`; con movimiento reducido devuelve `destino` directo. */
export function useConteo(destino: number, duracionMs = 700, origen = 0): number {
  const [valor, setValor] = useState(() => (usaMovimientoReducido() ? destino : origen));

  useEffect(() => {
    if (usaMovimientoReducido()) {
      setValor(destino);
      return undefined;
    }
    let cuadro = 0;
    let inicio: number | null = null;
    const paso = (ahora: number) => {
      inicio ??= ahora;
      const avance = Math.min((ahora - inicio) / duracionMs, 1);
      setValor(origen + (destino - origen) * (1 - (1 - avance) ** 3));
      if (avance < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [destino, duracionMs, origen]);

  return valor;
}
