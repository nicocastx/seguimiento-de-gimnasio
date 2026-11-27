import {
  clasesSinMarcar,
  estadoDeHoy,
  formatearFechaLarga,
  formatearMoneda,
  nombreDiaSemana,
  riesgoDeFaltar,
  tiraSemana,
  type ClaseCalculada,
  type EstadoClase,
  type ResumenMembresia,
  type SituacionHoy,
} from '../../logica';
import type { DocumentoApp } from '../../datos/documento';
import Icono from '../Icono';
import PreguntaOlvidada from './PreguntaOlvidada';
import RiesgoFaltar from './RiesgoFaltar';
import TiraSemana from './TiraSemana';

interface Props {
  documento: DocumentoApp;
  resumen: ResumenMembresia;
  hoy: string;
  onCambiarEstado(fecha: string, estado: EstadoClase): void;
  onLogrosVistos(ids: readonly string[]): void;
}

const TITULOS: Record<SituacionHoy, string> = {
  toca: 'Hoy toca entrenar',
  asistida: '¡Hecho!',
  faltada: 'Hoy no fuiste',
  descanso: 'Hoy descansas',
  antesDeEmpezar: 'Hoy descansas',
  terminada: 'Membresía terminada',
};

function etiquetaDia(fecha: string): string {
  return `${nombreDiaSemana(fecha)} ${Number(fecha.slice(8))}`;
}

function ProximaClase({ clase }: { clase: ClaseCalculada | null }) {
  if (!clase) return null;
  return (
    <div className="proxima">
      <span>
        <strong>Próxima clase</strong>
        {etiquetaDia(clase.fecha)}
      </span>
      {clase.costoVigente !== null && <b>{formatearMoneda(clase.costoVigente)}</b>}
    </div>
  );
}

/** Pantalla de inicio: qué toca hoy y qué está en juego. */
export default function PantallaHoy({ documento, resumen, hoy, onCambiarEstado }: Props) {
  const { situacion, claseDeHoy, proximaClase } = estadoDeHoy(resumen, hoy);
  const sinMarcar = clasesSinMarcar(resumen, hoy);
  const semana = resumen.progresoSemanal;
  const textoSemana = `Esta semana: ${semana.asistidas} de ${semana.programadas}`;
  const mostrarRacha = situacion === 'toca' || situacion === 'asistida' || situacion === 'descanso';

  return (
    <section className="pantalla-hoy" aria-labelledby="titulo-hoy">
      <h1 id="titulo-hoy" className="titulo-pantalla">
        {TITULOS[situacion]}
      </h1>
      <p className="hoy-fecha">{`${nombreDiaSemana(hoy)} ${formatearFechaLarga(hoy)}`}</p>

      {mostrarRacha && (
        <div className="racha">
          <div className="racha-numero">
            <Icono nombre="llama" />
            {resumen.rachaActual}
          </div>
          <p>
            <strong>clases seguidas</strong>
            {situacion !== 'toca' && <span>{textoSemana}</span>}
            <span>{`Tu mejor racha: ${resumen.mejorRacha}`}</span>
          </p>
        </div>
      )}

      {situacion === 'toca' && claseDeHoy && (
        <>
          <TiraSemana dias={tiraSemana(resumen, hoy)} />
          <button
            type="button"
            className="boton-hoy"
            onClick={() => onCambiarEstado(claseDeHoy.fecha, 'asistida')}
          >
            <Icono nombre="check" />
            Fui hoy
          </button>
          <button
            type="button"
            className="boton-hoy-secundario"
            onClick={() => onCambiarEstado(claseDeHoy.fecha, 'faltada')}
          >
            No fui hoy
          </button>
          <RiesgoFaltar riesgo={riesgoDeFaltar(resumen, documento.membresia, hoy)} />
        </>
      )}

      {situacion === 'asistida' && <ProximaClase clase={proximaClase} />}

      {situacion === 'faltada' && claseDeHoy && (
        <>
          {claseDeHoy.costoVigente !== null && (
            <p className="hoy-perdida">
              Faltar te costó <b>{formatearMoneda(claseDeHoy.costoVigente)}</b>
            </p>
          )}
          <ProximaClase clase={proximaClase} />
          <button
            type="button"
            className="boton-hoy-secundario"
            onClick={() => onCambiarEstado(claseDeHoy.fecha, 'asistida')}
          >
            Sí, fui
          </button>
        </>
      )}

      {situacion === 'descanso' && <ProximaClase clase={proximaClase} />}

      {situacion === 'antesDeEmpezar' && (
        <p className="hoy-texto">{`Tu membresía empieza el ${formatearFechaLarga(resumen.fechaInicio)}`}</p>
      )}

      {situacion === 'terminada' && (
        <p className="hoy-texto">{`Asististe a ${resumen.asistidas} de ${resumen.totalClases} clases`}</p>
      )}

      <PreguntaOlvidada clases={sinMarcar} onCambiarEstado={onCambiarEstado} />
    </section>
  );
}
