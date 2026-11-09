# Plan: Seguimiento de gimnasio

## Estado actual

El repositorio no tiene código de aplicación. Solo contiene `.gitignore`, `opencode.json`, `.claude/settings.json`, la carpeta `docs/` y `.orquestacion/` (metadatos de la orquestación). Es un proyecto nuevo, sin stack, convenciones ni forma de correrlo definidas.

## Visión

Aplicación web simple en React para una sola persona que pagó una membresía de gimnasio y quiere motivarse a asistir. Convierte el dinero pagado en un "costo por clase" que sube cada vez que falta, para que cada ausencia se sienta como plata perdida. Todos los datos se guardan localmente en el navegador, sin cuentas ni servidor.

## Objetivos

1. **Configurar la membresía**: precio total (ej. 160000), fecha de inicio, duración en meses (ej. 4) y días/clases por semana (ej. 3).
2. **Calcular las clases planificadas**: semanas × clases por semana. Con 4 meses de 4 semanas y 3 clases por semana son 16 semanas × 3 = 48 clases.
3. **Costo por clase dinámico**: costo por clase = precio total ÷ clases que aún se pueden cumplir (asistidas + restantes). Cada falta reduce el denominador, así que sube el costo de las clases siguientes. Ejemplo: 160000 ÷ 48 ≈ 3333; tras una falta, 160000 ÷ 47 ≈ 3404, y así sucesivamente. Es la interpretación del ejemplo del usuario (3000 → 3500 tras perder una clase).
4. **Registrar cada día programado** como asistí / falté, con opción de corregirlo. Se puede marcar el día de hoy y días pasados.
5. **Dinero perdido y dinero aprovechado**: mostrar el total perdido por faltas (cada falta se valora al costo por clase vigente cuando ocurrió) y el aprovechado por asistencias.
6. **Panel principal motivador** con:
   - costo de la próxima clase y cuánto subió respecto al inicio;
   - dinero perdido, clases asistidas, faltadas y restantes;
   - barra de progreso de la membresía;
   - mensaje motivacional según el estado.
7. **Racha de asistencia**: racha actual y mejor racha de clases consecutivas asistidas.
8. **Meta semanal**: progreso de la semana en curso (ej. 2/3) con aviso cuando falta poco para cumplirla.
9. **Calendario/historial** mensual con los días asistidos, faltados y pendientes, coloreados.
10. **Persistencia local**: los datos sobreviven al cerrar el navegador, con opción de exportar/importar JSON como respaldo y de reiniciar la membresía.

Decisiones tomadas (el usuario puede ajustarlas):
- Los días de gimnasio se eligen por día de la semana (ej. lun/mié/vie) para generar el calendario de clases planificadas. Es más preciso que solo "3 veces por semana".
- Una semana tiene 7 días y un mes cuenta como 4 semanas, como en el ejemplo del usuario. Las clases totales se derivan de la duración en meses × 4 semanas × clases por semana.
- Una sola membresía activa a la vez. Se puede reiniciar o crear una nueva al terminar.
- Moneda mostrada en pesos sin decimales, con formato de miles.

## Fuera de alcance

- Cuentas de usuario, login, sincronización entre dispositivos o backend.
- Notificaciones push o recordatorios del sistema.
- Rutinas de ejercicio, registro de pesos o series, medidas corporales.
- Varias membresías simultáneas o varios usuarios.
- Pagos reales, integración con el gimnasio o con apps externas.
- App móvil nativa. Solo web responsive, con instalación como PWA fuera de esta versión.
- Gamificación avanzada (logros, niveles, ranking social).

## Stack

- **React + Vite + TypeScript**: arranque rápido y simple, tipos para los cálculos de dinero y fechas.
- **Estado con hooks de React** (`useState`/`useReducer` + contexto), sin librería extra: la app es pequeña.
- **Persistencia local con `localStorage`** (un único documento JSON versionado): la "base de datos local" más simple que cubre el caso; un solo usuario y pocos datos. IndexedDB sería excesivo.
- **CSS plano o CSS Modules**: sin framework de UI, para mantener las dependencias mínimas.
- **Vitest** para probar la lógica de cálculo (costo por clase, faltas, rachas, calendario), que es el núcleo del producto.
- **date-fns** (opcional) para manejo de fechas, o `Date` nativo si basta.
