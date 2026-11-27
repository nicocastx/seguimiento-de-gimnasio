import { useEffect, useRef, useState } from 'react';
import { nombreDiaSemana, type ClaseCalculada, type EstadoClase } from '../../logica';

interface Props {
  /** Clases pasadas sin marcar, la más antigua primero. */
  clases: ClaseCalculada[];
  onCambiarEstado(fecha: string, estado: EstadoClase): void;
}

const BLOQUEO_MS = 400;

/** Pregunta por la clase pasada más antigua que quedó sin marcar. */
export default function PreguntaOlvidada({ clases, onCambiarEstado }: Props) {
  const [bloqueada, setBloqueada] = useState(false);
  const bloqueo = useRef(false);
  const temporizador = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(temporizador.current), []);

  const [clase, ...resto] = clases;
  if (!clase) return null;

  // Tras responder, la pregunta pasa a la clase siguiente: se bloquea un instante
  // para que un doble toque no conteste también esa.
  const responder = (estado: EstadoClase) => {
    if (bloqueo.current) return;
    bloqueo.current = true;
    setBloqueada(true);
    temporizador.current = setTimeout(() => {
      bloqueo.current = false;
      setBloqueada(false);
    }, BLOQUEO_MS);
    onCambiarEstado(clase.fecha, estado);
  };

  const dia = Number(clase.fecha.slice(8));
  return (
    <section className="olvidada" aria-labelledby="titulo-olvidada">
      <strong id="titulo-olvidada">{`¿Fuiste el ${nombreDiaSemana(clase.fecha).toLowerCase()} ${dia}?`}</strong>
      <p>No lo marcaste y tu racha depende de esto.</p>
      {resto.length > 0 && <p className="olvidada-mas">{`y ${resto.length} más`}</p>}
      <div className="olvidada-botones">
        <button
          type="button"
          className="olvidada-si"
          disabled={bloqueada}
          onClick={() => responder('asistida')}
        >
          Sí, fui
        </button>
        <button
          type="button"
          className="olvidada-no"
          disabled={bloqueada}
          onClick={() => responder('faltada')}
        >
          No fui
        </button>
      </div>
    </section>
  );
}
