# Hoy, Progreso y Logros — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rediseñar la app alrededor de una pantalla "Hoy" con pestañas (Hoy · Progreso · Logros · Calendario · Ajustes), una celebración al marcar asistencia, proyecciones, 12 logros y la nueva paleta cálida.

**Architecture:** Toda regla nueva es una función pura en `src/logica/` con pruebas Vitest (entorno node). El documento de `localStorage` pasa a `version: 2` con `logrosVistos` y migra solo desde v1. La interfaz es un shell con pestañas por hash (`#hoy`…) que reemplaza a `PanelMembresia`; cada pestaña es un componente con pruebas jsdom (`// @vitest-environment jsdom`).

**Tech Stack:** React 18, Vite 5, TypeScript 5, Vitest 2 + Testing Library, `@fontsource/big-shoulders-display` y `@fontsource/figtree` (únicas dependencias nuevas).

**Spec:** `docs/superpowers/specs/2026-11-27-hoy-progreso-logros-design.md`. Bocetos de referencia, locales e ignorados por git: `.superpowers/brainstorm/814-1795799899/content/hoy-v3.html` y `progreso-logros.html`. Copiar de ahí los paths SVG de los íconos y los valores CSS.

## Global Constraints

- No cambiar el cálculo de costos: precio ÷ (total de clases − faltas previas), con `calcularCosto` en `src/logica/membresia.ts`.
- Lógica nueva solo en `src/logica/` (sin React), exportada desde `src/logica/index.ts`.
- Textos en español, tal como se escriben en este plan. Los títulos van en minúscula en el DOM y en mayúsculas por CSS (`text-transform`).
- Paleta: solo los tokens de la tabla "Identidad visual" del spec (`--canvas`, `--surface`, `--surface-2`, `--line`, `--ink`, `--ink-2`, `--ink-3`, `--ember`, `--ember-ink`, `--gain`, `--loss`, `--loss-surface`), con esos valores OKLCH. No hay azul.
- Fuentes servidas localmente con @fontsource: Big Shoulders Display 700/800/900 y Figtree 400/500/600/700. Nada de Google Fonts.
- Íconos SVG de trazo (`stroke-width: 2`, `fill: none`, extremos redondeados). Nada de emojis.
- Texto funcional ≥ 11 px. Contraste AA (4,5:1 para el cuerpo). Sin scroll horizontal a 360 px.
- `prefers-reduced-motion: reduce` → sin confeti ni conteos animados.
- Los respaldos `version: 1` deben seguir importándose.
- `npm test` y `npm run build` en verde al final de cada tarea.

## Review Focus

1. **Hoy fuera del periodo** (antes de la fecha de inicio o después del fin): la pantalla Hoy no se rompe. Muestra "Tu membresía empieza el …" o "Membresía terminada", sin botón ni tarjeta de riesgo. → prueba en la Tarea 7.
2. **Muchas clases olvidadas** (10 días sin marcar): se pregunta de a una, de la más antigua a la más nueva, con "y 9 más", y al responder avanza a la siguiente. → prueba en la Tarea 7.
3. **Deshacer tras celebrar:** vuelve la racha y lo aprovechado anteriores, y la clase queda pendiente. → prueba en la Tarea 8.
4. **Importar un respaldo v1 con logros ya ganados:** no aparece ninguna celebración de logro al abrir ni al marcar una clase que no desbloquea nada nuevo. → prueba en la Tarea 4.
5. **App abierta al pasar la medianoche:** la pantalla Hoy cambia de día sin recargar. → prueba en la Tarea 5.

**Escenario de prueba común** (lo usan las tareas 1–3): `MEMBRESIA = { precio: 160000, fechaInicio: '2026-11-02', meses: 4, diasSemana: [1, 3, 5] }` (lunes 2/11, 48 clases); `ESTADOS = { '2026-11-02': 'asistida', '2026-11-04': 'faltada', '2026-11-06': 'asistida' }`; `HOY = '2026-11-09'`. Costos: clases 1–2 = 3333,33; desde la 3 = 160000/47 = 3404,26. Aprovechado = 6737,59.

---

### Task 1: Lógica de la pantalla Hoy

**Files:**
- Create: `src/logica/hoy.ts`
- Modify: `src/logica/index.ts` (agregar `export * from './hoy'`)
- Test: `src/logica/hoy.test.ts`

**Interfaces:**
- Consumes: `ResumenMembresia`, `ClaseCalculada`, `ConfiguracionMembresia`, `EstadosClases` (tipos.ts); `analizarMembresia`, `calcularCosto` (membresia.ts); `inicioDeSemana`, `sumarDias` (fechas.ts).
- Produces:
  ```ts
  export type SituacionHoy = 'toca' | 'asistida' | 'faltada' | 'descanso' | 'antesDeEmpezar' | 'terminada';
  export interface EstadoHoy { situacion: SituacionHoy; claseDeHoy: ClaseCalculada | null; proximaClase: ClaseCalculada | null }
  export function estadoDeHoy(resumen: ResumenMembresia, hoy: string): EstadoHoy;
  export interface RiesgoDeFaltar { plata: number | null; rachaPerdida: number; nuevoCosto: number | null; pierdeSemanaPerfecta: boolean }
  export function riesgoDeFaltar(resumen: ResumenMembresia, membresia: ConfiguracionMembresia, hoy: string): RiesgoDeFaltar;
  export function clasesSinMarcar(resumen: ResumenMembresia, hoy: string): ClaseCalculada[];
  export type TipoDiaSemana = 'asistida' | 'faltada' | 'hoy' | 'clase' | 'descanso';
  export interface DiaTira { fecha: string; letra: 'L'|'M'|'X'|'J'|'V'|'S'|'D'; tipo: TipoDiaSemana }
  export function tiraSemana(resumen: ResumenMembresia, hoy: string): DiaTira[]; // 7 días, lunes a domingo de la semana de hoy
  ```

- [ ] **Step 1: Write the failing tests** (`analizarMembresia(MEMBRESIA, ESTADOS, { hoy })`)
  - `estadoDeHoy` con hoy `'2026-11-09'` (lunes, sin marcar) → `situacion: 'toca'`, `claseDeHoy.fecha === '2026-11-09'`. Con hoy `'2026-11-10'` → `'descanso'`, `proximaClase.fecha === '2026-11-11'`. Con `{...ESTADOS, '2026-11-09': 'asistida'}` → `'asistida'`. Con hoy `'2026-11-01'` → `'antesDeEmpezar'`, `proximaClase.fecha === '2026-11-02'`. Con hoy `'2027-03-01'` → `'terminada'`, `proximaClase === null`.
  - `riesgoDeFaltar` con hoy `'2026-11-09'`: `plata` ≈ 3404,26; `rachaPerdida === 1`; `nuevoCosto` ≈ 160000/46 = 3478,26; `pierdeSemanaPerfecta === true` (lun 9, mié 11 y vie 13 todavía alcanzables). Con `{...ESTADOS, '2026-11-09': 'faltada'}` y hoy `'2026-11-11'` → `pierdeSemanaPerfecta === false`.
  - `clasesSinMarcar` con hoy `'2026-11-13'` → fechas `['2026-11-09', '2026-11-11']` (no incluye la de hoy). Con hoy `'2026-11-09'` → `[]`.
  - `tiraSemana` con estados `{ '2026-11-02': 'asistida' }` y hoy `'2026-11-04'` → letras `L M X J V S D`, tipos `['asistida', 'descanso', 'hoy', 'descanso', 'clase', 'descanso', 'descanso']`. Con el escenario común (el 4 está `faltada`) y el mismo hoy, el tercer tipo es `'faltada'`: si la clase de hoy ya está marcada, se muestra su estado y no `'hoy'`.
- [ ] **Step 2: Run** `npx vitest run src/logica/hoy.test.ts`. Expected: FAIL (módulo inexistente).
- [ ] **Step 3: Implement** en `src/logica/hoy.ts`.
  - `pierdeSemanaPerfecta`: es `true` solo si la semana lun–dom de hoy tiene clases y todas son `asistida` o `pendiente` con `fecha >= hoy`.
  - `nuevoCosto` = `calcularCosto(precio, totalClases, faltadas + 1)`.
- [ ] **Step 4: Run** el mismo comando. Expected: PASS.
- [ ] **Step 5: Commit** `feat(logica): estado de hoy, riesgo de faltar y clases sin marcar`

### Task 2: Lógica de Progreso

**Files:**
- Create: `src/logica/progreso.ts`
- Modify: `src/logica/index.ts`
- Test: `src/logica/progreso.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface Proyeccion { ritmo: number | null; estimado: number | null; sinFaltarMas: number | null }
  export function proyeccion(resumen: ResumenMembresia): Proyeccion;
  export interface SemanaMembresia { numero: number; inicio: string; fin: string; clases: ClaseCalculada[]; esActual: boolean; perfecta: boolean }
  export function semanasDeMembresia(resumen: ResumenMembresia, hoy: string): SemanaMembresia[];
  export interface HistorialCosto { subidas: number; ultimaFalta: string | null; inicial: number | null; actual: number | null }
  export function historialCosto(resumen: ResumenMembresia): HistorialCosto;
  ```

- [ ] **Step 1: Write the failing tests**
  - `proyeccion` (escenario común): `ritmo` ≈ 2/3; `sinFaltarMas` ≈ 6737,59 + 45 × 3404,26 = 159929,08; `estimado` ≈ 6737,59 + 45 × (2/3) × 3404,26 = 108865,25. Sin estados: `ritmo === null`, `estimado === null` y `sinFaltarMas` ≈ 160000.
  - `semanasDeMembresia` con hoy `'2026-11-09'`: devuelve 16 semanas de 3 clases cada una. La semana 1 empieza `'2026-11-02'`, termina `'2026-11-08'` y tiene `perfecta === false`. La semana 2 tiene `esActual === true`. Con `{ '2026-11-02','04','06': 'asistida' }` la semana 1 tiene `perfecta === true`.
  - `historialCosto` (escenario común): `{ subidas: 1, ultimaFalta: '2026-11-04' }`, `inicial` ≈ 3333,33 y `actual` ≈ 3404,26. Sin faltas: `subidas === 0` y `ultimaFalta === null`.
- [ ] **Step 2: Run** `npx vitest run src/logica/progreso.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** en `src/logica/progreso.ts`.
  - `ritmo` = asistidas ÷ (asistidas + faltadas).
  - `estimado` = aprovechado + pendientes × ritmo × costoProximaClase.
  - `sinFaltarMas` = aprovechado + pendientes × costoProximaClase.
  - Las semanas son bloques de 7 días desde `fechaInicio`.
  - Si `costoProximaClase` es `null`: `estimado` y `sinFaltarMas` valen `dineroAprovechado`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(logica): proyección, semanas e historial de costo`

### Task 3: Lógica de Logros

**Files:**
- Create: `src/logica/logros.ts`
- Modify: `src/logica/index.ts`
- Test: `src/logica/logros.test.ts`

**Interfaces:**
- Consumes: `semanasDeMembresia` (Tarea 2), `membresiaCompletada` (panel.ts).
- Produces:
  ```ts
  export type IdLogro = 'primer-paso' | 'racha-5' | 'racha-10' | 'racha-15' | 'racha-20' | 'semana-perfecta'
    | 'mes-de-hierro' | 'volviste' | 'mitad-inversion' | 'hasta-el-final' | 'membresia-completa' | 'sin-faltas';
  export interface LogroEvaluado { id: IdLogro; titulo: string; descripcion: string; desbloqueado: boolean; fecha: string | null; progreso: { actual: number; meta: number } | null }
  export const IDS_LOGROS: IdLogro[]; // en el orden de la tabla
  export function evaluarLogros(resumen: ResumenMembresia, membresia: ConfiguracionMembresia, hoy: string): LogroEvaluado[];
  export function proximoLogro(logros: LogroEvaluado[]): LogroEvaluado | null;
  export function logrosNuevos(logros: LogroEvaluado[], vistos: readonly string[]): LogroEvaluado[];
  ```
- Títulos y descripciones:

  | id | titulo | descripcion |
  |---|---|---|
  | primer-paso | Primer paso | Tu primera clase |
  | racha-N | Racha de N | N clases seguidas |
  | semana-perfecta | Semana perfecta | Fuiste a todas las clases de una semana |
  | mes-de-hierro | Mes de hierro | 4 semanas perfectas seguidas |
  | volviste | Volviste | Fuiste después de faltar |
  | mitad-inversion | Mitad de la inversión | Aprovechar la mitad de lo que pagaste |
  | hasta-el-final | Hasta el final | Terminar con 90% o más de asistencia |
  | membresia-completa | Membresía completa | Registrar todas las clases |
  | sin-faltas | Membresía sin faltas | Terminar sin ninguna falta |

- [ ] **Step 1: Write the failing tests**
  - Escenario común:
    - `primer-paso` desbloqueado con `fecha '2026-11-02'`.
    - `volviste` desbloqueado con `fecha '2026-11-06'`.
    - `racha-5` bloqueado con `progreso { actual: 1, meta: 5 }` (usa la racha actual).
    - `mitad-inversion` bloqueado con `progreso.meta === 80000`.
  - Con las 15 primeras clases asistidas y hoy `'2026-12-01'`:
    - `racha-5` tiene `fecha` igual a la de la 5.ª clase (`'2026-11-11'`).
    - `semana-perfecta` tiene `fecha '2026-11-06'`.
    - `mes-de-hierro` tiene `fecha '2026-11-27'`.
  - Con las 48 clases asistidas y hoy `'2027-03-01'`: `hasta-el-final`, `membresia-completa` y `sin-faltas` están desbloqueados.
  - `proximoLogro` devuelve el bloqueado con progreso de mayor `actual/meta`. En empate, el primero según `IDS_LOGROS`. Si no queda ninguno con progreso, devuelve `null`.
  - `logrosNuevos(logros, ['primer-paso'])` devuelve solo los desbloqueados que no están en la lista.
- [ ] **Step 2: Run** `npx vitest run src/logica/logros.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** en `src/logica/logros.ts`.
  - Las fechas salen de recorrer `resumen.clases` en orden: la clase en la que se cumple la condición por primera vez.
  - `volviste`: una clase asistida cuya clase anterior es una falta.
  - `mitad-inversion`: el aprovechado acumulado llega a `precio / 2`.
  - Los tres logros "de final" exigen `membresiaCompletada(resumen)`, y su fecha es la de la última clase.
  - Progreso:
    - `primer-paso`: `{asistidas, 1}`.
    - `racha-N`: `{min(rachaActual, N), N}`.
    - `mes-de-hierro`: `{máx. semanas perfectas consecutivas, 4}`.
    - `mitad-inversion`: `{round(aprovechado), precio/2}`.
    - `membresia-completa`: `{asistidas + faltadas, total}`.
    - El resto: `null`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(logica): 12 logros derivados de los datos`

### Task 4: Documento v2 con `logrosVistos` y migración

**Files:**
- Modify:
  - `src/datos/documento.ts`
  - `src/datos/almacenamiento.ts` (`leerDocumento`)
  - `src/datos/transferencia.ts` (`parsearDocumentoImportado`)
  - `src/estado/ProveedorDatos.tsx`
- Test:
  - `src/datos/documento.test.ts` (nuevo)
  - actualizar `src/datos/almacenamiento.test.ts`, `src/datos/transferencia.test.ts` y `src/App.test.tsx` donde esperan `version: 1`

**Interfaces:**
- Consumes: `evaluarLogros` (Tarea 3).
- Produces:
  ```ts
  export const VERSION_DOCUMENTO = 2;
  export interface DocumentoApp { version: 2; membresia: ConfiguracionMembresia; estadosClases: EstadosClases; logrosVistos: string[] }
  export function migrarDocumento(valor: unknown, hoy?: string): DocumentoApp | null; // v1 o v2 válido → v2; cualquier otra cosa → null
  export function crearDocumento(membresia, estadosPrevios?, logrosVistos?: string[]): DocumentoApp;
  export function conLogrosVistos(documento: DocumentoApp, ids: readonly string[]): DocumentoApp; // unión sin duplicados
  // ProveedorDatos / ValorDatos:
  marcarLogrosVistos(ids: readonly string[]): boolean;
  ```

- [ ] **Step 1: Write the failing tests**
  - `migrarDocumento` con un v1 que tiene las 5 primeras clases asistidas → `version 2` y `logrosVistos` que contiene `'primer-paso'` y `'racha-5'`.
  - `migrarDocumento` con un v2 válido lo devuelve igual. Con `version: 3`, con `logrosVistos: 'x'` o con JSON basura → `null`.
  - `conLogrosVistos(doc, ['volviste','volviste'])` agrega `'volviste'` una sola vez.
  - App: importar el respaldo v1 anterior y marcar una clase que no desbloquea nada no muestra "Logro desbloqueado" (Review Focus 4).
  - App: el documento guardado tras configurar tiene `version: 2` y `logrosVistos: []`.
- [ ] **Step 2: Run** `npx vitest run src/datos src/App.test.tsx`. Expected: FAIL en los casos nuevos.
- [ ] **Step 3: Implement.**
  - `esDocumentoValido` acepta solo v2.
  - `leerDocumento` y `parsearDocumentoImportado` pasan por `migrarDocumento`.
  - `crearDocumento` conserva los `logrosVistos` previos al editar.
  - `generarRespaldo` exporta v2.
  - `marcarLogrosVistos` persiste igual que `actualizarEstadoClase`.
- [ ] **Step 4: Run** `npm test`. Expected: PASS, todas las pruebas.
- [ ] **Step 5: Commit** `feat(datos): documento v2 con logros vistos y migración desde v1`

### Task 5: "Hoy" vivo y navegación por hash

**Files:**
- Create:
  - `src/estado/useHoy.ts`
  - `src/estado/useSeccion.ts`
- Test: `src/estado/useHoy.test.tsx`, `src/estado/useSeccion.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  export function useHoy(): string; // YYYY-MM-DD; se recalcula en visibilitychange, focus y al pasar la medianoche
  export type SeccionApp = 'hoy' | 'progreso' | 'logros' | 'calendario' | 'ajustes';
  export function useSeccion(): [SeccionApp, (seccion: SeccionApp) => void]; // lee/escribe location.hash; hash ausente o desconocido → 'hoy'
  ```

- [ ] **Step 1: Write the failing tests** (`renderHook`, `vi.useFakeTimers()`)
  - Con la hora fijada en `2026-11-27T23:59:50`, `useHoy()` devuelve `'2026-11-27'`; tras `vi.advanceTimersByTime(15_000)` devuelve `'2026-11-28'` (Review Focus 5).
  - Al disparar `visibilitychange` después de cambiar la hora del sistema, el valor se actualiza.
  - `useSeccion` con hash `''` devuelve `'hoy'`. Con `'#logros'` devuelve `'logros'`. Con `'#xyz'` devuelve `'hoy'`. Al llamar el setter con `'progreso'`, el hash queda `'#progreso'`. Un evento `hashchange` actualiza el valor.
- [ ] **Step 2: Run** `npx vitest run src/estado`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `useHoy` agenda un `setTimeout` hasta la próxima medianoche local (+1 s) y vuelve a agendar después de cada cambio.
  - Limpiar listeners y timers en el cleanup.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(estado): fecha de hoy viva y pestañas por hash`

### Task 6: Base visual, íconos y shell con pestañas

**Files:**
- Modify:
  - `package.json` (`npm i @fontsource/big-shoulders-display @fontsource/figtree`)
  - `src/main.tsx` (importar los pesos de las fuentes)
  - `src/estilos/global.css` (tokens del spec en `:root`, cuerpo en Figtree, `.titulo-pantalla` en Big Shoulders 800 mayúsculas; `::selection`, `caret-color` y `:focus-visible` con `--ember`)
  - `src/componentes/Navegacion.tsx` (barra inferior)
  - `src/App.tsx`
- Create:
  - `src/componentes/Icono.tsx`
  - `src/componentes/AppPrincipal.tsx` (reemplaza a `PanelMembresia`)
- Delete: `src/componentes/PanelMembresia.tsx`, `src/PanelMembresia.test.tsx`, `src/componentes/Constancia.tsx`, `src/Constancia.test.tsx`. Las aserciones que sigan valiendo (racha, meta semanal) pasan a las tareas 7 y 9.
- Test: `src/AppPrincipal.test.tsx`

**Interfaces:**
- Consumes: `useSeccion`, `useHoy` (Tarea 5); `useDatos().marcarLogrosVistos` (Tarea 4).
- Produces:
  ```ts
  export type NombreIcono = 'llama' | 'check' | 'medalla' | 'sol' | 'grafico' | 'calendario' | 'ajustes' | 'alerta'
    | 'candado' | 'calendarioCheck' | 'monedas' | 'volver' | 'bandera' | 'play';
  export default function Icono(props: { nombre: NombreIcono; className?: string }): JSX.Element; // aria-hidden
  // Navegacion: props { activa: SeccionApp; onNavegar(s: SeccionApp): void }
  //   pestañas "Hoy","Progreso","Logros","Calendario","Ajustes" con íconos sol, grafico, medalla, calendario, ajustes
  // AppPrincipal: props iguales a las de PanelMembresia + onLogrosVistos(ids: readonly string[]): void
  //   calcula hoy = useHoy() y resumen = analizarMembresia(documento.membresia, documento.estadosClases, { hoy }),
  //   y renderiza solo la pestaña activa
  ```

- [ ] **Step 1: Write the failing test**
  - Al montar `App` con un documento guardado, se ve la pestaña Hoy (botón "Hoy" con `aria-current="page"`).
  - Al pulsar "Progreso", el hash pasa a `#progreso` y "Hoy" pierde `aria-current`.
  - El `nav` tiene `aria-label` "Secciones de la aplicación".
- [ ] **Step 2: Run** `npx vitest run src/AppPrincipal.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Mientras no existan las pestañas reales, cada una es un `<section>` con su `<h1 className="titulo-pantalla">`.
  - La barra de pestañas va fija abajo, en una grilla de 5 columnas, con texto de 11 px y la pestaña activa en `--ember`.
- [ ] **Step 4: Run** `npm test && npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): paleta cálida, fuentes locales, íconos y pestañas`

### Task 7: Pantalla Hoy

**Files:**
- Create:
  - `src/componentes/hoy/PantallaHoy.tsx`
  - `src/componentes/hoy/TiraSemana.tsx`
  - `src/componentes/hoy/RiesgoFaltar.tsx`
  - `src/componentes/hoy/PreguntaOlvidada.tsx`
- Modify: `src/componentes/AppPrincipal.tsx`, `src/estilos/global.css`
- Test: `src/componentes/hoy/PantallaHoy.test.tsx`

**Interfaces:**
- Consumes: `estadoDeHoy`, `riesgoDeFaltar`, `clasesSinMarcar`, `tiraSemana` (Tarea 1); `Icono` (Tarea 6).
- Produces: `PantallaHoy` props `{ documento: DocumentoApp; resumen: ResumenMembresia; hoy: string; onCambiarEstado(fecha: string, estado: EstadoClase): void; onLogrosVistos(ids: readonly string[]): void }`. La Tarea 8 agrega la celebración dentro de este componente.

Textos por situación (el título es un `h1`):

| situación | título | contenido |
|---|---|---|
| toca | Hoy toca entrenar | racha; tira de la semana; botón "Fui hoy"; botón secundario "No fui hoy"; tarjeta "Si faltas hoy" |
| asistida | ¡Hecho! | racha; "Esta semana: X de Y"; próxima clase |
| faltada | Hoy no fuiste | "Faltar te costó $X"; próxima clase; botón "Sí, fui" |
| descanso | Hoy descansas | racha; "Esta semana: X de Y"; tarjeta "Próxima clase" con fecha y costo |
| antesDeEmpezar | Hoy descansas | "Tu membresía empieza el {fecha larga}" |
| terminada | Membresía terminada | "Asististe a X de N clases" |

- Debajo de la fecha larga va la racha: número grande con ícono `llama`, "clases seguidas" y "Tu mejor racha: N".
- Tarjeta "Si faltas hoy", con cuatro filas:
  - "Pierdes" → `formatearMoneda(plata)`
  - "Tu racha" → `{N} → 0`
  - "Cada clase pasa a" → `formatearMoneda(nuevoCosto)`
  - "Semana perfecta" → `perdida`, solo si `pierdeSemanaPerfecta`
- Pregunta olvidada (en cualquier situación, si hay clases sin marcar):
  - Título: `¿Fuiste el {nombreDiaSemana(fecha).toLowerCase()} {día}?`
  - Texto: "No lo marcaste y tu racha depende de esto."
  - Botones "Sí, fui" / "No fui".
  - Si hay más de una: "y {n} más".

- [ ] **Step 1: Write the failing tests**
  - Escenario común con hoy `'2026-11-09'`: heading "Hoy toca entrenar", botón "Fui hoy" y textos "$3.404" y "$3.478" dentro de "Si faltas hoy".
  - Al pulsar "No fui hoy" se llama `onCambiarEstado('2026-11-09','faltada')`.
  - Con hoy `'2026-11-01'`: "Tu membresía empieza el…" y no aparece "Fui hoy". Con hoy `'2027-03-01'`: "Membresía terminada" (Review Focus 1).
  - Con 10 clases pasadas sin marcar: "¿Fuiste el lunes 2?" y "y 9 más". Al pulsar "No fui" se llama `onCambiarEstado('2026-11-02','faltada')`. Al re-renderizar con ese estado, la pregunta pasa a "¿Fuiste el miércoles 4?" (Review Focus 2).
- [ ] **Step 2: Run** `npx vitest run src/componentes/hoy`. Expected: FAIL.
- [ ] **Step 3: Implement.** Usar los estilos de `hoy-v3.html`:
  - Botón: Big Shoulders 900, 30 px, `--ember` sobre `--ember-ink`, radio de 18 px.
  - Tarjeta de riesgo: `--loss-surface`.
  - Pregunta olvidada: `--surface-2` con borde `1.5px dashed var(--ember)`.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): pantalla Hoy con riesgo de faltar y clases olvidadas`

### Task 8: Celebración, deshacer y logros nuevos

**Files:**
- Modify: `src/logica/hoy.ts` (+ test), `src/componentes/hoy/PantallaHoy.tsx`
- Create:
  - `src/componentes/hoy/Celebracion.tsx`
  - `src/componentes/hoy/Confeti.tsx`
  - `src/componentes/hoy/useConteo.ts`
- Test: `src/logica/hoy.test.ts`, `src/componentes/hoy/Celebracion.test.tsx`

**Interfaces:**
- Consumes: `evaluarLogros`, `logrosNuevos` (Tarea 3).
- Produces:
  ```ts
  export interface EfectoMarcado { rachaAntes: number; rachaDespues: number; mejorRachaAntes: number; nuevoRecord: boolean;
    faltanParaRecord: number; ganado: number | null; aprovechadoDespues: number; logrosNuevos: LogroEvaluado[] }
  export function efectoDeMarcar(membresia: ConfiguracionMembresia, estados: EstadosClases, fecha: string, hoy: string, vistos: readonly string[]): EfectoMarcado;
  // Celebracion props: { efecto: EfectoMarcado; fecha: string; variante: 'completa' | 'corta'; onDeshacer(): void; onCerrar(): void }
  export function useConteo(destino: number, duracionMs?: number): number; // anima hacia destino; con reduced motion devuelve destino directo
  ```
- Copy de la celebración:
  - Título "¡Hecho!".
  - "+1 clase seguida", y debajo una de dos: "¡Nuevo récord!" si `nuevoRecord`, o "{faltanParaRecord} más y superas tu mejor racha".
  - "Aprovechaste hoy" con `+{formatearMoneda(ganado)}` y "Total aprovechado: {formatearMoneda(aprovechadoDespues)}".
  - Si hay logros nuevos: "Logro desbloqueado", con su `titulo`.
  - Enlace "Deshacer".
- Variantes:
  - `'completa'` (marcar hoy) ocupa la pantalla Hoy, con confeti y `navigator.vibrate?.(60)`.
  - `'corta'` (responder "Sí, fui" a una pregunta) es una banda sobre la pantalla, sin confeti, que se cierra sola a los 4 s.

- [ ] **Step 1: Write the failing tests**
  - `efectoDeMarcar(MEMBRESIA, ESTADOS, '2026-11-09', '2026-11-09', ['primer-paso','volviste'])` devuelve:
    - `rachaAntes 1`, `rachaDespues 2`, `mejorRachaAntes 1`, `nuevoRecord true`
    - `ganado` ≈ 3404,26 y `aprovechadoDespues` ≈ 10141,84
    - `logrosNuevos` vacío
  - Con `vistos = []` incluye `'primer-paso'`.
  - UI: al pulsar "Fui hoy" se llama `onCambiarEstado(hoy,'asistida')` y aparece "¡Hecho!" con "+1 clase seguida".
  - Al pulsar "Deshacer" se llama `onCambiarEstado(hoy,'pendiente')` y vuelve "Hoy toca entrenar" (Review Focus 3).
  - Cuando el efecto trae logros nuevos, se llama `onLogrosVistos` con sus ids.
  - Con `matchMedia('(prefers-reduced-motion: reduce)')` en `true`, no se renderiza el confeti (`data-testid="confeti"` ausente).
- [ ] **Step 2: Run** `npx vitest run src/logica/hoy.test.ts src/componentes/hoy`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Confeti con CSS: 24 piezas `<i>` con variables aleatorias (posición, giro, retraso) y colores `--ember`/`--gain`/`--ink`. Una sola animación de caída de 1,2 s con `ease-out`. Sin librerías.
  - La racha grande es Big Shoulders 900 de 120 px y escala de 0,8 a 1.
  - `useConteo` usa `requestAnimationFrame`.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): celebración al marcar asistencia con deshacer y logros`

### Task 9: Pestaña Progreso

**Files:**
- Create: `src/componentes/progreso/PantallaProgreso.tsx`
- Modify: `src/componentes/AppPrincipal.tsx`, `src/estilos/global.css`
- Test: `src/componentes/progreso/PantallaProgreso.test.tsx`

**Interfaces:**
- Consumes: `proyeccion`, `semanasDeMembresia`, `historialCosto` (Tarea 2); `porcentajeAsistencia` (panel.ts).
- Produces: `PantallaProgreso` props `{ documento: DocumentoApp; resumen: ResumenMembresia; hoy: string }`.

El contenido, en orden:
1. `h1` "Tu progreso".
2. "Semana {n} de {total} · {registradas} de {totalClases} clases jugadas".
3. Bloque de plata:
   - Monto en `--gain` y "aprovechados de {precio}".
   - Barra de 3 tramos (`role="img"`, `aria-label` "Aprovechado $X, perdido $Y, por jugar $Z").
   - Leyenda.
4. "A este ritmo ({ritmo}%) terminas aprovechando ~{estimado}. Si no faltas más, llegas a {sinFaltarMas}." Sin registros, solo la segunda frase.
5. `h2` "Clases por semana": grilla de columnas, una celda por clase. Las celdas tienen `aria-label` "Semana N: X de Y". Debajo, "Sem 1", "Hoy" en la columna actual y "Sem N".
6. `h2` "Precio por clase":
   - Si hubo subidas: "Subió {n} vez/veces", "Por la falta del {fecha corta}" y "{inicial} → {actual}".
   - Si no: "Sin cambios, sigue así".
7. Récords: "Mejor racha", "Semanas perfectas" y "Asistencia".

- [ ] **Step 1: Write the failing tests** (escenario común)
  - Se ven "Tu progreso", "$6.738" y "aprovechados de $160.000".
  - "Si no faltas más, llegas a $159.929".
  - Hay 16 grupos con `aria-label` que empieza con "Semana".
  - Aparecen "Subió 1 vez" y "$3.333 → $3.404".
  - Sin estados: "Sin cambios, sigue así" y no aparece "A este ritmo".
- [ ] **Step 2: Run** `npx vitest run src/componentes/progreso`. Expected: FAIL.
- [ ] **Step 3: Implement** con los estilos de `progreso-logros.html`.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): pestaña Progreso`

### Task 10: Pestaña Logros

**Files:**
- Create: `src/componentes/logros/PantallaLogros.tsx`
- Modify: `src/componentes/AppPrincipal.tsx`, `src/estilos/global.css`
- Test: `src/componentes/logros/PantallaLogros.test.tsx`

**Interfaces:**
- Consumes: `evaluarLogros`, `proximoLogro` (Tarea 3); `formatearFechaCorta`.
- Produces: `PantallaLogros` props `{ documento: DocumentoApp; resumen: ResumenMembresia; hoy: string }`.

El contenido:
- `h1` "Logros" y el contador "{x} de 12".
- Tarjeta "Siguiente logro": título, barra de progreso (`role="progressbar"` con `aria-valuenow`/`aria-valuemax`), "{actual} de {meta}" y "faltan {meta−actual}". Para `mitad-inversion` los valores se muestran en moneda.
- `h2` "Desbloqueados": del más reciente al más antiguo, con su fecha corta.
- `h2` "Por desbloquear": en el orden del catálogo, con el porcentaje o "x de y" si tienen progreso, o el ícono `candado` si no.

Ícono de cada logro:
- `play`: primer-paso
- `llama`: rachas
- `calendarioCheck`: semana-perfecta y mes-de-hierro
- `volver`: volviste
- `monedas`: mitad-inversion
- `bandera`: hasta-el-final, membresia-completa y sin-faltas

- [ ] **Step 1: Write the failing tests** (escenario común)
  - Se ve "2 de 12".
  - En "Desbloqueados", "Volviste" aparece antes que "Primer paso".
  - "Siguiente logro" muestra "Racha de 5" con `aria-valuenow` 1: es el bloqueado de mayor proporción (1/5, frente a 6738/80000 de la mitad de la inversión y 3/48 de la membresía completa).
  - "Membresía sin faltas" aparece bajo "Por desbloquear".
- [ ] **Step 2: Run** `npx vitest run src/componentes/logros`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): pestaña Logros`

### Task 11: Pestañas Calendario y Ajustes

**Files:**
- Create:
  - `src/componentes/PantallaCalendario.tsx`: `h1` "Calendario"; el `CalendarioMensual` actual y, debajo, `h2` "Todas las clases" con `ListaClases`.
  - `src/componentes/PantallaAjustes.tsx`: `h1` "Ajustes"; datos de la membresía, "Editar membresía" y `RespaldoMembresia`, con el contenido que tenía la sección Configuración de `PanelMembresia`.
- Modify:
  - `src/componentes/AppPrincipal.tsx`
  - `src/estilos/global.css`: colores del calendario y la lista con tokens (asistida `--gain`, falta `--loss`, hoy borde `--ember`); eliminar los estilos de las secciones viejas que ya no se usan.
  - `src/Calendario.test.tsx`, `src/ListaClases.test.tsx`, `src/RespaldoMembresia.test.tsx`, `src/App.test.tsx`: ajustar a la navegación por pestañas.

- [ ] **Step 1: Update tests**
  - Los flujos existentes (editar membresía, exportar/importar, reiniciar, alternar en el calendario, marcar en la lista) siguen pasando después de navegar a la pestaña correspondiente.
  - Además: tras marcar una clase en Calendario, al volver a Hoy se ve la racha actualizada.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL donde las pruebas dependen de la página única.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test && npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): pestañas Calendario y Ajustes`

### Task 12: Verificación en navegador

**Files:**
- Modify: solo lo que la revisión obligue a corregir.

- [ ] **Step 1:** `npm run build && npm run preview`. Abrir la URL a 360 × 800 y a 1280 × 800.
- [ ] **Step 2:** Recorrer el flujo completo:
  - configurar la membresía del escenario común
  - "Fui hoy" (celebración y deshacer)
  - una pregunta olvidada
  - las pestañas Progreso, Logros, Calendario y Ajustes
  - exportar e importar
- [ ] **Step 3:** Comprobar las condiciones de cierre:
  - `document.documentElement.scrollWidth <= innerWidth` en cada pestaña
  - contraste ≥ 4,5:1 en todo texto (script de medición sobre los elementos con texto)
  - ningún texto funcional < 11 px
  - foco visible al navegar con teclado
- [ ] **Step 4:** Corregir lo encontrado y repetir `npm test && npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** `fix(ui): ajustes de la revisión en navegador`
