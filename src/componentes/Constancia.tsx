import {
  avisoMetaSemanal,
  describirRacha,
  formatearFechaCorta,
  textoMetaSemanal,
  type ResumenMembresia,
} from '../logica';

interface Props {
  resumen: ResumenMembresia;
}

/**
 * Tarjetas de constancia de HU-05: racha actual, mejor racha y avance de la
 * meta semanal (lunes a domingo).
 */
export default function Constancia({ resumen }: Props) {
  const { rachaActual, mejorRacha, progresoSemanal } = resumen;
  const aviso = avisoMetaSemanal(progresoSemanal);

  return (
    <div className="constancia">
      <div className="constancia-item">
        <span className="constancia-etiqueta">Racha actual</span>
        <strong className="constancia-valor">{rachaActual}</strong>
        <span className="constancia-detalle">{describirRacha(rachaActual)}</span>
      </div>

      <div className="constancia-item">
        <span className="constancia-etiqueta">Mejor racha</span>
        <strong className="constancia-valor">{mejorRacha}</strong>
        <span className="constancia-detalle">{describirRacha(mejorRacha)}</span>
      </div>

      <div className="constancia-item constancia-semanal">
        <span className="constancia-etiqueta">Meta semanal</span>
        <strong className="constancia-valor constancia-valor-texto">
          {textoMetaSemanal(progresoSemanal)}
        </strong>
        {progresoSemanal.dentroDelPeriodo ? (
          <span className="constancia-detalle">
            {`Semana del ${formatearFechaCorta(progresoSemanal.inicio)} al ${formatearFechaCorta(
              progresoSemanal.fin,
            )}`}
          </span>
        ) : (
          <span className="constancia-detalle">Hoy está fuera del periodo de la membresía</span>
        )}
        {aviso && <p className={`aviso-semanal aviso-semanal-${aviso.tono}`}>{aviso.texto}</p>}
      </div>
    </div>
  );
}
