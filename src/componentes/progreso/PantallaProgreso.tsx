import type { DocumentoApp } from '../../datos/documento';
import {
  formatearFechaCorta,
  formatearMoneda,
  historialCosto,
  proyeccion,
  semanasDeMembresia,
  type ClaseCalculada,
  type ResumenMembresia,
} from '../../logica';

interface Props {
  documento: DocumentoApp;
  resumen: ResumenMembresia;
  hoy: string;
}

function claseCelda(clase: ClaseCalculada, esActual: boolean): string {
  if (clase.estado === 'asistida') return 'prog-celda prog-celda-a';
  if (clase.estado === 'faltada') return 'prog-celda prog-celda-f';
  if (esActual) return 'prog-celda prog-celda-hoy';
  return clase.esFutura ? 'prog-celda prog-celda-p' : 'prog-celda';
}

/** Pestaña Progreso: plata aprovechada, semanas, precio por clase y récords. */
export default function PantallaProgreso({ documento, resumen, hoy }: Props) {
  const precio = documento.membresia.precio;
  const registradas = resumen.asistidas + resumen.faltadas;
  const proy = proyeccion(resumen);
  const semanas = semanasDeMembresia(resumen, hoy);
  const costo = historialCosto(resumen);
  const total = semanas.length;
  const indiceActual = semanas.findIndex((semana) => semana.esActual);
  const antesDelInicio = hoy < resumen.fechaInicio;
  const numeroActual = indiceActual >= 0 ? indiceActual + 1 : total;
  const perfectas = semanas.filter((semana) => semana.perfecta).length;

  const aprovechado = resumen.dineroAprovechado;
  const perdido = resumen.dineroPerdido;
  const porJugar = Math.max(0, precio - aprovechado - perdido);
  const pct = (valor: number) => (precio > 0 ? (valor / precio) * 100 : 0);

  const encabezado = antesDelInicio
    ? `Empieza el ${formatearFechaCorta(resumen.fechaInicio)}`
    : `Semana ${numeroActual} de ${total}`;

  return (
    <section aria-labelledby="titulo-progreso" className="progreso">
      <h1 id="titulo-progreso" className="titulo-pantalla">
        Tu progreso
      </h1>
      <p className="prog-fecha">{`${encabezado} · ${registradas} de ${resumen.totalClases} clases jugadas`}</p>

      <div className="prog-plata">
        <div className="prog-plata-fila">
          <span className="prog-num prog-ganado">{formatearMoneda(aprovechado)}</span>
          <span>{`aprovechados de ${formatearMoneda(precio)}`}</span>
        </div>
        <div
          className="prog-barra"
          role="img"
          aria-label={`Aprovechado ${formatearMoneda(aprovechado)}, perdido ${formatearMoneda(perdido)}, por jugar ${formatearMoneda(porJugar)}`}
        >
          <i className="prog-barra-g" style={{ width: `${pct(aprovechado)}%` }} />
          <i className="prog-barra-l" style={{ width: `${pct(perdido)}%` }} />
        </div>
        <div className="prog-ley">
          <span>
            <i className="prog-ley-g" />
            Aprovechado
          </span>
          <span>
            <i className="prog-ley-l" />
            {`Perdido ${formatearMoneda(perdido)}`}
          </span>
          <span>
            <i className="prog-ley-p" />
            Por jugar
          </span>
        </div>
      </div>

      {proy.sinFaltarMas !== null && (
        <p className="prog-proy">
          {proy.ritmo !== null && proy.estimado !== null && (
            <>
              A este ritmo (<b>{`${Math.round(proy.ritmo * 100)}%`}</b>) terminas aprovechando{' '}
              <b>{`~${formatearMoneda(proy.estimado)}`}</b>.{' '}
            </>
          )}
          Si no faltas más, llegas a <b>{formatearMoneda(proy.sinFaltarMas)}</b>.
        </p>
      )}

      <h2 className="prog-sub">Clases por semana</h2>
      <div className="prog-semanas">
        {semanas.map((semana) => {
          const hechas = semana.clases.filter((clase) => clase.estado === 'asistida').length;
          return (
            <div
              key={semana.numero}
              role="group"
              aria-label={`Semana ${semana.numero}: ${hechas} de ${semana.clases.length}`}
              className={semana.esActual ? 'prog-col prog-col-hoy' : 'prog-col'}
            >
              {semana.clases.map((clase) => (
                <i key={clase.fecha} className={claseCelda(clase, semana.esActual)} />
              ))}
            </div>
          );
        })}
      </div>
      <div className="prog-ejes" aria-hidden="true">
        <span style={{ gridColumn: 1 }}>Sem 1</span>
        {indiceActual > 0 && indiceActual < total - 1 && (
          <span className="prog-eje-hoy" style={{ gridColumn: indiceActual + 1 }}>
            Hoy
          </span>
        )}
        <span style={{ gridColumn: `${total - 1} / ${total + 1}`, textAlign: 'right' }}>{`Sem ${total}`}</span>
      </div>

      <h2 className="prog-sub">Precio por clase</h2>
      {costo.subidas > 0 && costo.ultimaFalta ? (
        <div className="prog-precio">
          <span>
            <strong>{costo.subidas === 1 ? 'Subió 1 vez' : `Subió ${costo.subidas} veces`}</strong>
            {`Por la falta del ${formatearFechaCorta(costo.ultimaFalta)}`}
          </span>
          {costo.inicial !== null && (
            <span className="prog-num prog-precio-num">
              {costo.actual !== null
                ? `${formatearMoneda(costo.inicial)} → ${formatearMoneda(costo.actual)}`
                : formatearMoneda(costo.inicial)}
            </span>
          )}
        </div>
      ) : (
        <p className="prog-proy">Sin cambios, sigue así</p>
      )}

      <div className="prog-records">
        <div>
          <span className="prog-num prog-ember">{resumen.mejorRacha}</span>
          <small>Mejor racha</small>
        </div>
        <div>
          <span className="prog-num">{perfectas}</span>
          <small>Semanas perfectas</small>
        </div>
        <div>
          <span className="prog-num">{proy.ritmo === null ? '–' : `${Math.round(proy.ritmo * 100)}%`}</span>
          <small>Asistencia</small>
        </div>
      </div>
    </section>
  );
}
