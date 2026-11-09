import { useState, type FormEvent } from 'react';
import {
  formatearMoneda,
  hoyISO,
  previsualizarMembresia,
  tieneErrores,
  validarMembresia,
  type ConfiguracionMembresia,
  type DiaSemana,
  type ErroresMembresia,
} from '../logica';

interface Props {
  inicial?: ConfiguracionMembresia;
  modoEdicion?: boolean;
  aviso?: string | null;
  onGuardar(configuracion: ConfiguracionMembresia): boolean;
  onCancelar?: () => void;
}

const DIAS = [
  { valor: 1 as DiaSemana, etiqueta: 'Lun', nombre: 'Lunes' },
  { valor: 2 as DiaSemana, etiqueta: 'Mar', nombre: 'Martes' },
  { valor: 3 as DiaSemana, etiqueta: 'Mié', nombre: 'Miércoles' },
  { valor: 4 as DiaSemana, etiqueta: 'Jue', nombre: 'Jueves' },
  { valor: 5 as DiaSemana, etiqueta: 'Vie', nombre: 'Viernes' },
  { valor: 6 as DiaSemana, etiqueta: 'Sáb', nombre: 'Sábado' },
  { valor: 0 as DiaSemana, etiqueta: 'Dom', nombre: 'Domingo' },
];

const ORDEN_DIAS = DIAS.map((dia) => dia.valor);

function ordenarDias(dias: DiaSemana[]): DiaSemana[] {
  return ORDEN_DIAS.filter((dia) => dias.includes(dia));
}

function aNumero(texto: string): number {
  const limpio = texto.trim();
  return limpio === '' ? 0 : Number(limpio);
}

export default function FormularioMembresia({
  inicial,
  modoEdicion = false,
  aviso = null,
  onGuardar,
  onCancelar,
}: Props) {
  const [precio, setPrecio] = useState(inicial ? String(inicial.precio) : '');
  const [fechaInicio, setFechaInicio] = useState(inicial?.fechaInicio ?? hoyISO());
  const [meses, setMeses] = useState(inicial ? String(inicial.meses) : '1');
  const [dias, setDias] = useState<DiaSemana[]>(inicial?.diasSemana ?? []);
  const [errores, setErrores] = useState<ErroresMembresia>({});

  const precioNumero = aNumero(precio);
  const mesesNumero = aNumero(meses);
  const vistaPrevia = previsualizarMembresia(precioNumero, mesesNumero, dias);

  function alternarDia(dia: DiaSemana) {
    setDias((previos) =>
      ordenarDias(previos.includes(dia) ? previos.filter((valor) => valor !== dia) : [...previos, dia]),
    );
    setErrores((previos) => ({ ...previos, diasSemana: undefined }));
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    const nuevosErrores = validarMembresia({
      precio: precioNumero,
      meses: mesesNumero,
      diasSemana: dias,
    });
    setErrores(nuevosErrores);

    if (tieneErrores(nuevosErrores)) {
      return;
    }

    onGuardar({
      precio: precioNumero,
      fechaInicio: fechaInicio || hoyISO(),
      meses: mesesNumero,
      diasSemana: ordenarDias(dias),
    });
  }

  return (
    <main className="app">
      <section className="tarjeta">
        <p className="etiqueta">Seguimiento de gimnasio</p>
        <h1>{modoEdicion ? 'Editar membresía' : 'Configura tu membresía'}</h1>
        <p className="intro">
          {modoEdicion
            ? 'Cambia los datos de tu membresía. Conservaremos los registros de las fechas que sigan existiendo.'
            : 'Cuéntanos qué pagaste y qué días vas al gimnasio. Tus datos se guardan en este navegador.'}
        </p>

        {aviso && (
          <p className="aviso" role="alert">
            {aviso}
          </p>
        )}

        <form className="formulario" onSubmit={enviar} noValidate>
          <div className="campo">
            <label htmlFor="precio">Precio total</label>
            <input
              id="precio"
              name="precio"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              value={precio}
              onChange={(evento) => {
                setPrecio(evento.target.value);
                setErrores((previos) => ({ ...previos, precio: undefined }));
              }}
              aria-invalid={Boolean(errores.precio)}
              aria-describedby={errores.precio ? 'error-precio' : undefined}
              placeholder="160000"
            />
            {errores.precio && (
              <p className="error" id="error-precio" role="alert">
                {errores.precio}
              </p>
            )}
          </div>

          <div className="campo">
            <label htmlFor="fecha-inicio">Fecha de inicio</label>
            <input
              id="fecha-inicio"
              name="fechaInicio"
              type="date"
              value={fechaInicio}
              onChange={(evento) => setFechaInicio(evento.target.value)}
            />
          </div>

          <div className="campo">
            <label htmlFor="meses">Duración en meses</label>
            <input
              id="meses"
              name="meses"
              type="number"
              inputMode="numeric"
              min={1}
              max={24}
              step={1}
              value={meses}
              onChange={(evento) => {
                setMeses(evento.target.value);
                setErrores((previos) => ({ ...previos, duracion: undefined }));
              }}
              aria-invalid={Boolean(errores.duracion)}
              aria-describedby={errores.duracion ? 'error-duracion' : undefined}
            />
            {errores.duracion && (
              <p className="error" id="error-duracion" role="alert">
                {errores.duracion}
              </p>
            )}
          </div>

          <fieldset className="campo grupo-dias">
            <legend>Días de la semana</legend>
            <div className="dias">
              {DIAS.map((dia) => (
                <label
                  className={`dia${dias.includes(dia.valor) ? ' dia-activo' : ''}`}
                  key={dia.valor}
                  title={dia.nombre}
                >
                  <input
                    type="checkbox"
                    checked={dias.includes(dia.valor)}
                    onChange={() => alternarDia(dia.valor)}
                  />
                  <span>{dia.etiqueta}</span>
                </label>
              ))}
            </div>
            {errores.diasSemana && (
              <p className="error" id="error-dias" role="alert">
                {errores.diasSemana}
              </p>
            )}
          </fieldset>

          <div className="vista-previa" aria-live="polite">
            <p className="vista-previa-titulo">Vista previa</p>
            <p>
              Total de clases: <strong>{vistaPrevia.totalClases}</strong>
            </p>
            <p>
              Costo por clase: <strong>{formatearMoneda(vistaPrevia.costoPorClase)}</strong>
            </p>
          </div>

          <div className="acciones">
            <button type="submit" className="boton">
              Guardar
            </button>
            {onCancelar && (
              <button type="button" className="boton boton-secundario" onClick={onCancelar}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>
    </main>
  );
}
