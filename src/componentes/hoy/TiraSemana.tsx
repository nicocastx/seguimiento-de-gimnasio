import type { DiaTira, TipoDiaSemana } from '../../logica';
import Icono from '../Icono';

const ETIQUETAS: Record<TipoDiaSemana, string> = {
  asistida: 'asistida',
  faltada: 'faltada',
  hoy: 'hoy',
  clase: 'clase pendiente',
  descanso: 'descanso',
};

/** Los siete días de la semana (lunes a domingo) con el estado de cada uno. */
export default function TiraSemana({ dias }: { dias: DiaTira[] }) {
  return (
    <ol className="tira-semana" aria-label="Tu semana">
      {dias.map((dia) => (
        <li
          key={dia.fecha}
          className={`tira-dia${dia.tipo === 'hoy' ? ' tira-dia-hoy' : ''}`}
          aria-label={`${dia.letra}: ${ETIQUETAS[dia.tipo]}`}
        >
          <span aria-hidden="true">{dia.letra}</span>
          <i className={`tira-marca tira-${dia.tipo}`} aria-hidden="true">
            {dia.tipo === 'asistida' && <Icono nombre="check" />}
          </i>
        </li>
      ))}
    </ol>
  );
}
