import {
  formatearFechaCorta,
  formatearMoneda,
  nombreDiaSemana,
  type ClaseCalculada,
  type EstadoClase,
} from '../logica';

interface Props {
  clases: ClaseCalculada[];
  onCambiarEstado(fecha: string, estado: EstadoClase): void;
}

function etiquetaEstado(clase: ClaseCalculada): string {
  if (clase.estado === 'asistida') {
    return 'Asistida';
  }
  if (clase.estado === 'faltada') {
    return 'Faltada';
  }
  return clase.esFutura ? 'Pendiente' : 'Sin registrar';
}

function claseEstado(clase: ClaseCalculada): string {
  if (clase.estado !== 'pendiente') {
    return clase.estado;
  }
  return clase.esFutura ? 'pendiente' : 'sin-registrar';
}

/**
 * Lista cronológica de clases con su estado y costo vigente. Solo las clases
 * de hoy o anteriores se pueden marcar; las futuras muestran los botones
 * deshabilitados.
 */
export default function ListaClases({ clases, onCambiarEstado }: Props) {
  return (
    <ul className="lista-clases">
      {clases.map((clase) => {
        const etiqueta = etiquetaEstado(clase);
        const fechaLegible = `${nombreDiaSemana(clase.fecha)} ${formatearFechaCorta(clase.fecha)}`;

        return (
          <li
            className={`clase clase-${claseEstado(clase)}`}
            key={clase.fecha}
            aria-label={`Clase del ${fechaLegible}`}
          >
            <div className="clase-cabecera">
              <span className="clase-fecha">{formatearFechaCorta(clase.fecha)}</span>
              <span className={`estado estado-${claseEstado(clase)}`}>{etiqueta}</span>
            </div>
            <p className="clase-detalle">
              {nombreDiaSemana(clase.fecha)} · Costo de esta clase:{' '}
              <strong>{formatearMoneda(clase.costoVigente)}</strong>
            </p>
            <div className="clase-acciones">
              <button
                type="button"
                className="boton boton-mini"
                onClick={() => onCambiarEstado(clase.fecha, 'asistida')}
                disabled={clase.esFutura}
                aria-pressed={clase.estado === 'asistida'}
              >
                Asistí
              </button>
              <button
                type="button"
                className="boton boton-mini boton-falta"
                onClick={() => onCambiarEstado(clase.fecha, 'faltada')}
                disabled={clase.esFutura}
                aria-pressed={clase.estado === 'faltada'}
              >
                Falté
              </button>
              {!clase.esFutura && clase.estado !== 'pendiente' && (
                <button
                  type="button"
                  className="boton boton-mini boton-secundario"
                  onClick={() => onCambiarEstado(clase.fecha, 'pendiente')}
                >
                  Deshacer
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
