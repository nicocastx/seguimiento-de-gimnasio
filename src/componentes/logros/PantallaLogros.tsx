import type { DocumentoApp } from '../../datos/documento';
import {
  IDS_LOGROS,
  evaluarLogros,
  formatearFechaCorta,
  formatearMoneda,
  proximoLogro,
  type IdLogro,
  type LogroEvaluado,
  type ResumenMembresia,
} from '../../logica';
import Icono, { type NombreIcono } from '../Icono';

interface Props {
  documento: DocumentoApp;
  resumen: ResumenMembresia;
  hoy: string;
}

function iconoDe(id: IdLogro): NombreIcono {
  if (id === 'primer-paso') return 'play';
  if (id.startsWith('racha-')) return 'llama';
  if (id === 'semana-perfecta' || id === 'mes-de-hierro') return 'calendarioCheck';
  if (id === 'volviste') return 'volver';
  if (id === 'mitad-inversion') return 'monedas';
  return 'bandera';
}

function valor(id: IdLogro, numero: number): string {
  return id === 'mitad-inversion' ? formatearMoneda(numero) : String(numero);
}

function Insignia({ logro }: { logro: LogroEvaluado }) {
  return (
    <span className={logro.desbloqueado ? 'logro-insignia logro-on' : 'logro-insignia logro-off'}>
      <Icono nombre={iconoDe(logro.id)} />
    </span>
  );
}

/** Solo para logros bloqueados: porcentaje, "x de y" o el candado. */
function Pista({ logro }: { logro: LogroEvaluado }) {
  const { progreso } = logro;
  if (!progreso) {
    return (
      <span className="logro-mini" role="img" aria-label="Bloqueado">
        <Icono nombre="candado" />
      </span>
    );
  }
  if (logro.id === 'mitad-inversion') {
    const pct = progreso.meta > 0 ? Math.floor((progreso.actual / progreso.meta) * 100) : 0;
    return <span className="logro-mini">{`${pct}%`}</span>;
  }
  return <span className="logro-mini">{`${progreso.actual} de ${progreso.meta}`}</span>;
}

/** Pestaña Logros: el siguiente, los desbloqueados y los que faltan. */
export default function PantallaLogros({ documento, resumen, hoy }: Props) {
  const logros = evaluarLogros(resumen, documento.membresia, hoy);
  const siguiente = proximoLogro(logros);
  const desbloqueados = logros
    .filter((logro) => logro.desbloqueado)
    .sort((a, b) => {
      const fa = a.fecha ?? '';
      const fb = b.fecha ?? '';
      if (fa !== fb) return fa < fb ? 1 : -1;
      return IDS_LOGROS.indexOf(b.id) - IDS_LOGROS.indexOf(a.id);
    });
  const bloqueados = logros.filter((logro) => !logro.desbloqueado);

  return (
    <section aria-labelledby="titulo-logros" className="logros">
      <h1 id="titulo-logros" className="titulo-pantalla">
        Logros <span className="logros-cont">{`${desbloqueados.length} de ${logros.length}`}</span>
      </h1>

      {siguiente && siguiente.progreso && (
        <div className="logro-siguiente">
          <div className="logro-fila">
            <Insignia logro={siguiente} />
            <p>
              <strong>{siguiente.titulo}</strong>
              Siguiente logro
            </p>
          </div>
          <div
            className="logro-barra"
            role="progressbar"
            aria-label={siguiente.titulo}
            aria-valuemin={0}
            aria-valuenow={siguiente.progreso.actual}
            aria-valuemax={siguiente.progreso.meta}
            aria-valuetext={`${valor(siguiente.id, siguiente.progreso.actual)} de ${valor(siguiente.id, siguiente.progreso.meta)}`}
          >
            <i style={{ width: `${(siguiente.progreso.actual / siguiente.progreso.meta) * 100}%` }} />
          </div>
          <div className="logro-barra-texto">
            <span>{`${valor(siguiente.id, siguiente.progreso.actual)} de ${valor(siguiente.id, siguiente.progreso.meta)}`}</span>
            <b>{`faltan ${valor(siguiente.id, siguiente.progreso.meta - siguiente.progreso.actual)}`}</b>
          </div>
        </div>
      )}

      {desbloqueados.length > 0 && (
        <div>
          <h2 className="prog-sub">Desbloqueados</h2>
          <ul className="logro-lista">
            {desbloqueados.map((logro) => (
              <li key={logro.id} className="logro-item">
                <Insignia logro={logro} />
                <p>
                  <strong>{logro.titulo}</strong>
                  {logro.descripcion}
                </p>
                {logro.fecha && <span className="logro-fecha">{formatearFechaCorta(logro.fecha)}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {bloqueados.length > 0 && (
        <div>
          <h2 className="prog-sub">Por desbloquear</h2>
          <ul className="logro-lista">
            {bloqueados.map((logro) => (
              <li key={logro.id} className="logro-item logro-bloqueado">
                <Insignia logro={logro} />
                <p>
                  <strong>{logro.titulo}</strong>
                  {logro.descripcion}
                </p>
                <Pista logro={logro} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
