import { useCallback, useState } from 'react';
import {
  clasesSinMarcar,
  efectoDeMarcar,
  estadoDeHoy,
  formatearFechaLarga,
  formatearMoneda,
  nombreDiaSemana,
  riesgoDeFaltar,
  tiraSemana,
  type ClaseCalculada,
  type EfectoMarcado,
  type EstadoClase,
  type ResumenMembresia,
  type SituacionHoy,
} from '../../logica';
import type { DocumentoApp } from '../../datos/documento';
import Icono from '../Icono';
import Celebracion, { type VarianteCelebracion } from './Celebracion';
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
export default function PantallaHoy({
  documento,
  resumen,
  hoy,
  onCambiarEstado,
  onLogrosVistos,
}: Props) {
  const [celebracion, setCelebracion] = useState<{
    efecto: EfectoMarcado;
    fecha: string;
    variante: VarianteCelebracion;
    /** Estado de la clase antes de marcarla, para poder deshacer. */
    anterior: EstadoClase;
  } | null>(null);
  const cerrarCelebracion = useCallback(() => setCelebracion(null), []);

  const marcarAsistida = (fecha: string, variante: VarianteCelebracion) => {
    const efecto = efectoDeMarcar(
      documento.membresia,
      documento.estadosClases,
      fecha,
      hoy,
      documento.logrosVistos,
    );
    const anterior = resumen.clases.find((clase) => clase.fecha === fecha)?.estado ?? 'pendiente';
    onCambiarEstado(fecha, 'asistida');
    if (efecto.logrosNuevos.length > 0) {
      onLogrosVistos(efecto.logrosNuevos.map((logro) => logro.id));
    }
    setCelebracion({ efecto, fecha, variante, anterior });
  };

  const cambiarEstado = (fecha: string, estado: EstadoClase) => {
    if (estado === 'asistida') marcarAsistida(fecha, 'corta');
    else onCambiarEstado(fecha, estado);
  };

  const deshacer = () => {
    if (!celebracion) return;
    onCambiarEstado(celebracion.fecha, celebracion.anterior);
    setCelebracion(null);
  };

  const bloqueCelebracion = celebracion && (
    <Celebracion
      efecto={celebracion.efecto}
      fecha={celebracion.fecha}
      variante={celebracion.variante}
      onDeshacer={deshacer}
      onCerrar={cerrarCelebracion}
    />
  );

  if (celebracion?.variante === 'completa') return bloqueCelebracion;

  const { situacion, claseDeHoy, proximaClase } = estadoDeHoy(resumen, hoy);
  const sinMarcar = clasesSinMarcar(resumen, hoy);
  const semana = resumen.progresoSemanal;
  const textoSemana = `Esta semana: ${semana.asistidas} de ${semana.programadas}`;
  const mostrarRacha = situacion === 'toca' || situacion === 'asistida' || situacion === 'descanso';

  return (
    <section className="pantalla-hoy" aria-labelledby="titulo-hoy">
      {bloqueCelebracion}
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
            onClick={() => marcarAsistida(claseDeHoy.fecha, 'completa')}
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
            onClick={() => marcarAsistida(claseDeHoy.fecha, 'completa')}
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

      <PreguntaOlvidada clases={sinMarcar} onCambiarEstado={cambiarEstado} />
    </section>
  );
}
