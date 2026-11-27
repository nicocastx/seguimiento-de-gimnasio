import { analizarMembresia, efectoDeMarcar, type EstadoClase } from '../logica';
import type { DocumentoApp } from '../datos/documento';
import type { ResultadoImportacionApp } from '../estado/ProveedorDatos';
import { useHoy } from '../estado/useHoy';
import { useSeccion } from '../estado/useSeccion';
import PantallaHoy from './hoy/PantallaHoy';
import PantallaLogros from './logros/PantallaLogros';
import PantallaProgreso from './progreso/PantallaProgreso';
import Navegacion from './Navegacion';
import PantallaAjustes from './PantallaAjustes';
import PantallaCalendario from './PantallaCalendario';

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
 * Cada pestaña tiene su propia pantalla.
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

  // Desde Calendario o la lista no hay celebración: los logros que se desbloquean
  // al marcar una clase como asistida se dan por vistos y quedan en la pestaña Logros.
  const cambiarEstadoSilencioso = (fecha: string, estado: EstadoClase) => {
    const nuevos =
      estado === 'asistida'
        ? efectoDeMarcar(
            documento.membresia,
            documento.estadosClases,
            fecha,
            hoy,
            documento.logrosVistos,
          ).logrosNuevos
        : [];
    onCambiarEstado(fecha, estado);
    if (nuevos.length > 0) onLogrosVistos(nuevos.map((logro) => logro.id));
  };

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
          <PantallaProgreso documento={documento} resumen={resumen} hoy={hoy} />
        )}

        {seccion === 'logros' && (
          <PantallaLogros documento={documento} resumen={resumen} hoy={hoy} />
        )}

        {seccion === 'calendario' && (
          <PantallaCalendario
            documento={documento}
            clases={resumen.clases}
            hoy={hoy}
            onCambiarEstado={cambiarEstadoSilencioso}
          />
        )}

        {seccion === 'ajustes' && (
          <PantallaAjustes
            documento={documento}
            resumen={resumen}
            onEditar={onEditar}
            onImportar={onImportar}
            onReiniciar={onReiniciar}
          />
        )}
      </main>
      <Navegacion activa={seccion} onNavegar={navegar} />
    </div>
  );
}
