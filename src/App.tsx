import FormularioMembresia from './componentes/FormularioMembresia';
import PanelMembresia from './componentes/PanelMembresia';
import { ProveedorDatos, useDatos } from './estado/ProveedorDatos';

function Contenido() {
  const {
    documento,
    aviso,
    editando,
    iniciarEdicion,
    cancelarEdicion,
    guardarConfiguracion,
    actualizarEstadoClase,
    importarDocumento,
    reiniciarMembresia,
  } = useDatos();

  if (!documento || editando) {
    return (
      <FormularioMembresia
        inicial={documento?.membresia}
        modoEdicion={Boolean(documento)}
        aviso={aviso}
        onGuardar={guardarConfiguracion}
        onCancelar={documento ? cancelarEdicion : undefined}
      />
    );
  }

  return (
    <PanelMembresia
      documento={documento}
      aviso={aviso}
      onEditar={iniciarEdicion}
      onCambiarEstado={actualizarEstadoClase}
      onImportar={importarDocumento}
      onReiniciar={reiniciarMembresia}
    />
  );
}

export default function App() {
  return (
    <ProveedorDatos>
      <Contenido />
    </ProveedorDatos>
  );
}
