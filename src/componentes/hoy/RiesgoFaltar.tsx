import { formatearMoneda, type RiesgoDeFaltar } from '../../logica';
import Icono from '../Icono';

/** Qué se pierde si se falta a la clase de hoy. */
export default function RiesgoFaltar({ riesgo }: { riesgo: RiesgoDeFaltar }) {
  return (
    <section className="riesgo" aria-labelledby="titulo-riesgo">
      <h2 id="titulo-riesgo" className="riesgo-titulo">
        <Icono nombre="alerta" />
        Si faltas hoy
      </h2>
      <ul className="riesgo-lista">
        {riesgo.plata !== null && (
          <li>
            Pierdes <b>{formatearMoneda(riesgo.plata)}</b>
          </li>
        )}
        {riesgo.rachaPerdida > 0 && (
          <li>
            Tu racha <b>{`${riesgo.rachaPerdida} → 0`}</b>
          </li>
        )}
        {riesgo.nuevoCosto !== null && (
          <li>
            Cada clase pasa a <b>{formatearMoneda(riesgo.nuevoCosto)}</b>
          </li>
        )}
        {riesgo.pierdeSemanaPerfecta && (
          <li>
            Semana perfecta <b>perdida</b>
          </li>
        )}
      </ul>
    </section>
  );
}
