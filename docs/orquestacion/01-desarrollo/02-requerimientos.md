# Requerimientos: Seguimiento de gimnasio

Proyecto nuevo (sin código previo). Stack: React + Vite + TypeScript, estado con hooks/contexto, `localStorage`, CSS plano, Vitest. Las historias van de la base hacia arriba; implementar en orden.

## Definiciones comunes (aplican a todas las HU)

- **Semana**: 7 días. **Mes**: 4 semanas. `semanas = meses × 4`.
- **Días de gimnasio**: subconjunto no vacío de los días de la semana (0=domingo … 6=sábado). `clasesPorSemana` = cantidad de días elegidos.
- **Clase programada**: cada fecha dentro de `[fechaInicio, fechaInicio + semanas×7 − 1 días]` cuyo día de la semana está entre los elegidos. `N` = total de clases programadas = `semanas × clasesPorSemana`.
- **Estado de una clase**: `pendiente` (por defecto), `asistida` o `faltada`.
- **Costo vigente de una clase** = `precio ÷ (N − faltasPrevias)`, donde `faltasPrevias` = cantidad de clases `faltadas` con fecha estrictamente anterior a esa clase. Se calcula siempre recorriendo las clases en orden cronológico (no depende del orden en que se marcaron).
- **Costo de la próxima clase** = `precio ÷ (N − totalFaltas)`, con `totalFaltas` = todas las faltas registradas. Si `N − totalFaltas = 0`, se muestra "—".
- **Dinero perdido** = suma del costo vigente de cada clase `faltada`. **Dinero aprovechado** = suma del costo vigente de cada clase `asistida`.
- **Formato de moneda**: pesos sin decimales, separador de miles (ej. `$160.000`, locale `es-CO`); los valores se redondean solo al mostrarlos.
- **Fecha de hoy**: se obtiene de una función inyectable (`hoy()`) para poder probar.

---

## HU-01 Base del proyecto y lógica de cálculo

Como desarrollador quiero un proyecto React+Vite+TS con módulos de cálculo puros y probados para que el resto de la app se apoye en lógica confiable.

**Criterios de aceptación**
- [ ] `npm install`, `npm run dev`, `npm run build` y `npm test` funcionan sin errores.
- [ ] Existe un módulo de lógica pura (sin React ni `localStorage`) con funciones para: generar clases programadas, costo vigente por clase, costo de la próxima clase, dinero perdido/aprovechado, conteos (asistidas, faltadas, pendientes), rachas y progreso semanal.
- [ ] Prueba Vitest: precio 160000, 4 meses, lun/mié/vie → `N = 48` y costo inicial ≈ 3333,33.
- [ ] Prueba: tras 1 falta el costo de la próxima clase ≈ 3404,26 (160000 ÷ 47); tras 2 faltas ≈ 3478,26 (160000 ÷ 46).
- [ ] Prueba: la primera clase marcada como falta vale 160000÷48 y la siguiente falta 160000÷47; el dinero perdido es la suma de ambos.
- [ ] Prueba: cambiar una falta a asistida o a pendiente recalcula todo (corregir funciona).
- [ ] Prueba: con `N − faltas = 0` no hay división por cero (devuelve `null`).
- [ ] Prueba: la primera y la última clase generadas caen dentro de `[fechaInicio, fechaInicio + semanas×7 − 1]` y solo en los días elegidos.

## HU-02 Persistencia local y configuración de la membresía

Como usuario quiero ingresar los datos de mi membresía y que se guarden en el navegador para no perderlos al cerrarlo.

**Criterios de aceptación**
- [ ] Al abrir la app sin datos guardados se muestra un formulario de configuración con: precio total (entero > 0), fecha de inicio (por defecto hoy), duración en meses (entero 1–24) y selección de días de la semana (casillas lun–dom, mínimo 1).
- [ ] Validaciones con mensajes exactos: "El precio debe ser mayor a 0", "La duración debe ser entre 1 y 24 meses", "Elige al menos un día de la semana". No se guarda si hay errores.
- [ ] Debajo del formulario se muestra una vista previa: "Total de clases: N" y "Costo por clase: $X".
- [ ] Al guardar, los datos se escriben en `localStorage` bajo una única clave como un documento JSON con campo `version: 1`, la membresía y el mapa de estados de clases (fecha `YYYY-MM-DD` → `asistida` | `faltada`).
- [ ] Al recargar la página la app muestra el panel con los datos guardados (no el formulario).
- [ ] Si el JSON guardado está corrupto o con versión desconocida, la app no se rompe: muestra el formulario de configuración y un aviso "No se pudieron leer los datos guardados".
- [ ] Existe una opción "Editar membresía" que permite cambiar los datos conservando los estados ya registrados de las fechas que sigan existiendo en el nuevo calendario.

## HU-03 Registro de asistencia

Como usuario quiero marcar cada clase como asistí o falté, y poder corregirla, para llevar mi historial real.

**Criterios de aceptación**
- [ ] Hay una lista de clases (ordenada por fecha) con fecha, día de la semana, estado y el costo vigente de esa clase.
- [ ] Cada clase con fecha ≤ hoy tiene botones "Asistí" y "Falté"; se puede marcar el día de hoy y días pasados.
- [ ] Las clases con fecha futura no se pueden marcar (botones deshabilitados).
- [ ] Marcar una clase ya marcada con el otro estado la cambia; existe un botón "Deshacer" que la devuelve a `pendiente`.
- [ ] Cada cambio se guarda en `localStorage` de inmediato y sobrevive a recargar.
- [ ] Un indicador distingue las clases pasadas aún sin marcar ("Sin registrar").
- [ ] Lo que ya funcionaba (configuración y persistencia de HU-02) sigue funcionando.

## HU-04 Panel principal motivador

Como usuario quiero ver de un vistazo cuánto me cuesta cada clase y cuánto he perdido para motivarme a ir.

**Criterios de aceptación**
- [ ] El panel muestra: costo de la próxima clase, y cuánto subió respecto al inicial (diferencia en pesos y en %; ej. "+$71 (+2,1%)"; "Sin cambios" si no hay faltas).
- [ ] Muestra dinero perdido (en rojo), dinero aprovechado (en verde), y conteos de asistidas, faltadas y restantes (restantes = clases `pendiente`).
- [ ] Barra de progreso: porcentaje de clases asistidas sobre `N`, con texto "X de N clases".
- [ ] Mensaje motivacional (texto fijo por estado), con esta prioridad: (1) membresía terminada (todas las clases con fecha pasada y ninguna pendiente): "¡Membresía completada! Asististe a X de N clases."; (2) 0 faltas: "¡Vas perfecto! Cada clase te cuesta lo mínimo."; (3) última clase registrada fue falta: "Faltar te costó $X. La próxima clase ya vale $Y: ¡ve hoy!" (X = dinero de esa falta, Y = costo próxima clase); (4) en otro caso: "Llevas $P perdidos. Cada clase a la que vas lo compensa."
- [ ] Con los datos del ejemplo (160000, 48 clases) y 0 faltas el panel muestra costo próxima clase `$3.333`; con 1 falta `$3.404` y dinero perdido `$3.333`.
- [ ] Los números cambian inmediatamente al marcar asistencia en HU-03 sin recargar.

## HU-05 Racha de asistencia y meta semanal

Como usuario quiero ver mi racha y mi avance semanal para mantener la constancia.

**Criterios de aceptación**
- [ ] **Racha actual** = cantidad de clases `asistida` consecutivas contando hacia atrás desde la clase registrada más reciente (clases `pendiente` futuras se ignoran; una `faltada` o una clase pasada sin registrar corta la racha).
- [ ] **Mejor racha** = mayor secuencia de clases `asistida` consecutivas en todo el historial (en orden cronológico de clases).
- [ ] **Meta semanal**: la semana en curso va de lunes a domingo; se muestra "X/Y clases" donde X = asistidas en esa semana e Y = clases programadas en esa semana. Si hoy está fuera del periodo de la membresía, la tarjeta dice "Sin clases programadas esta semana".
- [ ] Aviso "¡Te falta 1 clase para cumplir tu meta semanal!" cuando faltan exactamente 1 clase y quedan clases pendientes con fecha ≥ hoy en la semana; "¡Meta semanal cumplida!" cuando X = Y.
- [ ] Pruebas Vitest para racha actual, mejor racha (incluyendo cortes por falta) y progreso semanal.
- [ ] Lo anterior (HU-01 a HU-04) sigue funcionando.

## HU-06 Calendario mensual

Como usuario quiero ver un calendario con mis días asistidos, faltados y pendientes para visualizar mi constancia.

**Criterios de aceptación**
- [ ] Vista de un mes en cuadrícula de 7 columnas (lun–dom) con botones "anterior" y "siguiente" para navegar; se abre en el mes actual (o el de inicio de la membresía si hoy está fuera del periodo). La navegación se limita a los meses que tocan el periodo de la membresía.
- [ ] Colores por día de clase: asistida = verde, faltada = rojo, pendiente futura = gris/azul claro, pasada sin registrar = amarillo. Los días sin clase se ven neutros; el día de hoy tiene borde resaltado.
- [ ] Incluye una leyenda con los cuatro estados.
- [ ] Hacer clic en un día de clase con fecha ≤ hoy alterna su estado entre asistida → faltada → pendiente (mismo efecto que HU-03 y se guarda).
- [ ] El título muestra el mes y el año en español (ej. "noviembre 2026").

## HU-07 Respaldo, reinicio y pulido

Como usuario quiero exportar/importar mis datos y reiniciar la membresía para no perder mi historial y poder empezar de nuevo.

**Criterios de aceptación**
- [ ] Botón "Exportar" descarga un archivo `seguimiento-gimnasio.json` con el mismo documento guardado en `localStorage`.
- [ ] Botón "Importar" acepta un archivo `.json`; si es válido (versión 1 y estructura correcta) reemplaza los datos y refresca el panel; si no, muestra "Archivo inválido" y no cambia nada.
- [ ] Botón "Reiniciar membresía" pide confirmación ("Se borrarán todos los datos. ¿Continuar?"); al aceptar borra el documento y vuelve al formulario de configuración; al cancelar no cambia nada.
- [ ] La interfaz es usable en pantallas de 360 px de ancho (sin scroll horizontal) y en escritorio.
- [ ] Todos los textos de la interfaz están en español; la navegación entre Panel, Clases (lista), Calendario y Configuración funciona (pestañas o secciones).
- [ ] `npm run build` y `npm test` pasan y todas las funciones previas siguen funcionando.

---

## CU-01 Configurar la membresía por primera vez

- **Actor**: usuario.
- **Precondiciones**: no hay datos guardados.
- **Flujo principal**:
  1. El usuario abre la app y ve el formulario de configuración.
  2. Ingresa precio 160000, fecha de inicio, 4 meses y marca lun/mié/vie.
  3. Ve la vista previa "Total de clases: 48" y "Costo por clase: $3.333".
  4. Pulsa "Guardar".
  5. La app guarda en `localStorage` y muestra el panel principal.
- **Flujos alternos**:
  - 2a. Deja el precio en 0 o vacío: aparece "El precio debe ser mayor a 0" y no se guarda.
  - 2b. No marca ningún día: aparece "Elige al menos un día de la semana".

## CU-02 Registrar una falta y ver el nuevo costo

- **Actor**: usuario.
- **Precondiciones**: membresía configurada; existe una clase con fecha ≤ hoy.
- **Flujo principal**:
  1. El usuario abre la lista de clases.
  2. Pulsa "Falté" en una clase de hoy o pasada.
  3. La app guarda el estado y recalcula.
  4. En el panel ve el costo de la próxima clase aumentado, el dinero perdido y el mensaje "Faltar te costó $X…".
- **Flujos alternos**:
  - 2a. Se equivocó: pulsa "Asistí" o "Deshacer" y todo se recalcula.
  - 2b. La clase es futura: los botones están deshabilitados.

## CU-03 Respaldar y restaurar los datos

- **Actor**: usuario.
- **Precondiciones**: membresía configurada.
- **Flujo principal**:
  1. Pulsa "Exportar" y se descarga `seguimiento-gimnasio.json`.
  2. Más tarde (o en otro navegador) pulsa "Importar" y elige el archivo.
  3. La app valida, reemplaza los datos y muestra el panel con la información restaurada.
- **Flujos alternos**:
  - 3a. Archivo inválido: se muestra "Archivo inválido" y los datos actuales quedan intactos.

## CU-04 Reiniciar la membresía

- **Actor**: usuario.
- **Precondiciones**: membresía configurada.
- **Flujo principal**:
  1. Pulsa "Reiniciar membresía".
  2. Confirma el aviso.
  3. La app borra los datos y muestra el formulario de configuración.
- **Flujos alternos**:
  - 2a. Cancela: no pasa nada.

---

## Decisiones

- **Costo dinámico**: `precio ÷ (N − faltas)`; las clases pendientes cuentan como cumplibles. Las faltas "pierden" su clase y reparten el precio entre las restantes (160000 → 3333 → 3404 → 3478…), según el ejemplo del usuario.
- **Valoración de faltas y asistencias**: se calcula en orden cronológico de las clases (costo vigente = `precio ÷ (N − faltas anteriores)`), no en el orden en que se marcaron. Así corregir un registro da resultados deterministas. El dinero perdido más el aprovechado no tiene por qué sumar el precio total.
- **Calendario de clases**: se generan por días de la semana elegidos; `clasesPorSemana` se deriva de ellos (no es un campo aparte). Periodo = `meses × 4 × 7` días desde la fecha de inicio.
- **Estados guardados**: solo se guardan `asistida` y `faltada`; `pendiente` es la ausencia de registro.
- **Semana de la meta semanal**: lunes a domingo.
- **Racha**: una clase pasada sin registrar corta la racha (se asume no asistida hasta que el usuario la marque).
- **Moneda**: `es-CO`, pesos sin decimales; el redondeo es solo de presentación.
- **Una sola membresía activa**; editar conserva los estados de fechas que sigan existiendo; reiniciar borra todo.
- **Sin preguntas abiertas** al usuario en esta fase.
