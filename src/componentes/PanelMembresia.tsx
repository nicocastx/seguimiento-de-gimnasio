import { useState } from 'react';
import {
  DIAS_SEMANA_CORTOS,
  analizarMembresia,
  calcularAumentoCosto,
  formatearFechaCorta,
  formatearFechaLarga,
  formatearMoneda,
  hoyISO,
  mensajeMotivacional,
  porcentajeAsistencia,
  type EstadoClase,
} from '../logica';
import type { DocumentoApp } from '../datos/documento';
import type { ResultadoImportacionApp } from '../estado/ProveedorDatos';
import CalendarioMensual from './CalendarioMensual';
import Constancia from './Constancia';
import ListaClases from './ListaClases';
import Navegacion, { type SeccionApp } from './Navegacion';
import RespaldoMembresia from './RespaldoMembresia';

interface Props {
  documento: DocumentoApp;
  aviso?: string | null;
  onEditar: () => void;
  onCambiarEstado(fecha: string, estado: EstadoClase): void;
  onImportar(contenido: string): ResultadoImportacionApp;
  onReiniciar(): boolean;
}

/**
 * Panel principal motivador (HU-04): costo de la próxima clase con su aumento,
 * dinero perdido y aprovechado, conteos, progreso y mensaje según el estado.
 * Incluye la lista de clases (HU-03), el calendario (HU-06) y la configuración
 * con respaldo y reinicio (HU-07), con navegación entre secciones.
 */
export default function PanelMembresia({
  documento,
  aviso = null,
  onEditar,
  onCambiarEstado,
  onImportar,
  onReiniciar,
}: Props) {
  const hoy = hoyISO();
  const resumen = analizarMembresia(documento.membresia, documento.estadosClases, { hoy });
  const aumento = calcularAumentoCosto(resumen);
  const porcentaje = porcentajeAsistencia(resumen);
  const mensaje = mensajeMotivacional(resumen);
  const [seccionActiva, setSeccionActiva] = useState<SeccionApp>('panel');

  const diasTexto = documento.membresia.diasSemana
    .map((dia) => DIAS_SEMANA_CORTOS[(dia + 6) % 7])
    .join(' · ');

  function navegar(seccion: SeccionApp) {
    setSeccionActiva(seccion);
    document.getElementById(seccion)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  return (
    <main className="app">
      <section className="tarjeta">
        <p className="etiqueta">Seguimiento de gimnasio</p>
        <h1>Tu membresía</h1>
        <p className="intro">
          Del {formatearFechaLarga(resumen.fechaInicio)} al {formatearFechaLarga(resumen.fechaFin)}
        </p>

        {aviso && (
          <p className="aviso" role="alert">
            {aviso}
          </p>
        )}

        <Navegacion activa={seccionActiva} onNavegar={navegar} />

        <div id="panel" className="seccion-panel">
          <p className={`mensaje-motivador mensaje-${mensaje.tono}`} role="status">
            {mensaje.texto}
          </p>

          <div className="destacado">
            <p className="destacado-etiqueta">Costo de la próxima clase</p>
            <p className="destacado-valor">{formatearMoneda(resumen.costoProximaClase)}</p>
            <p className="destacado-aumento">
              <span>Respecto al inicio: </span>
              <strong className={aumento.diferencia > 0 ? 'aumento-sube' : 'aumento-igual'}>
                {aumento.texto}
              </strong>
            </p>
          </div>

          <div className="dinero">
            <div className="dinero-item dinero-perdido">
              <span className="dinero-etiqueta">Dinero perdido</span>
              <strong className="dinero-valor">{formatearMoneda(resumen.dineroPerdido)}</strong>
            </div>
            <div className="dinero-item dinero-aprovechado">
              <span className="dinero-etiqueta">Dinero aprovechado</span>
              <strong className="dinero-valor">{formatearMoneda(resumen.dineroAprovechado)}</strong>
            </div>
          </div>

          <div className="progreso">
            <div className="progreso-cabecera">
              <span>Progreso de asistencia</span>
              <strong>{`${resumen.asistidas} de ${resumen.totalClases} clases`}</strong>
            </div>
            <div
              className="barra"
              role="progressbar"
              aria-label="Progreso de asistencia"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(porcentaje)}
            >
              <div className="barra-relleno" style={{ width: `${Math.min(100, porcentaje)}%` }} />
            </div>
            <p className="progreso-porcentaje">{`${Math.round(porcentaje)}% de la membresía`}</p>
          </div>

          <Constancia resumen={resumen} />

          <dl className="datos">
            <div className="dato">
              <dt>Precio pagado</dt>
              <dd>{formatearMoneda(documento.membresia.precio)}</dd>
            </div>
            <div className="dato">
              <dt>Total de clases</dt>
              <dd>{resumen.totalClases}</dd>
            </div>
            <div className="dato">
              <dt>Clases asistidas</dt>
              <dd>{resumen.asistidas}</dd>
            </div>
            <div className="dato">
              <dt>Clases faltadas</dt>
              <dd>{resumen.faltadas}</dd>
            </div>
            <div className="dato">
              <dt>Clases restantes</dt>
              <dd>{resumen.pendientes}</dd>
            </div>
          </dl>
        </div>

        <section id="clases" className="seccion-clases" aria-labelledby="titulo-clases">
          <h2 id="titulo-clases">Clases</h2>
          <p className="intro">
            Marca tu asistencia de hoy o de días pasados. Las clases futuras todavía no se pueden
            registrar.
          </p>
          <ListaClases clases={resumen.clases} onCambiarEstado={onCambiarEstado} />
        </section>

        <CalendarioMensual
          key={`${documento.membresia.fechaInicio}-${documento.membresia.meses}-${documento.membresia.diasSemana.join(',')}`}
          clases={resumen.clases}
          membresia={documento.membresia}
          hoy={hoy}
          onCambiarEstado={onCambiarEstado}
        />

        <section
          id="configuracion"
          className="seccion-configuracion"
          aria-labelledby="titulo-configuracion"
        >
          <h2 id="titulo-configuracion">Configuración</h2>
          <p className="intro">
            Revisa los datos de tu membresía, descarga un respaldo o empieza de nuevo.
          </p>

          <dl className="datos configuracion-datos">
            <div className="dato">
              <dt>Duración</dt>
              <dd>{`${documento.membresia.meses} ${
                documento.membresia.meses === 1 ? 'mes' : 'meses'
              }`}</dd>
            </div>
            <div className="dato">
              <dt>Días de la semana</dt>
              <dd>{diasTexto}</dd>
            </div>
            <div className="dato">
              <dt>Fecha de inicio</dt>
              <dd>{formatearFechaCorta(resumen.fechaInicio)}</dd>
            </div>
            <div className="dato">
              <dt>Fecha de fin</dt>
              <dd>{formatearFechaCorta(resumen.fechaFin)}</dd>
            </div>
          </dl>

          <div className="acciones">
            <button type="button" className="boton boton-secundario" onClick={onEditar}>
              Editar membresía
            </button>
          </div>

          <RespaldoMembresia
            documento={documento}
            onImportar={onImportar}
            onReiniciar={onReiniciar}
          />
        </section>
      </section>
    </main>
  );
}
