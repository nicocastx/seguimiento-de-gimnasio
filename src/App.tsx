import FormularioMembresia from './componentes/FormularioMembresia';
import AppPrincipal from './componentes/AppPrincipal';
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
    marcarLogrosVistos,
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
    <AppPrincipal
      documento={documento}
      aviso={aviso}
      onEditar={iniciarEdicion}
      onCambiarEstado={actualizarEstadoClase}
      onImportar={importarDocumento}
      onReiniciar={reiniciarMembresia}
      onLogrosVistos={(ids) => {
        marcarLogrosVistos(ids);
      }}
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
