import { useRef, useState, type ChangeEvent } from 'react';
import type { DocumentoApp } from '../datos/documento';
import { exportarDocumento } from '../datos/transferencia';
import type { ResultadoImportacionApp } from '../estado/ProveedorDatos';

interface Props {
  documento: DocumentoApp;
  onImportar(contenido: string): ResultadoImportacionApp;
  onReiniciar(): boolean;
}

interface Mensaje {
  tono: 'exito' | 'error';
  texto: string;
}

/**
 * Respaldo de datos (HU-07): exportar a un archivo JSON, importar un archivo
 * validado y reiniciar la membresía con confirmación previa.
 */
export default function RespaldoMembresia({ documento, onImportar, onReiniciar }: Props) {
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const entradaArchivo = useRef<HTMLInputElement>(null);

  function exportar() {
    exportarDocumento(documento);
    setMensaje({ tono: 'exito', texto: 'Respaldo descargado.' });
  }

  async function importar(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0];
    evento.target.value = '';
    if (!archivo) {
      return;
    }

    let contenido: string;
    try {
      contenido = await archivo.text();
    } catch {
      setMensaje({ tono: 'error', texto: 'Archivo inválido' });
      return;
    }

    const resultado = onImportar(contenido);

    if (resultado === 'invalido') {
      setMensaje({ tono: 'error', texto: 'Archivo inválido' });
      return;
    }
    if (resultado === 'error') {
      setMensaje({ tono: 'error', texto: 'No se pudieron guardar los datos' });
      return;
    }

    setMensaje({ tono: 'exito', texto: 'Datos importados correctamente' });
  }

  function reiniciar() {
    const confirmado = window.confirm('Se borrarán todos los datos. ¿Continuar?');
    if (!confirmado) {
      return;
    }

    if (!onReiniciar()) {
      setMensaje({ tono: 'error', texto: 'No se pudieron borrar los datos' });
    }
  }

  return (
    <div className="respaldo">
      <h3>Respaldo</h3>
      <p className="respaldo-texto">
        Descarga tus datos como archivo JSON para guardarlos, o restaura un respaldo anterior.
      </p>

      <div className="acciones respaldo-acciones">
        <button type="button" className="boton boton-secundario" onClick={exportar}>
          Exportar
        </button>
        <button
          type="button"
          className="boton boton-secundario"
          onClick={() => entradaArchivo.current?.click()}
        >
          Importar
        </button>
        <input
          ref={entradaArchivo}
          type="file"
          accept=".json,application/json"
          className="entrada-archivo"
          aria-label="Importar archivo"
          onChange={importar}
        />
      </div>

      {mensaje && (
        <p
          className={mensaje.tono === 'error' ? 'aviso' : 'aviso-exito'}
          role={mensaje.tono === 'error' ? 'alert' : 'status'}
        >
          {mensaje.texto}
        </p>
      )}

      <h3>Reiniciar</h3>
      <p className="respaldo-texto">
        Borra la membresía y todos los registros guardados en este navegador.
      </p>
      <div className="acciones respaldo-acciones">
        <button type="button" className="boton boton-peligro" onClick={reiniciar}>
          Reiniciar membresía
        </button>
      </div>
    </div>
  );
}
