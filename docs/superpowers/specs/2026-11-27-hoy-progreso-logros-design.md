# Diseño: pantalla "Hoy", Progreso y Logros

Fecha: 2026-11-27 · Estado: borrador para aprobación

## Intención

La app existe para que el usuario vaya al gimnasio. Hoy muestra números correctos pero estáticos: una página larga con secciones, donde marcar asistencia es un botón más dentro de una lista.

El usuario quiere dos cosas, con sus palabras:

1. **Sentir la pérdida.** No es solo la plata: es perder la constancia, la racha y el camino hacia una buena salud. La plata es la mejor forma de *cuantificar* esa oportunidad perdida, pero la app debe abarcar ambas.
2. **Que ir sea gratificante.** Marcar "fui" tiene que ser una subida de dopamina, una autorrealización. Da igual si se marca antes, durante o después de ir, o si se olvidó y se marca más tarde.

## Objetivos

- Rediseñar la app alrededor de una pantalla **Hoy** que abre por defecto, con navegación por pestañas abajo: **Hoy · Progreso · Logros · Calendario · Ajustes**.
- Hacer que marcar asistencia sea un momento de celebración (fuerte para hoy, más corta para días atrasados).
- Unir plata y constancia en un mismo mensaje de "lo que arriesgas".
- Mostrar el camino: evolución semana a semana, proyección y récords.
- Sistema de 12 logros derivados de los datos, con celebración al desbloquearse.
- Nueva identidad visual cálida (aprobada en bocetos).

## No objetivos

- PWA, instalación y notificaciones (siguiente iteración; este diseño la prepara).
- Cuentas, nube o sincronización.
- Cambiar el modelo de cálculo de costos (precio ÷ clases que aún se pueden cumplir), que se conserva tal cual.
- Varias membresías simultáneas.

## Anti-objetivos (sería un fracaso aunque funcione)

- Puntos, XP o niveles inventados que compitan con la plata como medida real.
- Celebraciones tan largas o repetitivas que cansen, sobre todo al marcar varios días atrasados.
- Que olvidarse de marcar salga gratis o, al revés, que castigue sin preguntar.
- Que lo motivador quede mezclado con formularios y tablas, como hoy.

## Restricciones

- Stack existente: React 18 + Vite + TypeScript, `localStorage`, Vitest + Testing Library. Desplegado en Vercel desde GitHub (`main`).
- La lógica pura vive en `src/logica/` separada de React y cubierta por pruebas. Lo nuevo sigue esa regla.
- Las 108 pruebas actuales deben seguir pasando o actualizarse cuando cambie la interfaz a propósito.
- Los respaldos JSON existentes (`version: 1`) deben poder importarse.
- Uso principal en celular: 360 px de ancho sin scroll horizontal. El texto funcional nunca baja de 11 px.

## Enfoques considerados

- **A) Mejorar la página actual.** Agregar tarjeta "Hoy", celebración, logros y gráfico a la página larga con scroll. Es el cambio más chico, pero sigue sintiéndose como página y lo motivador queda diluido.
- **B) Rediseñar alrededor de "Hoy" con pestañas** — **elegido por el usuario.** El momento de marcar es lo primero que se ve y la app queda con forma de app de celular, lista para PWA. Cuesta reorganizar componentes y ajustar pruebas de interfaz.
- Descartado: un sistema de niveles/XP, porque desplaza a la plata, que es la medida que el usuario eligió.

## Diseño

### Identidad visual (aprobada en bocetos)

Modo oscuro único. Cada color tiene un solo rol:

| Rol | Token | Valor |
|---|---|---|
| Fondo | `--canvas` | `oklch(0.165 0.012 65)` carbón cálido |
| Superficie / elevada | `--surface`, `--surface-2` | `oklch(0.215 0.014 65)`, `oklch(0.255 0.016 65)` |
| Línea | `--line` | `oklch(0.32 0.016 65)` |
| Texto / secundario / terciario | `--ink`, `--ink-2`, `--ink-3` | `oklch(0.965 0.008 80)`, `oklch(0.77 0.018 75)`, `oklch(0.64 0.02 70)` |
| Racha y acción principal | `--ember` (+ `--ember-ink` para texto encima) | `oklch(0.76 0.175 55)`, `oklch(0.2 0.04 50)` |
| Plata ganada / asistencia | `--gain` | `oklch(0.83 0.15 150)` |
| Pérdida (solo esto) | `--loss`, `--loss-surface` | `oklch(0.7 0.19 20)`, `oklch(0.23 0.045 20)` |

- Una pregunta pendiente usa `--surface-2` con borde `--ember` punteado. No hay azul.
- Tipografía: **Big Shoulders Display** (800–900, mayúsculas) para títulos y números grandes, y **Figtree** para el texto. Los números van tabulares. Las fuentes se sirven localmente (por ejemplo, con `@fontsource`), no desde Google Fonts, para que funcionen sin conexión cuando la app sea PWA.
- Íconos SVG de un solo trazo (estilo Lucide), nunca emojis.
- Sin etiquetas pequeñas sobre los títulos: el título habla solo ("HOY TOCA ENTRENAR").
- Bocetos de referencia: `.superpowers/brainstorm/814-1795799899/content/hoy-v3.html` y `progreso-logros.html`. Son locales y están ignorados por git.

### Pantalla Hoy (abre por defecto)

Tiene tres variantes según el día.

**1. Hoy hay clase y no está marcada**
- Título "HOY TOCA ENTRENAR" y la fecha larga.
- Racha actual grande, en naranja con ícono de llama, más "clases seguidas · Tu mejor racha: N".
- Tira de la semana (L–D). Asistida: verde con check. Falta: rojo. Hoy: borde naranja. Día de clase futuro: superficie. Día sin clase: punteado.
- Botón grande **"FUI HOY"** en naranja.
- Tarjeta roja **"Si faltas hoy"** con:
  - Pierdes `costoProximaClase`.
  - Tu racha `N → 0`.
  - Cada clase pasa a `precio ÷ (total − faltas − 1)`.
  - "Semana perfecta perdida", solo si la semana todavía podía ser perfecta.
- Junto al botón principal hay una acción secundaria discreta "No fui hoy", para registrar la falta con honestidad.

**2. Recién marcado (celebración)**
- Título "¡HECHO!".
- La racha ocupa el centro en tamaño grande y anima de N a N+1.
- Debajo, "+1 clase seguida" y un dato de contexto: cuántas faltan para superar la mejor racha, o "¡Nuevo récord!".
- "Aprovechaste hoy +$X" en verde, con el total aprovechado contando hacia arriba.
- Si se desbloqueó un logro, aparece su tarjeta.
- Confeti con formas en los colores de la paleta y vibración corta (`navigator.vibrate`, si existe).
- Con `prefers-reduced-motion` no hay confeti ni conteos animados: el cambio se muestra directo.
- Hay que poder deshacer el marcado (por ejemplo, un enlace "Deshacer" en la celebración).

**3. Hoy no hay clase, o ya se marcó**
- Título "HOY DESCANSAS", o "¡HECHO!" si ya se marcó hoy.
- Racha más "Esta semana: X de Y".
- Tarjeta de la próxima clase con su fecha y su costo.
- Si hoy se marcó como falta, el título es "HOY NO FUISTE". Muestra lo que costó y la próxima clase, y deja cambiarlo a "Sí, fui" por si fue un error.

**Clases olvidadas (en cualquier variante).** Cada clase pasada sin marcar aparece como pregunta: "¿Fuiste el martes 26? No lo marcaste y tu racha depende de esto", con los botones **Sí, fui** / **No fui**.
- Se muestra una a la vez, de la más antigua a la más nueva, con "y N más" si hay varias.
- "Sí, fui" dispara la celebración corta: la racha sube y no hay pantalla completa.
- Ya hoy una clase pasada sin registrar corta la racha (`rachaActual`). La pregunta deja eso visible y fácil de resolver.

### Pestaña Progreso

1. **Plata:** "$X aprovechados de $precio" en verde grande, y una barra de tres tramos: aprovechado (verde), perdido (rojo) y por jugar (superficie), con su leyenda.
2. **Proyección:**
   - "A este ritmo (R%) terminas aprovechando ~$P", donde R = asistidas ÷ registradas y P = aprovechado + pendientes × R × costo actual. Es una estimación, por eso lleva "~".
   - "Si no faltas más, llegas a $Q", donde Q = aprovechado + pendientes × costoProximaClase. Es exacto.
3. **Clases por semana:** una columna por semana de la membresía, con un cuadrito por clase. Verde es asistida, rojo es falta, la semana actual va con borde naranja y lo futuro punteado. Debajo: "Sem 1", "Hoy" alineado con la semana actual y "Sem N".
4. **Precio por clase:** "Subió N veces", la fecha de la última falta y "$inicial → $actual". Sin faltas: "Sin cambios, sigue así".
5. **Récords:** mejor racha (naranja), semanas perfectas y % de asistencia.

### Pestaña Logros

- Título "LOGROS" con contador "X de 12".
- Arriba, el **próximo logro**: el bloqueado más cercano a cumplirse, con barra de progreso y "faltan N".
- **Desbloqueados**, del más reciente al más antiguo, con su fecha. **Por desbloquear**, con progreso ("68%", "2 de 4") o candado si no aplica progreso.

Los 12 logros:

| Logro | Condición |
|---|---|
| Primer paso | 1 clase asistida |
| Racha de 5 / 10 / 15 / 20 | mejor racha ≥ 5 / 10 / 15 / 20 |
| Semana perfecta | 1 semana de la membresía (bloques de 7 días desde la fecha de inicio, los mismos del gráfico de Progreso) con todas sus clases asistidas |
| Mes de hierro | 4 semanas perfectas consecutivas |
| Volviste | asistir a la clase siguiente a una falta |
| Mitad de la inversión | aprovechado ≥ precio ÷ 2 |
| Hasta el final | membresía terminada con ≥ 90 % de asistencia |
| Membresía completa | membresía terminada (todas las clases registradas) |
| Membresía sin faltas | membresía terminada con 0 faltas |

- Los logros **se derivan de los datos**: no se guardan como verdad. La fecha de desbloqueo es la de la clase que cumplió la condición.
- Si el usuario deshace una asistencia, el logro puede volver a bloquearse.
- Para celebrar solo los logros **nuevos** se guarda la lista de logros ya vistos (ver Datos).

### Calendario y Ajustes

- **Calendario:** el calendario mensual actual, con la nueva paleta (asistida verde, falta roja, hoy naranja). Conserva su comportamiento.
- **Ajustes:** el contenido actual de "Configuración": datos de la membresía, Editar, Exportar/Importar y Reiniciar.
- La lista "Clases" actual se integra en Calendario (por ejemplo, como vista de lista debajo) o se elimina si el calendario la cubre. Lo decide el implementador; no debe perderse la posibilidad de corregir cualquier día pasado.

### Datos

- El documento pasa a `version: 2` con un campo nuevo, `logrosVistos: string[]` (ids de logros ya celebrados).
- Al leer o importar un documento `version: 1`, se migra solo: se agregan como vistos todos los logros que ya se cumplen, para no disparar una ráfaga de celebraciones la primera vez.
- Exportar escribe `version: 2`.

### Lógica nueva (pura, en `src/logica/`, con pruebas)

- `riesgoDeFaltar(resumen, hoy)`: plata, racha que se pierde, nuevo costo por clase y si se pierde la semana perfecta.
- `clasesSinMarcar(resumen, hoy)`: clases pasadas pendientes, de la más antigua a la más nueva.
- `proyeccion(resumen)`: P y Q de Progreso.
- `semanasDeMembresia(resumen)`: estados por semana para el gráfico, y semanas perfectas.
- `historialCosto(resumen)`: cuántas veces subió el costo y la fecha de la última falta.
- `evaluarLogros(resumen, membresia)`: lista con id, estado, fecha y progreso; también el próximo logro.
- `logrosNuevos(evaluados, vistos)`: los recién desbloqueados que hay que celebrar.

### "Hoy" vivo

La fecha de hoy se recalcula al volver a la app (`visibilitychange`) y al pasar la medianoche, para que la pantalla no quede en el día anterior. Esto resuelve un pendiente de la entrega anterior.

## Lo que decide el implementador

- La librería de animación: CSS/Web Animations o una librería chica de confeti (por ejemplo `canvas-confetti`, versión exacta fijada). Debe respetar `prefers-reduced-motion`.
- La estructura de componentes y si la navegación usa estado local o rutas por hash (`#hoy`, `#progreso`…). Se recomiendan rutas por hash para que "volver" del celular funcione y para preparar la PWA.
- Dónde queda la lista de clases (ver Calendario).
- Los textos exactos secundarios, manteniendo el tono de los bocetos.

## Verificación

- Pruebas Vitest para toda la lógica nueva y para la migración v1 → v2.
- Pruebas de interfaz de los flujos: marcar hoy, que celebra y sube la racha; responder "¿Fuiste el…?"; desbloqueo de un logro; deshacer.
- `npm run build` sin errores.
- Revisión en navegador a 360 px y en escritorio: sin scroll horizontal, contraste AA y texto funcional ≥ 11 px.
