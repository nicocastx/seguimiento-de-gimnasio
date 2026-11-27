import { useEffect } from 'react';
import { formatearMoneda } from '../../logica';
import type { EfectoMarcado } from '../../logica';
import Icono from '../Icono';
import Confeti from './Confeti';
import { useConteo, usaMovimientoReducido } from './useConteo';

export type VarianteCelebracion = 'completa' | 'corta';

interface Props {
  efecto: EfectoMarcado;
  /** Fecha de la clase marcada. */
  fecha: string;
  variante: VarianteCelebracion;
  onDeshacer(): void;
  onCerrar(): void;
}

const DURACION_CORTA_MS = 4000;

/** Premio al marcar una clase: racha, plata ganada y logros nuevos. */
export default function Celebracion({ efecto, fecha, variante, onDeshacer, onCerrar }: Props) {
  const completa = variante === 'completa';
  const Titulo = completa ? 'h1' : 'h2';
  const total = useConteo(efecto.aprovechadoDespues, 700, efecto.aprovechadoDespues - (efecto.ganado ?? 0));

  useEffect(() => {
    if (completa) {
      if (!usaMovimientoReducido()) navigator.vibrate?.(60);
      return undefined;
    }
    const temporizador = setTimeout(onCerrar, DURACION_CORTA_MS);
    return () => clearTimeout(temporizador);
  }, [completa, onCerrar, efecto, fecha]);

  const racha = useConteo(efecto.rachaDespues, 700, efecto.rachaAntes);
  const sube = efecto.rachaDespues > efecto.rachaAntes;
  const delta = efecto.rachaDespues - efecto.rachaAntes;
  const textoSube = delta === 1 ? '+1 clase seguida' : `+${delta} clases seguidas`;
  const record =
    efecto.nuevoRecord || efecto.faltanParaRecord === 0
      ? '¡Nuevo récord!'
      : `${efecto.faltanParaRecord} más y superas tu mejor racha`;

  return (
    <section
      className={`celebracion celebracion-${variante}`}
      aria-labelledby="titulo-celebracion"
      role={completa ? undefined : 'status'}
    >
      {completa && !usaMovimientoReducido() && <Confeti />}
      <Titulo id="titulo-celebracion" className="titulo-pantalla">
        ¡Hecho!
      </Titulo>
      {sube ? (
        <>
          <div className="celebracion-racha">
            <Icono nombre="llama" />
            <span>{Math.round(racha)}</span>
          </div>
          <p className="celebracion-sube">{textoSube}</p>
          <p className="celebracion-record">{record}</p>
        </>
      ) : (
        efecto.pendientesPasadas > 0 && (
          <p className="celebracion-record">
            {`${efecto.pendientesPasadas === 1 ? 'Te queda' : 'Te quedan'} ${efecto.pendientesPasadas} por responder: tu racha se recalcula`}
          </p>
        )
      )}

      {efecto.ganado !== null && (
        <div className="celebracion-ganancia">
          <span>Aprovechaste hoy</span>
          <b>{`+${formatearMoneda(efecto.ganado)}`}</b>
          <small>{`Total aprovechado: ${formatearMoneda(Math.round(total))}`}</small>
        </div>
      )}

      {efecto.logrosNuevos.length > 0 && (
        <div className="celebracion-logro">
          <span className="celebracion-insignia">
            <Icono nombre="medalla" />
          </span>
          <p>
            <small>Logro desbloqueado</small>
            {efecto.logrosNuevos.map((logro) => (
              <strong key={logro.id}>{logro.titulo}</strong>
            ))}
          </p>
        </div>
      )}

      <div className="celebracion-acciones">
        {completa && (
          <button type="button" className="boton-hoy-secundario" onClick={onCerrar}>
            Continuar
          </button>
        )}
        <button type="button" className="celebracion-deshacer" onClick={onDeshacer}>
          Deshacer
        </button>
      </div>
    </section>
  );
}
