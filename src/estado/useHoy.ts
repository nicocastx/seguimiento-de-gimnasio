import { useEffect, useState } from 'react';
import { hoyISO } from '../logica/fechas';

/** Milisegundos hasta la próxima medianoche local (+1 s de margen). */
function msHastaMedianoche(): number {
  const ahora = new Date();
  const medianoche = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate() + 1,
  );
  return medianoche.getTime() - ahora.getTime() + 1000;
}

/** Fecha local de hoy (YYYY-MM-DD) que se mantiene al día mientras la app está abierta. */
export function useHoy(): string {
  const [hoy, setHoy] = useState(hoyISO);

  useEffect(() => {
    let temporizador: ReturnType<typeof setTimeout>;

    const actualizar = () => setHoy(hoyISO());
    const agendar = () => {
      temporizador = setTimeout(() => {
        actualizar();
        agendar();
      }, msHastaMedianoche());
    };
    const alVolver = () => {
      if (document.visibilityState !== 'hidden') actualizar();
    };

    agendar();
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('focus', actualizar);
    actualizar();

    return () => {
      clearTimeout(temporizador);
      document.removeEventListener('visibilitychange', alVolver);
      window.removeEventListener('focus', actualizar);
    };
  }, []);

  return hoy;
}
