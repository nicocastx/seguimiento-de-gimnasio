export type SeccionApp = 'panel' | 'clases' | 'calendario' | 'configuracion';

interface Props {
  activa: SeccionApp;
  onNavegar(seccion: SeccionApp): void;
}

const SECCIONES: { id: SeccionApp; etiqueta: string }[] = [
  { id: 'panel', etiqueta: 'Panel' },
  { id: 'clases', etiqueta: 'Clases' },
  { id: 'calendario', etiqueta: 'Calendario' },
  { id: 'configuracion', etiqueta: 'Configuración' },
];

/**
 * Navegación entre las secciones de la app (HU-07). Las secciones conviven en
 * la misma página; al elegir una se desplaza la vista hasta ella.
 */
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
          {seccion.etiqueta}
        </button>
      ))}
    </nav>
  );
}
