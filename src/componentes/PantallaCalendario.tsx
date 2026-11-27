import type { DocumentoApp } from '../datos/documento';
import type { ClaseCalculada, EstadoClase } from '../logica';
import CalendarioMensual from './CalendarioMensual';
import ListaClases from './ListaClases';

interface Props {
  documento: DocumentoApp;
  clases: ClaseCalculada[];
  hoy: string;
  onCambiarEstado(fecha: string, estado: EstadoClase): void;
}

/** Pestaña Calendario: calendario mensual y lista completa de clases. */
export default function PantallaCalendario({ documento, clases, hoy, onCambiarEstado }: Props) {
  const { membresia } = documento;

  return (
    <section aria-labelledby="titulo-calendario">
      <h1 id="titulo-calendario" className="titulo-pantalla">
        Calendario
      </h1>
      <p className="intro">
        Toca un día de clase de hoy o del pasado para alternar entre asistida, faltada y pendiente.
        Las clases futuras todavía no se pueden marcar.
      </p>
      <CalendarioMensual
        key={`${membresia.fechaInicio}-${membresia.meses}-${membresia.diasSemana.join(',')}`}
        clases={clases}
        membresia={membresia}
        hoy={hoy}
        onCambiarEstado={onCambiarEstado}
      />
      <h2 id="titulo-clases" className="subtitulo">
        Todas las clases
      </h2>
      <ListaClases clases={clases} onCambiarEstado={onCambiarEstado} />
    </section>
  );
}
