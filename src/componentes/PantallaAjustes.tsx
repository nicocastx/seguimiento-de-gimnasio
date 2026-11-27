import {
  DIAS_SEMANA_CORTOS,
  formatearFechaCorta,
  formatearMoneda,
  type ResumenMembresia,
} from '../logica';
import type { DocumentoApp } from '../datos/documento';
import type { ResultadoImportacionApp } from '../estado/ProveedorDatos';
import RespaldoMembresia from './RespaldoMembresia';

interface Props {
  documento: DocumentoApp;
  resumen: ResumenMembresia;
  onEditar: () => void;
  onImportar(contenido: string): ResultadoImportacionApp;
  onReiniciar(): boolean;
}

/** Pestaña Ajustes: datos de la membresía, edición, respaldo y reinicio. */
export default function PantallaAjustes({
  documento,
  resumen,
  onEditar,
  onImportar,
  onReiniciar,
}: Props) {
  const { membresia } = documento;
  const diasTexto = membresia.diasSemana
    .map((dia) => DIAS_SEMANA_CORTOS[(dia + 6) % 7])
    .join(' · ');

  return (
    <section id="configuracion" aria-labelledby="titulo-configuracion">
      <h1 id="titulo-configuracion" className="titulo-pantalla">
        Ajustes
      </h1>
      <p className="intro">
        Revisa los datos de tu membresía, descarga un respaldo o empieza de nuevo.
      </p>

      <dl className="datos">
        <div className="dato">
          <dt>Precio pagado</dt>
          <dd>{formatearMoneda(membresia.precio)}</dd>
        </div>
        <div className="dato">
          <dt>Duración</dt>
          <dd>{`${membresia.meses} ${membresia.meses === 1 ? 'mes' : 'meses'}`}</dd>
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
        <button type="button" className="boton" onClick={onEditar}>
          Editar membresía
        </button>
      </div>

      <RespaldoMembresia documento={documento} onImportar={onImportar} onReiniciar={onReiniciar} />
    </section>
  );
}
