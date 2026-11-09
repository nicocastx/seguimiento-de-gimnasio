import { useMemo, useState } from 'react';
import {
  DIAS_SEMANA_CORTOS,
  crearCuadriculaMes,
  desplazarIndiceMes,
  estadoCalendario,
  formatearFechaCorta,
  formatearMes,
  indiceMesInicial,
  mesesDeMembresia,
  siguienteEstadoCalendario,
  type ClaseCalculada,
  type ConfiguracionMembresia,
  type EstadoCalendario,
  type EstadoClase,
} from '../logica';

interface Props {
  clases: ClaseCalculada[];
  membresia: ConfiguracionMembresia;
  /** Fecha de hoy inyectable (`YYYY-MM-DD`). */
  hoy: string;
  onCambiarEstado(fecha: string, estado: EstadoClase): void;
}

const ETIQUETAS: Record<EstadoCalendario, string> = {
  asistida: 'Asistida',
  faltada: 'Faltada',
  'pendiente-futura': 'Pendiente',
  'pasada-sin-registrar': 'Sin registrar',
};

const CLASES_ESTADO: Record<EstadoCalendario, string> = {
  asistida: 'calendario-dia-asistida',
  faltada: 'calendario-dia-faltada',
  'pendiente-futura': 'calendario-dia-pendiente',
  'pasada-sin-registrar': 'calendario-dia-sin-registrar',
};

const LEYENDA: { estado: EstadoCalendario; texto: string }[] = [
  { estado: 'asistida', texto: 'Asistida' },
  { estado: 'faltada', texto: 'Faltada' },
  { estado: 'pendiente-futura', texto: 'Pendiente' },
  { estado: 'pasada-sin-registrar', texto: 'Sin registrar' },
];

/**
 * Calendario mensual (HU-06): cuadrícula de lunes a domingo con los estados de
 * cada clase. Pulsar un día de clase de hoy o del pasado recorre
 * asistida → faltada → pendiente, con el mismo guardado que la lista.
 */
export default function CalendarioMensual({ clases, membresia, hoy, onCambiarEstado }: Props) {
  const meses = useMemo(() => mesesDeMembresia(membresia), [membresia]);
  const [indice, setIndice] = useState(() => indiceMesInicial(meses, membresia, hoy));

  const indiceVisible = desplazarIndiceMes(indice, 0, meses.length);
  const mesActual = meses[indiceVisible];

  const clasesPorFecha = useMemo(() => {
    const mapa = new Map<string, ClaseCalculada>();
    for (const clase of clases) {
      mapa.set(clase.fecha, clase);
    }
    return mapa;
  }, [clases]);

  if (!mesActual) {
    return null;
  }

  const titulo = formatearMes(mesActual.anio, mesActual.mes);
  const cuadricula = crearCuadriculaMes(mesActual.anio, mesActual.mes);

  return (
    <section id="calendario" className="seccion-calendario" aria-labelledby="titulo-calendario">
      <h2 id="titulo-calendario">Calendario</h2>
      <p className="intro">
        Toca un día de clase de hoy o del pasado para alternar entre asistida, faltada y pendiente.
        Las clases futuras todavía no se pueden marcar.
      </p>

      <div className="calendario">
        <div className="calendario-cabecera">
          <button
            type="button"
            className="boton boton-mini boton-secundario"
            onClick={() => setIndice(desplazarIndiceMes(indiceVisible, -1, meses.length))}
            disabled={indiceVisible === 0}
            aria-label="Mes anterior"
          >
            Anterior
          </button>
          <p className="calendario-titulo" aria-live="polite">
            {titulo}
          </p>
          <button
            type="button"
            className="boton boton-mini boton-secundario"
            onClick={() => setIndice(desplazarIndiceMes(indiceVisible, 1, meses.length))}
            disabled={indiceVisible === meses.length - 1}
            aria-label="Mes siguiente"
          >
            Siguiente
          </button>
        </div>

        <div className="calendario-encabezados" aria-hidden="true">
          {DIAS_SEMANA_CORTOS.map((dia) => (
            <span key={dia}>{dia}</span>
          ))}
        </div>

        <div className="calendario-cuadricula" aria-label={`Calendario de ${titulo}`}>
          {cuadricula.map((semana, fila) =>
            semana.map((fecha, columna) => {
              if (!fecha) {
                return (
                  <span
                    className="calendario-celda calendario-vacia"
                    key={`vacia-${fila}-${columna}`}
                    aria-hidden="true"
                  />
                );
              }

              const numero = Number(fecha.slice(8));
              const esHoy = fecha === hoy;
              const clase = clasesPorFecha.get(fecha);

              if (!clase) {
                return (
                  <span
                    className={`calendario-celda calendario-sin-clase${
                      esHoy ? ' calendario-hoy' : ''
                    }`}
                    key={fecha}
                  >
                    {numero}
                  </span>
                );
              }

              const estado = estadoCalendario(clase, hoy);
              const puedeMarcar = fecha <= hoy;
              const etiqueta = `Clase del ${formatearFechaCorta(fecha)}: ${ETIQUETAS[estado]}`;

              return (
                <button
                  type="button"
                  className={`calendario-celda calendario-dia ${CLASES_ESTADO[estado]}${
                    esHoy ? ' calendario-hoy' : ''
                  }`}
                  key={fecha}
                  data-fecha={fecha}
                  aria-label={etiqueta}
                  onClick={() => onCambiarEstado(fecha, siguienteEstadoCalendario(clase.estado))}
                  disabled={!puedeMarcar}
                >
                  {numero}
                </button>
              );
            }),
          )}
        </div>

        <div className="calendario-leyenda" aria-label="Leyenda del calendario">
          {LEYENDA.map((item) => (
            <span className="calendario-leyenda-item" key={item.estado}>
              <span
                className={`leyenda-muestra ${CLASES_ESTADO[item.estado]}`}
                aria-hidden="true"
              />
              {item.texto}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
