import type { SeccionApp } from '../estado/useSeccion';
import Icono, { type NombreIcono } from './Icono';

interface Props {
  activa: SeccionApp;
  onNavegar(seccion: SeccionApp): void;
}

const SECCIONES: { id: SeccionApp; etiqueta: string; icono: NombreIcono }[] = [
  { id: 'hoy', etiqueta: 'Hoy', icono: 'sol' },
  { id: 'progreso', etiqueta: 'Progreso', icono: 'grafico' },
  { id: 'logros', etiqueta: 'Logros', icono: 'medalla' },
  { id: 'calendario', etiqueta: 'Calendario', icono: 'calendario' },
  { id: 'ajustes', etiqueta: 'Ajustes', icono: 'ajustes' },
];

/** Barra de pestañas fija en la parte inferior. */
export default function Navegacion({ activa, onNavegar }: Props) {
  return (
    <nav className="navegacion" aria-label="Secciones de la aplicación">
      {SECCIONES.map((seccion) => (
        <button
          type="button"
          key={seccion.id}
          className={`navegacion-boton${activa === seccion.id ? ' navegacion-activa' : ''}`}
          aria-current={activa === seccion.id ? 'page' : undefined}
          onClick={() => onNavegar(seccion.id)}
        >
          <Icono nombre={seccion.icono} />
          <span>{seccion.etiqueta}</span>
        </button>
      ))}
    </nav>
  );
}
