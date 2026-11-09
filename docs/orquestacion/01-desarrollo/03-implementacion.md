# Implementación

Registro de lo implementado por historia de usuario.

## HU-01 Base del proyecto y lógica de cálculo

### Archivos tocados

- `package.json`, `package-lock.json`: proyecto React + Vite + TypeScript con scripts `dev`, `build`, `test`, `test:watch` y `preview`; Vitest como runner de pruebas.
- `tsconfig.json`: TypeScript estricto (`strict`, `noUnusedLocals`, `noUnusedParameters`), JSX moderno y resolución `bundler`.
- `vite.config.ts`: plugin de React y configuración de Vitest (`environment: node`, pruebas `src/**/*.test.ts`).
- `index.html`: punto de entrada con `lang="es"` y viewport responsive.
- `src/main.tsx`: montaje de React con `StrictMode`.
- `src/App.tsx`: pantalla base mínima (placeholder); no implementa todavía formulario ni panel.
- `src/estilos/global.css`: estilos base (fondo, tarjeta, tipografía y variables de color).
- `src/logica/tipos.ts`: tipos de dominio (`DiaSemana`, `EstadoClase`, `ConfiguracionMembresia`, `ClaseCalculada`, `ProgresoSemanal`, `ResumenMembresia`, `EstadosClases`).
- `src/logica/fechas.ts`: utilidades de fecha sin hora (parseo y formateo `YYYY-MM-DD`, suma de días, día de la semana, semana lunes–domingo, `hoyISO`).
- `src/logica/moneda.ts`: `formatearMoneda` con locale `es-CO`, sin decimales, prefijo `$` y `—` para valores nulos.
- `src/logica/membresia.ts`: núcleo de cálculo puro (sin React ni `localStorage`).
- `src/logica/index.ts`: barrel de exportaciones.
- `src/logica/membresia.test.ts`: 20 pruebas Vitest de la lógica.
- `.gitignore`: se agregó `dist/` y `*.local`.

### Decisiones tomadas

- **Módulo puro separado de la UI**: toda la lógica vive en `src/logica/` y recibe la fecha de hoy por parámetro (`{ hoy }`), con `hoyISO()` como valor por defecto. Así las pruebas son deterministas y HU-02 en adelante solo consume resultados.
- **Fechas como cadenas `YYYY-MM-DD`**: se construyen con componentes locales (`new Date(anio, mes - 1, dia)`) para evitar corrimientos de zona horaria. La comparación cronológica es comparación de cadenas ISO.
- **Semana = 7 días, mes = 4 semanas**: `semanas = meses × 4`; el periodo va desde `fechaInicio` hasta `fechaInicio + semanas×7 − 1` inclusive.
- **Costo vigente por clase** (`precio ÷ (N − faltas anteriores)`): se calcula recorriendo las clases en orden cronológico e incrementando el contador de faltas después de valorar cada clase. El costo de la próxima clase usa el total de faltas registradas.
- **Sin división por cero**: `calcularCosto` devuelve `null` cuando `N − faltas ≤ 0`; `formatearMoneda(null)` muestra `—`.
- **Agregados en un solo análisis**: `analizarMembresia(membresia, estados, { hoy })` devuelve clases con estado/costo y todos los totales (dinero perdido/aprovechado, conteos, rachas y progreso semanal), para que el panel y las listas de HU-03 a HU-05 no recalculen por su cuenta.
- **Rachas y progreso semanal ya incluidos**: la HU-01 pide explícitamente funciones de rachas y progreso semanal; se implementan ahora con las reglas de HU-05 (pendientes futuras ignoradas, falta o clase pasada sin registrar corta la racha; semana lunes–domingo). HU-05 solo tendrá que mostrarlas.
- **Estados desconocidos**: las fechas registradas que no pertenecen al calendario generado se ignoran al analizar; `pendiente` no se guarda (es ausencia de registro).
- **Redondeo solo al mostrar**: los cálculos conservan decimales; `formatearMoneda` redondea a pesos sin decimales (`$3.333`, `$3.404`).
- **UI mínima**: la pantalla base es un placeholder estilizado; el formulario de configuración y el panel corresponden a HU-02 y HU-04.

### Cómo verificarla

1. `npm install` — instala dependencias sin errores.
2. `npm test` — 20 pruebas en verde. Cubren:
   - 4 meses con lun/mié/vie → `N = 48` y costo inicial ≈ `3333,33`.
   - Tras 1 falta → `160000 ÷ 47 ≈ 3404,26`; tras 2 faltas → `160000 ÷ 46 ≈ 3478,26`.
   - Primera falta valorada a `160000 ÷ 48`, segunda a `160000 ÷ 47` y dinero perdido como suma de ambas.
   - Corrección falta → asistida y falta → pendiente recalculando todos los agregados.
   - `N − faltas = 0` devuelve `null` sin división por cero.
   - Primera y última clase dentro del periodo y solo en los días elegidos.
   - Rachas actual/mejor, corte por falta y por clase pasada sin registrar.
   - Progreso semanal lunes–domingo y caso fuera del periodo.
   - Formato de moneda `es-CO` (`$160.000`, `$3.333`, `—`).
3. `npm run build` — compila TypeScript y genera `dist/` sin errores.
4. `npm run dev` — servidor Vite en `http://localhost:5173/` mostrando la pantalla base.

Resultados de esta corrida: `npm test` → 20/20 pruebas pasaron; `npm run build` → OK; `npm run dev` → servidor iniciado en 476 ms.

## HU-02 Persistencia local y configuración de la membresía

### Archivos tocados

- `package.json`, `package-lock.json`: se agregaron como dependencias de desarrollo `jsdom`, `@testing-library/react`, `@testing-library/dom` y `@testing-library/user-event` para probar la interfaz.
- `vite.config.ts`: las pruebas incluidas ahora son `src/**/*.test.{ts,tsx}` (antes solo `.ts`).
- `src/logica/fechas.ts`: se agregaron `esFechaISOValida` (valida fechas reales `YYYY-MM-DD`) y `formatearFechaLarga` (fechas legibles en español para el panel).
- `src/logica/validacion.ts`: validación pura del formulario con los mensajes exactos, `tieneErrores` y `previsualizarMembresia` (total de clases y costo por clase).
- `src/logica/index.ts`: exporta el nuevo módulo de validación.
- `src/datos/documento.ts`: tipo `DocumentoApp`, clave única, versión 1, validación estructural (`esDocumentoValido`) y `crearDocumento` (filtra estados al editar).
- `src/datos/almacenamiento.ts`: lectura/guardado en `localStorage` con almacén inyectable y resultado explícito (`vacio` | `valido` | `invalido`); nunca lanza excepciones.
- `src/estado/ProveedorDatos.tsx`: contexto de datos con carga inicial, aviso de lectura, modo edición y `guardarConfiguracion`; queda listo para que HU-03 consuma el documento.
- `src/componentes/FormularioMembresia.tsx`: formulario de configuración/edición con validaciones, vista previa y estado de errores.
- `src/componentes/PanelMembresia.tsx`: panel base que muestra los datos guardados y el botón "Editar membresía"; HU-04 lo convertirá en el panel motivador.
- `src/App.tsx`: alterna entre formulario y panel según haya documento guardado o se esté editando.
- `src/estilos/global.css`: estilos de formulario, días, errores, aviso, vista previa, botones y datos del panel; layout usable desde 360 px.
- `src/logica/validacion.test.ts` (7 pruebas), `src/datos/almacenamiento.test.ts` (9 pruebas) y `src/App.test.tsx` (8 pruebas de integración con jsdom).

### Decisiones tomadas

- **Documento único versionado**: se guarda bajo la clave `seguimiento-gimnasio` el JSON `{ version: 1, membresia, estadosClases }`. `estadosClases` solo contiene fechas `YYYY-MM-DD` con `asistida` o `faltada`; `pendiente` es ausencia de registro.
- **Validación como lógica pura**: `validarMembresia` devuelve los mensajes exactos por campo. Precio y duración deben ser enteros (> 0 y 1–24 respectivamente); se exige al menos un día. La fecha vacía se normaliza a hoy al guardar, porque no tiene mensaje de error definido.
- **Vista previa en vivo**: usa `previsualizarMembresia` con la misma aritmética del dominio (`meses × 4 × días`) y `formatearMoneda`; con datos incompletos muestra `0` y `—`, sin bloquear.
- **Errores de lectura sin romper la app**: JSON corrupto, estructura inválida o versión distinta de 1 producen `{ estado: 'invalido' }` y la app muestra el formulario con el aviso exacto "No se pudieron leer los datos guardados". No se borra automáticamente el dato inválido: al guardar una configuración nueva se sobrescribe.
- **Edición conservadora**: `crearDocumento` cruza los estados previos con el calendario generado por la nueva configuración y conserva solo las fechas que siguen existiendo; las demás se descartan. Cancelar la edición no modifica nada.
- **Panel provisional**: HU-02 solo exige que al recargar se vea el panel con los datos guardados. El componente muestra precio, periodo, total de clases, costo de la próxima clase y conteos usando `analizarMembresia`; la presentación motivadora completa corresponde a HU-04.
- **Persistencia explícita**: se escribe en `localStorage` solo al pulsar "Guardar" (no hay autoguardado en esta historia). Si el navegador rechaza la escritura, se muestra "No se pudieron guardar los datos" y se permanece en el formulario.
- **Contexto reutilizable**: el estado vive en `ProveedorDatos` para que HU-03 pueda actualizar estados de clases y persistirlos sin rehacer la carga inicial.

### Cómo verificarla

1. `npm install` — instala dependencias sin errores.
2. `npm test` — **44/44 pruebas en verde**:
   - 20 de HU-01 (sin cambios).
   - 7 de validación: mensajes exactos, precio/duración inválidos, cero días, acumulación de errores, vista previa 48 clases y `$3.333`.
   - 9 de almacenamiento: ida y vuelta bajo una sola clave, documento versión 1, JSON corrupto, versión desconocida, estructuras inválidas y filtrado de estados al editar.
   - 8 de integración: formulario inicial con fecha de hoy, mensajes y no guardado, vista previa, guardado + panel + recarga, dos casos de datos inválidos, edición que conserva estados vigentes y cancelación sin cambios.
3. `npm run build` — compila TypeScript y genera `dist/` sin errores.
4. `npm run dev` — verificación manual en `http://localhost:5173/`:
   - Sin datos, completar precio `160000`, fecha `2026-11-02`, 4 meses y lun/mié/vie: la vista previa muestra "Total de clases: 48" y "Costo por clase: $3.333".
   - Pulsar "Guardar": aparece el panel. Recargar la página: sigue el panel, no el formulario.
   - En DevTools → Application → Local Storage debe existir la clave `seguimiento-gimnasio` con `version: 1`, `membresia` y `estadosClases`.
   - Cambiar el valor de la clave por texto inválido y recargar: aparece el formulario con el aviso "No se pudieron leer los datos guardados".
   - Con datos guardados, pulsar "Editar membresía", cambiar el precio y guardar: se conservan los estados de las fechas que siguen en el calendario.

Resultados de esta corrida: `npm test` → 44/44 pruebas pasaron; `npm run build` → OK (TypeScript sin errores y bundle generado).

## HU-03 Registro de asistencia

### Archivos tocados

- `src/logica/fechas.ts`: se agregaron `formatearFechaCorta` (ej. `2 nov 2026`) y `nombreDiaSemana` (ej. `Lunes`), ambas con `Intl` en `es-CO`.
- `src/datos/documento.ts`: nueva función pura `conEstadoClase(documento, fecha, estado)`; actualiza el mapa de estados sin mutar el documento original e ignora fechas ajenas al calendario.
- `src/estado/ProveedorDatos.tsx`: nueva acción `actualizarEstadoClase(fecha, estado)` que arma el documento nuevo, lo guarda en `localStorage` de inmediato y expone el aviso "No se pudieron guardar los datos" si el navegador rechaza la escritura.
- `src/componentes/ListaClases.tsx` (nuevo): lista cronológica de clases con fecha, día de la semana, costo vigente, indicador de estado y botones "Asistí", "Falté" y "Deshacer".
- `src/componentes/PanelMembresia.tsx`: incorpora la sección "Clases", recibe el aviso de guardado y delega los cambios de estado en el contexto.
- `src/App.tsx`: conecta `actualizarEstadoClase` y el aviso con el panel.
- `src/estilos/global.css`: estilos de la lista, badges por estado (`Asistida`, `Faltada`, `Sin registrar`, `Pendiente`), acciones compactas y botones deshabilitados; usable desde 360 px.
- `src/ListaClases.test.tsx` (nuevo): 5 pruebas de integración con jsdom.

### Decisiones tomadas

- **Persistencia inmediata**: cada clic en "Asistí", "Falté" o "Deshacer" reconstruye el documento con `conEstadoClase` y lo escribe en `localStorage` antes de actualizar la pantalla. Si la escritura falla, se conserva el estado anterior y se muestra un aviso con `role="alert"`.
- **`pendiente` no se guarda**: "Deshacer" elimina la clave de la fecha del mapa `estadosClases`, igual que la regla de HU-02 de que `pendiente` es ausencia de registro.
- **Clases futuras**: los botones "Asistí" y "Falté" se muestran siempre, pero quedan deshabilitados cuando `clase.esFutura` (fecha > hoy). "Deshacer" solo aparece en clases marcadas de hoy o pasadas.
- **Indicadores**: `Asistida`, `Faltada`, `Sin registrar` (pendiente de hoy o pasada) y `Pendiente` (pendiente futura). Cada fila también cambia el color de su borde izquierdo para reforzar el estado.
- **Orden y costo**: la lista usa directamente `resumen.clases` de `analizarMembresia`, que ya viene en orden cronológico con el costo vigente calculado; al marcar una falta se ve al instante cómo sube el costo de las clases siguientes.
- **Ubicación**: por ahora la lista vive debajo del resumen en la misma pantalla del panel. La navegación por pestañas entre Panel, Clases, Calendario y Configuración corresponde a HU-07.
- **Accesibilidad**: cada fila es un `listitem` con nombre accesible "Clase del …", los botones exponen `aria-pressed` según el estado actual y los avisos usan `role="alert"`.

### Cómo verificarla

1. `npm test` — **49/49 pruebas en verde**:
   - 44 previas de HU-01 y HU-02 (sin cambios).
   - 5 nuevas de HU-03: orden, fecha/día/estado/costo; botones habilitados solo para hoy y pasado; guardado inmediato y supervivencia a recargar; cambio de estado y "Deshacer" con recálculo del costo siguiente; clases futuras que no registran nada.
2. `npm run build` — compila TypeScript y genera `dist/` sin errores.
3. `npm run dev` — verificación manual en `http://localhost:5173/`:
   - Con una membresía configurada, la sección "Clases" lista las fechas en orden; las pasadas sin marcar muestran "Sin registrar" y las futuras "Pendiente".
   - Pulsar "Asistí" o "Falté" en una clase de hoy o pasada: el badge cambia y en DevTools → Application → Local Storage la clave `seguimiento-gimnasio` incorpora (o cambia) la fecha en `estadosClases`.
   - Recargar la página: los estados se mantienen.
   - Marcar "Falté" y comprobar que el costo de la clase siguiente sube (ej. con 8 clases y $80.000: de `$10.000` a `$11.429`).
   - Pulsar el otro botón: el estado se corrige. Pulsar "Deshacer": vuelve a "Sin registrar" y la fecha desaparece de `estadosClases`.
   - En una clase futura, "Asistí" y "Falté" están deshabilitados y no guardan nada.

Resultados de esta corrida: `npm test` → 49/49 pruebas pasaron; `npm run build` → OK (TypeScript sin errores y bundle generado).

## HU-04 Panel principal motivador

### Archivos tocados

- `src/logica/panel.ts` (nuevo): lógica pura del panel con `calcularAumentoCosto` (diferencia y porcentaje respecto al costo inicial, texto `+$71 (+2,1%)` o `Sin cambios`), `formatearPorcentaje` (coma decimal y un decimal), `porcentajeAsistencia`, `membresiaCompletada` y `mensajeMotivacional` (devuelve `{ tono, texto }` con la prioridad de la historia).
- `src/logica/index.ts`: exporta el nuevo módulo `panel`.
- `src/componentes/PanelMembresia.tsx`: reescrito como panel motivador: mensaje del estado, costo de la próxima clase destacado con su aumento, dinero perdido/aprovechado, barra de progreso con "X de N clases", conteos y la lista de clases de HU-03 (sin cambios en su comportamiento).
- `src/estilos/global.css`: estilos para el mensaje motivador (variantes por tono), tarjeta destacada del costo, bloques de dinero (rojo para perdido, verde para aprovechado), barra de progreso y layout usable desde 360 px.
- `src/logica/panel.test.ts` (nuevo): 11 pruebas unitarias de aumentos, porcentaje y prioridad de mensajes.
- `src/PanelMembresia.test.tsx` (nuevo): 4 pruebas de integración con jsdom del panel completo.

### Decisiones tomadas

- **Mensaje en lógica pura**: `mensajeMotivacional` recibe el `ResumenMembresia` ya analizado y aplica la prioridad pedida: (1) completada, (2) 0 faltas, (3) última clase registrada faltada, (4) mensaje de pérdidas. Se devuelve también el tono (`completada` | `perfecto` | `alerta` | `neutral`) para pintarlo distinto sin duplicar reglas en la UI.
- **Membresía completada**: se exige `pendientes === 0` y que ninguna clase sea futura, tal como "todas las clases con fecha pasada y ninguna pendiente". Así una fecha futura marcada por un import no da la membresía por terminada.
- **Aumento respecto al inicio**: se calcula sobre los valores sin redondear (`costoProximaClase − costoInicial`) y el porcentaje es relativo al costo inicial. El redondeo es solo de presentación: pesos sin decimales (reutiliza `formatearMoneda`) y porcentaje con un decimal y coma (`2,1%`). Sin faltas el texto es exactamente `Sin cambios`.
- **Conteos y barra**: se reutiliza `analizarMembresia`; "restantes" = clases `pendiente`. La barra usa `asistidas / N` y muestra "X de N clases" y el porcentaje entero; `aria-valuenow` expone el mismo valor para accesibilidad.
- **Sin recálculos en la UI**: el panel no hace cuentas propias; todo sale del resumen y del módulo `panel`, y al marcar asistencia en la lista el contexto actualiza el documento y el panel se vuelve a renderizar al instante, sin recargar.
- **Lista de clases intacta**: se mantiene la sección de HU-03 dentro del panel, de modo que marcar "Asistí"/"Falté" sigue funcionando y los números cambian inmediatamente.

### Cómo verificarla

1. `npm test` — **64/64 pruebas en verde**:
   - 49 previas de HU-01 a HU-03 (sin cambios).
   - 11 unitarias de panel: `Sin cambios` sin faltas; `+$71 (+2,1%)` con una falta; `+$145 (+4,3%)` con dos; formato de porcentaje con coma; porcentaje de asistencia; prioridad de los cuatro mensajes (incluida membresía completada con 0 faltas y membresía completada por encima de "vas perfecto"); costo nulo sin variación.
   - 4 de integración: ejemplo 160000 con 0 faltas (`$3.333`, "Sin cambios", `$0` perdido/aprovechado, "0 de 48 clases"); una falta (`$3.404`, `+$71 (+2,1%)`, `$3.333` perdidos y mensaje "Faltar te costó…"); actualización inmediata al pulsar "Falté"/"Asistí" sin recargar (incluye mensaje de pérdidas); membresía completada ("3 de 4 clases", barra al 75 % y 0 restantes).
2. `npm run build` — compila TypeScript y genera `dist/` sin errores.
3. `npm run dev` — verificación manual en `http://localhost:5173/`:
   - Con 160000, 4 meses y lun/mié/vie sin faltas: el panel muestra `$3.333`, "Sin cambios", "0 de 48 clases" y "¡Vas perfecto!…".
   - Pulsar "Falté" en una clase pasada: al instante el costo pasa a `$3.404`, aparece `+$71 (+2,1%)`, "Dinero perdido" muestra `$3.333` en rojo y el mensaje "Faltar te costó $3.333. La próxima clase ya vale $3.404: ¡ve hoy!".
   - Pulsar "Asistí" en esa clase: todo vuelve a `$3.333` y "Sin cambios"; "Dinero aprovechado" se pinta en verde.
   - Marcar todas las clases de una membresía ya terminada: aparece "¡Membresía completada! Asististe a X de N clases." y la barra llega al 100 %.

Resultados de esta corrida: `npm test` → 64/64 pruebas pasaron; `npm run build` → OK (TypeScript sin errores y bundle generado).

## HU-05 Racha de asistencia y meta semanal

### Archivos tocados

- `src/logica/membresia.ts`: se ajustó `rachaActual` para ignorar también la clase pendiente de **hoy** (no solo las futuras) al contar desde la clase registrada más reciente; una clase pasada sin registrar sigue cortando la racha.
- `src/logica/panel.ts`: nuevos helpers de presentación `textoMetaSemanal` (`X/Y clases` o "Sin clases programadas esta semana"), `avisoMetaSemanal` ("¡Meta semanal cumplida!" / "¡Te falta 1 clase para cumplir tu meta semanal!") y `describirRacha` ("1 clase consecutiva", "N clases consecutivas", "Sin clases consecutivas").
- `src/componentes/Constancia.tsx` (nuevo): tarjetas de racha actual, mejor racha y meta semanal con el rango de la semana (lunes–domingo) y el aviso correspondiente.
- `src/componentes/PanelMembresia.tsx`: incorpora `<Constancia resumen={resumen} />` debajo de la barra de progreso; se recalcula al marcar clases, igual que el resto del panel.
- `src/estilos/global.css`: estilos de las tarjetas de constancia (grid responsive desde 360 px) y de los avisos semanales (verde para meta cumplida, amarillo para "falta 1").
- `src/logica/panel.test.ts`: 8 pruebas nuevas de meta semanal y descripción de rachas.
- `src/logica/membresia.test.ts`: 2 pruebas nuevas de racha (última registrada faltada → 0; hoy pendiente ignorada y corte por clase pasada sin registrar).
- `src/Constancia.test.tsx` (nuevo): 3 pruebas de integración con jsdom de las tarjetas y avisos.

### Decisiones tomadas

- **Reutilizar el análisis existente**: `analizarMembresia` ya devolvía `rachaActual`, `mejorRacha` y `progresoSemanal` desde HU-01. HU-05 no recalcula en la UI: solo agrega helpers de texto y una tarjeta que consume el mismo `ResumenMembresia`.
- **Racha desde la clase registrada más reciente**: se ignoran las clases `pendiente` de hoy en adelante. Si el usuario todavía no marcó la clase de hoy, no se le castiga con racha 0; en cambio, una clase de un día pasado sin registrar sí corta la racha, tal como pide el criterio.
- **Meta semanal lunes–domingo**: `X` = asistidas en la semana actual, `Y` = clases programadas en esa semana. `pendientesPorVenir` cuenta solo las pendientes con fecha ≥ hoy, de modo que el aviso "¡Te falta 1 clase…!" únicamente aparece cuando esa clase todavía se puede asistir.
- **Avisos**: "¡Meta semanal cumplida!" solo se muestra si la semana tiene al menos una clase programada (`Y > 0`) y `X = Y`; fuera del periodo de la membresía no hay aviso y la tarjeta dice "Sin clases programadas esta semana".
- **Sin `role="status"` en el aviso semanal**: el panel ya usa `role="status"` para el mensaje motivacional de HU-04; se evitó duplicar el rol para no romper la lectura accesible ni las pruebas existentes.
- **Rango visible**: la tarjeta semanal muestra "Semana del 9 nov 2026 al 15 nov 2026" usando `formatearFechaCorta`; fuera del periodo se indica que hoy está fuera de la membresía.

### Cómo verificarla

1. `npm test` — **77/77 pruebas en verde**:
   - 64 previas de HU-01 a HU-04 (sin cambios de comportamiento) y 13 nuevas: 8 de meta semanal, 2 de racha y 3 de integración.
   - Racha actual con hoy pendiente, con falta como última registrada y corte por clase pasada sin registrar.
   - Meta semanal: `2/3 clases`, fuera del periodo, meta cumplida, "falta 1" con pendiente por venir, sin aviso si la clase ya pasó o faltan 2.
   - Integración: tarjetas con racha/meta según los datos guardados; "¡Meta semanal cumplida!" con la semana completa; "Sin clases programadas esta semana" fuera del periodo.
2. `npm run build` — compila TypeScript y genera `dist/` sin errores.
3. `npm run dev` — verificación manual en `http://localhost:5173/`:
   - Con la membresía del ejemplo (160000, 4 meses, lun/mié/vie), debajo de la barra de progreso aparecen "Racha actual", "Mejor racha" y "Meta semanal" con `X/Y clases` de la semana actual.
   - Marcar "Asistí" en la clase de hoy y en la anterior: las rachas y la meta semanal cambian al instante, sin recargar.
   - En una semana con 2 de 3 clases asistidas y la tercera pendiente por venir: aparece "¡Te falta 1 clase para cumplir tu meta semanal!".
   - Al completar las tres: aparece "¡Meta semanal cumplida!".
   - Configurar una membresía que ya terminó: la tarjeta muestra "Sin clases programadas esta semana".

Resultados de esta corrida: `npm test` → 77/77 pruebas pasaron; `npm run build` → OK (TypeScript sin errores y bundle generado).

## HU-06 Calendario mensual

### Archivos tocados

- `src/logica/calendario.ts` (nuevo): lógica pura del calendario con `mesesEntre` / `mesesDeMembresia` (meses que tocan el periodo), `indiceMesInicial` (mes actual o el de inicio si hoy está fuera), `desplazarIndiceMes` (navegación limitada), `crearCuadriculaMes` (semanas de lunes a domingo con celdas nulas), `formatearMes` (`noviembre 2026`), `estadoCalendario` (asistida / faltada / pendiente futura / pasada sin registrar) y `siguienteEstadoCalendario`.
- `src/logica/index.ts`: exporta el nuevo módulo `calendario`.
- `src/componentes/CalendarioMensual.tsx` (nuevo): cuadrícula mensual con botones "Anterior"/"Siguiente", título en español, colores por estado, resaltado del día de hoy y leyenda de los cuatro estados. Los días de clase de hoy o pasados son botones; los futuros quedan deshabilitados.
- `src/componentes/PanelMembresia.tsx`: calcula `hoy` una sola vez, lo pasa a `analizarMembresia` y al calendario, e incorpora `<CalendarioMensual />` debajo de las tarjetas de constancia. Los cambios usan el mismo `onCambiarEstado` de HU-03.
- `src/estilos/global.css`: estilos de la sección, cuadrícula de 7 columnas, colores de estado, borde del día actual, leyenda y ajustes para pantallas de 360 px.
- `src/logica/calendario.test.ts` (nuevo): 10 pruebas unitarias.
- `src/Calendario.test.tsx` (nuevo): 7 pruebas de integración con jsdom.

### Decisiones tomadas

- **Lógica pura separada**: los límites de navegación, la cuadrícula y el recorrido de estados se calculan en `src/logica/calendario.ts`; el componente solo pinta y delega el guardado en el contexto existente.
- **Mes inicial**: si `hoy` está dentro de `[fechaInicio, fechaFin]` el calendario abre en el mes actual; si está antes o después, abre en el mes de `fechaInicio`, tal como pide la historia.
- **Navegación acotada**: la lista de meses va del mes de inicio al mes de fin de la membresía y el índice se recorta en los extremos; "Anterior"/"Siguiente" quedan deshabilitados en el primero y el último.
- **Cuadrícula lunes–domingo**: se muestran solo los días del mes; las celdas de relleno son espacios neutros y no cuentan como días sin clase.
- **Recorrido al pulsar**: `asistida → faltada → pendiente → asistida`. Se eligió que una clase pendiente pase primero a asistida para completar el ciclo pedido; una falta se deshace en un segundo clic volviendo a pendiente. El estado `pendiente` no se guarda (se elimina la clave del mapa), igual que en HU-03.
- **Colores y hoy**: asistida verde, faltada rojo, pendiente futura azul claro/grisáceo, pasada sin registrar amarillo. Una clase pendiente de hoy se considera "sin registrar" (amarillo). El borde resaltado (`calendario-hoy`) se aplica a cualquier celda de la fecha actual, tenga clase o no.
- **Sin `listitem` en la leyenda**: la leyenda usa `span` en lugar de `ul`/`li` para no alterar las pruebas y la semántica existentes, que cuentan los `listitem` de la lista de clases de HU-03.
- **Accesibilidad y pruebas**: cada día de clase es un `button` con `aria-label` legible y atributo `data-fecha`; los días sin clase son `span`. Los botones futuros están `disabled`, por lo que no guardan nada.

### Cómo verificarla

1. `npm test` — **94/94 pruebas en verde**:
   - 77 previas de HU-01 a HU-05 (sin cambios de comportamiento) y 17 nuevas.
   - 10 unitarias de calendario: títulos `noviembre 2026`/`enero 2027`, mes de una fecha, meses del periodo (incluido cambio de año), mes inicial dentro/fuera del periodo, límites de navegación, cuadrícula de noviembre de 2026 (empieza domingo), febrero de 2027 (empieza lunes), los cuatro estados visuales y el ciclo `asistida → faltada → pendiente → asistida`.
   - 7 de integración: cuadrícula de 42 celdas con encabezados lun–dom, los cuatro colores, día neutro, resaltado de hoy y leyenda; botones habilitados solo hasta hoy; recorrido completo de estados; navegación octubre–diciembre con extremos deshabilitados; apertura en el mes de inicio si hoy está fuera; guardado en `localStorage` y actualización del panel al pulsar un día; día de hoy resaltado en la app.
2. `npm run build` — compila TypeScript y genera `dist/` sin errores.
3. `npm run dev` — verificación manual en `http://localhost:5173/`:
   - Con una membresía configurada, debajo de las tarjetas de constancia aparece "Calendario" con la cuadrícula del mes actual y el título en español (ej. "noviembre 2026").
   - "Anterior" y "Siguiente" recorren solo los meses de la membresía y se deshabilitan en los extremos.
   - Los días con clase se ven verdes (asistida), rojos (faltada), azules (pendiente futura) o amarillos (pasada sin registrar); los días sin clase quedan neutros y el día de hoy tiene borde resaltado.
   - Pulsar un día de clase de hoy o del pasado recorre asistida → faltada → pendiente; el cambio se ve al instante en el panel y en DevTools → Application → Local Storage queda actualizado `estadosClases`.
   - Una clase futura no se puede pulsar (botón deshabilitado).
   - La leyenda lista los cuatro estados y la cuadrícula se ve completa sin scroll horizontal a 360 px.

Resultados de esta corrida: `npm test` → 94/94 pruebas pasaron; `npm run build` → OK (TypeScript sin errores y bundle generado).

## HU-07 Respaldo, reinicio y pulido

### Archivos tocados

- `src/datos/transferencia.ts` (nuevo): `NOMBRE_ARCHIVO_RESPALDO` (`seguimiento-gimnasio.json`), `generarRespaldo` (documento serializado), `parsearDocumentoImportado` (validación con `esDocumentoValido`), `descargarEnNavegador` (Blob + enlace temporal) y `exportarDocumento` con descargador inyectable para pruebas.
- `src/datos/almacenamiento.ts`: nueva función `borrarDocumento` (elimina la clave única y devuelve `false` si el navegador no lo permite).
- `src/estado/ProveedorDatos.tsx`: acciones `importarDocumento` (devuelve `'ok' | 'invalido' | 'error'`) y `reiniciarMembresia`; tipo exportado `ResultadoImportacionApp` y aviso "No se pudieron borrar los datos".
- `src/componentes/RespaldoMembresia.tsx` (nuevo): botones "Exportar", "Importar" (input de archivo `.json` accesible) y "Reiniciar membresía" con confirmación, más los avisos de resultado.
- `src/componentes/Navegacion.tsx` (nuevo): barra de secciones Panel · Clases · Calendario · Configuración con `aria-current="page"`.
- `src/componentes/PanelMembresia.tsx`: navegación, ids de sección (`panel`, `clases`, `calendario`, `configuracion`), sección "Configuración" con resumen, "Editar membresía", respaldo y reinicio; el calendario se remonta al cambiar de membresía.
- `src/componentes/CalendarioMensual.tsx`: `id="calendario"` para la navegación por secciones.
- `src/App.tsx`: conecta `importarDocumento` y `reiniciarMembresia` del contexto con el panel.
- `src/estilos/global.css`: navegación pegajosa (2×2 en pantallas de 360 px), estilos de la sección de configuración, bloque de respaldo, botón de peligro, aviso de éxito e input de archivo visualmente oculto pero accesible.
- `src/datos/transferencia.test.ts` (nuevo, 5 pruebas), `src/datos/almacenamiento.test.ts` (+1 prueba de borrado) y `src/RespaldoMembresia.test.tsx` (nuevo, 8 pruebas de integración con jsdom).

### Decisiones tomadas

- **Exportación con el mismo documento**: el respaldo contiene `version: 1`, `membresia` y `estadosClases`, es decir, exactamente la estructura guardada en `localStorage`; se serializa con sangría para que sea legible. La descarga usa un `Blob` y un enlace temporal con `download="seguimiento-gimnasio.json"` y revoca la URL al terminar. La generación del contenido es pura y la descarga es inyectable, de modo que las pruebas no dependen de APIs de descarga reales.
- **Importación validada antes de tocar nada**: se reutiliza `esDocumentoValido` (versión 1, precio entero positivo, fecha real, 1–24 meses, días válidos y estados `asistida`/`faltada`). Un JSON corrupto, otra versión o una estructura incorrecta devuelven `'invalido'`, muestran exactamente "Archivo inválido" y no modifican el documento actual. Si el navegador rechaza la escritura se muestra "No se pudieron guardar los datos".
- **Reinicio con confirmación**: se usa `window.confirm('Se borrarán todos los datos. ¿Continuar?')`. Al aceptar se elimina la clave de `localStorage`, el contexto queda sin documento y la app vuelve al formulario de configuración; al cancelar no se ejecuta ninguna acción.
- **Navegación por secciones, no por montaje condicional**: Panel, Clases, Calendario y Configuración conviven en la misma página y la barra de pestañas desplaza hasta la sección elegida (`scrollIntoView`) y marca la activa. Se eligió así porque mantiene visibles y operativas todas las vistas anteriores (lista y calendario actualizándose en vivo) y encaja con la opción "pestañas o secciones" de la historia. En jsdom, donde no hay `scrollIntoView`, la navegación no lanza.
- **Configuración al final de la página**: reúne el resumen de la membresía (duración, días, inicio y fin), el botón existente "Editar membresía" y el bloque de respaldo/reinicio. No duplica las etiquetas de conteos del panel para no romper sus pruebas.
- **Remontar el calendario al importar**: la clave de `CalendarioMensual` depende de fecha de inicio, meses y días, así un respaldo con otro periodo abre en el mes correcto en vez de conservar el índice del anterior.
- **Responsive**: en pantallas de hasta 420 px la navegación pasa a una cuadrícula 2×2 y la tarjeta conserva el ancho completo con el padding reducido ya existente; ningún elemento nuevo fuerza ancho mínimo, por lo que no hay scroll horizontal a 360 px.
- **Mensajes adicionales**: además de los exigidos, se muestran "Respaldo descargado." y "Datos importados correctamente" como confirmación (roles `status`), y los errores usan `role="alert"`.

### Cómo verificarla

1. `npm test` — **108/108 pruebas en verde**:
   - 94 previas de HU-01 a HU-06 (sin cambios de comportamiento) y 14 nuevas.
   - 5 unitarias de transferencia: nombre `seguimiento-gimnasio.json` y contenido igual al documento; entrega al descargador inyectado; aceptación de un documento versión 1; rechazo de JSON corrupto, versión distinta y estructuras incorrectas.
   - 1 de almacenamiento: `borrarDocumento` deja el almacén vacío y devuelve `false` sin almacén.
   - 8 de integración: descarga con el nombre y contenido guardados (y `revokeObjectURL`); importación válida que reemplaza los datos, refresca el panel (`$7.143` tras la falta importada) y persiste al recargar; "Archivo inválido" con versión 2 y con JSON corrupto sin tocar los datos; cancelar el reinicio conserva todo; confirmar borra y vuelve al formulario; las cuatro secciones existen y la pestaña activa cambia con `aria-current`.
2. `npm run build` — `tsc --noEmit` y `vite build` sin errores.
3. `npm run dev` — verificación manual en `http://localhost:5173/`:
   - Con datos guardados, pulsar "Exportar" en Configuración: se descarga `seguimiento-gimnasio.json`; al abrirlo debe tener `version: 1`, `membresia` y `estadosClases` idénticos a los de DevTools → Application → Local Storage.
   - Pulsar "Importar", elegir ese archivo: aparece "Datos importados correctamente", el panel se refresca y los datos siguen al recargar.
   - Importar un archivo alterado (por ejemplo `version: 2` o texto roto): aparece "Archivo inválido" y no cambia nada.
   - Pulsar "Reiniciar membresía": el aviso "Se borrarán todos los datos. ¿Continuar?" aparece; al cancelar no pasa nada y al aceptar vuelve el formulario y la clave desaparece de Local Storage.
   - Navegar con Panel · Clases · Calendario · Configuración: la vista se desplaza a cada sección y la pestaña elegida queda resaltada.
   - Reducir la ventana a 360 px: la navegación queda en 2×2 y no aparece scroll horizontal; en escritorio la tarjeta se mantiene centrada.

Resultados de esta corrida: `npm test` → 108/108 pruebas pasaron; `npm run build` → OK (TypeScript sin errores y bundle generado).

