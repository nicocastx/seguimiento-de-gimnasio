/** Día de la semana: 0 = domingo … 6 = sábado (igual que `Date.getDay()`). */
export type DiaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Estado de una clase programada. `pendiente` es el estado por defecto. */
export type EstadoClase = 'pendiente' | 'asistida' | 'faltada';

/** Estados que se guardan; `pendiente` es la ausencia de registro. */
export type EstadoRegistrado = Exclude<EstadoClase, 'pendiente'>;

/** Mapa de estados de clases: fecha `YYYY-MM-DD` → estado registrado. */
export type EstadosClases = Record<string, EstadoRegistrado>;

/** Datos de la membresía que definen el calendario de clases. */
export interface ConfiguracionMembresia {
  /** Precio total pagado por la membresía. */
  precio: number;
  /** Fecha de inicio en formato `YYYY-MM-DD`. */
  fechaInicio: string;
  /** Duración en meses; cada mes cuenta como 4 semanas. */
  meses: number;
  /** Días de la semana en los que se va al gimnasio. */
  diasSemana: DiaSemana[];
}

/** Una clase programada con su estado y el costo que le corresponde. */
export interface ClaseCalculada {
  /** Fecha en formato `YYYY-MM-DD`. */
  fecha: string;
  diaSemana: DiaSemana;
  estado: EstadoClase;
  /** Precio ÷ clases que aún se pueden cumplir al momento de esta clase. */
  costoVigente: number | null;
  /** `true` si la fecha es posterior a la fecha de hoy. */
  esFutura: boolean;
}

/** Progreso de la semana en curso (lunes a domingo). */
export interface ProgresoSemanal {
  /** Lunes de la semana en curso, `YYYY-MM-DD`. */
  inicio: string;
  /** Domingo de la semana en curso, `YYYY-MM-DD`. */
  fin: string;
  /** `false` si hoy está fuera del periodo de la membresía. */
  dentroDelPeriodo: boolean;
  /** Clases asistidas dentro de la semana. */
  asistidas: number;
  /** Clases programadas dentro de la semana. */
  programadas: number;
  /** Clases pendientes de la semana con fecha mayor o igual a hoy. */
  pendientesPorVenir: number;
}

/** Resultado completo del análisis de una membresía. */
export interface ResumenMembresia {
  totalClases: number;
  fechaInicio: string;
  fechaFin: string;
  clases: ClaseCalculada[];
  /** Precio ÷ total de clases (sin faltas). */
  costoInicial: number | null;
  /** Precio ÷ (total de clases − faltas registradas). */
  costoProximaClase: number | null;
  /** Suma del costo vigente de cada clase faltada. */
  dineroPerdido: number;
  /** Suma del costo vigente de cada clase asistida. */
  dineroAprovechado: number;
  asistidas: number;
  faltadas: number;
  pendientes: number;
  rachaActual: number;
  mejorRacha: number;
  progresoSemanal: ProgresoSemanal;
}
