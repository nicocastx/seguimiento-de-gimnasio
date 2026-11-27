import {
  DIAS_SEMANA_CORTOS,
  analizarMembresia,
  formatearFechaCorta,
  formatearMoneda,
  type EstadoClase,
} from '../logica';
import type { DocumentoApp } from '../datos/documento';
import type { ResultadoImportacionApp } from '../estado/ProveedorDatos';
import { useHoy } from '../estado/useHoy';
import { useSeccion } from '../estado/useSeccion';
import CalendarioMensual from './CalendarioMensual';
import ListaClases from './ListaClases';
import PantallaHoy from './hoy/PantallaHoy';
import Navegacion from './Navegacion';
import RespaldoMembresia from './RespaldoMembresia';

interface Props {
  documento: DocumentoApp;
  aviso?: string | null;
  onEditar: () => void;
  onCambiarEstado(fecha: string, estado: EstadoClase): void;
  onImportar(contenido: string): ResultadoImportacionApp;
  onReiniciar(): boolean;
  onLogrosVistos(ids: readonly string[]): void;
}

/**
 * Shell de la app: muestra solo la pestaña activa y la barra inferior.
 * Hoy, Progreso y Logros son marcadores hasta que lleguen sus pantallas.
 */
export default function AppPrincipal({
  documento,
  aviso = null,
  onEditar,
  onCambiarEstado,
  onImportar,
  onReiniciar,
  onLogrosVistos,
}: Props) {
  const hoy = useHoy();
  const [seccion, navegar] = useSeccion();
  const resumen = analizarMembresia(documento.membresia, documento.estadosClases, { hoy });

  const diasTexto = documento.membresia.diasSemana
    .map((dia) => DIAS_SEMANA_CORTOS[(dia + 6) % 7])
    .join(' · ');

  return (
    <div className="shell">
      <main className="pantalla">
        {aviso && (
          <p className="aviso" role="alert">
            {aviso}
          </p>
        )}

        {seccion === 'hoy' && (
          <PantallaHoy
            documento={documento}
            resumen={resumen}
            hoy={hoy}
            onCambiarEstado={onCambiarEstado}
            onLogrosVistos={onLogrosVistos}
          />
        )}

        {seccion === 'progreso' && (
          <section aria-labelledby="titulo-progreso">
            <h1 id="titulo-progreso" className="titulo-pantalla">
              Tu progreso
            </h1>
          </section>
        )}

        {seccion === 'logros' && (
          <section aria-labelledby="titulo-logros">
            <h1 id="titulo-logros" className="titulo-pantalla">
              Logros
            </h1>
          </section>
        )}

        {seccion === 'calendario' && (
          <section aria-labelledby="titulo-calendario" className="tarjeta">
            <h1 id="titulo-calendario" className="titulo-pantalla">
              Calendario
            </h1>
            <h2 id="titulo-clases">Clases</h2>
            <p className="intro">
              Marca tu asistencia de hoy o de días pasados. Las clases futuras todavía no se pueden
              registrar.
            </p>
            <ListaClases clases={resumen.clases} onCambiarEstado={onCambiarEstado} />
            <CalendarioMensual
              key={`${documento.membresia.fechaInicio}-${documento.membresia.meses}-${documento.membresia.diasSemana.join(',')}`}
              clases={resumen.clases}
              membresia={documento.membresia}
              hoy={hoy}
              onCambiarEstado={onCambiarEstado}
            />
          </section>
        )}

        {seccion === 'ajustes' && (
          <section
            id="configuracion"
            className="tarjeta seccion-configuracion"
            aria-labelledby="titulo-configuracion"
          >
            <h1 id="titulo-configuracion" className="titulo-pantalla">
              Ajustes
            </h1>
            <p className="intro">
              Revisa los datos de tu membresía, descarga un respaldo o empieza de nuevo.
            </p>

            <dl className="datos configuracion-datos">
              <div className="dato">
                <dt>Precio pagado</dt>
                <dd>{formatearMoneda(documento.membresia.precio)}</dd>
              </div>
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
        )}
      </main>
      <Navegacion activa={seccion} onNavegar={navegar} />
    </div>
  );
}
