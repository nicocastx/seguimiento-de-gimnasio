import { nombreDiaSemana, type ClaseCalculada, type EstadoClase } from '../../logica';

interface Props {
  /** Clases pasadas sin marcar, la más antigua primero. */
  clases: ClaseCalculada[];
  onCambiarEstado(fecha: string, estado: EstadoClase): void;
}

/** Pregunta por la clase pasada más antigua que quedó sin marcar. */
export default function PreguntaOlvidada({ clases, onCambiarEstado }: Props) {
  const [clase, ...resto] = clases;
  if (!clase) return null;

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
          onClick={() => onCambiarEstado(clase.fecha, 'asistida')}
        >
          Sí, fui
        </button>
        <button
          type="button"
          className="olvidada-no"
          onClick={() => onCambiarEstado(clase.fecha, 'faltada')}
        >
          No fui
        </button>
      </div>
    </section>
  );
}
