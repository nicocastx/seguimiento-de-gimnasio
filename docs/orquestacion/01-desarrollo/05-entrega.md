# Entrega: Seguimiento de gimnasio

## Resumen

Se construyó una aplicación web en React + Vite + TypeScript para registrar las clases de gimnasio de una membresía. Al configurar el precio, la fecha de inicio, la duración en meses y los días de la semana, la app genera el calendario de clases y calcula un costo por clase que sube con cada falta (precio ÷ clases que aún se pueden cumplir). Desde el panel se ven el costo de la próxima clase, el dinero perdido y aprovechado, la racha, la meta semanal y un mensaje motivacional según el estado. Todo se guarda en `localStorage` del navegador, con exportar/importar JSON y reinicio de la membresía. La lógica de cálculo está separada de React y cubierta con pruebas Vitest.

## Cómo verlo o correrlo

Requisito: Node.js con npm instalado.

1. Desde la carpeta del proyecto (`C:\Users\Kevin\Desktop\orquestacion\proyectos\seguimiento-de-gimnasio`):
   ```
   npm install
   ```
2. Levantar la app en modo desarrollo:
   ```
   npm run dev
   ```
   Abrir en el navegador la URL que muestra Vite (normalmente `http://localhost:5173`).
3. Otros comandos:
   - `npm test`: corre las pruebas (Vitest).
   - `npm run build`: verifica tipos y genera la versión de producción en `dist/`.
   - `npm run preview`: sirve la versión construida para probarla.

Primer uso: al abrir la app sin datos aparece el formulario de configuración. Con el ejemplo del usuario (precio 160000, inicio hoy, 4 meses, lun/mié/vie) la vista previa muestra "Total de clases: 48" y "Costo por clase: $3.333". Después de guardar, el panel principal muestra los datos; marcar asistencias en "Clases" o en el "Calendario" actualiza los números de inmediato.

Navegación: Panel, Clases, Calendario y Configuración (secciones dentro de una misma página).

## Lo cubierto

Estado según el reporte de pruebas (`04-reporte-pruebas.md`), con las dos verificaciones que hizo el orquestador de entrega en esta fase:

- **Verificado en esta fase**: `npm test` → 12 archivos, 108/108 pruebas pasan. `npm run build` → OK.
- **HU-01 Base y lógica de cálculo**: cumplido. Módulo puro en `src/logica/membresia.ts`; pruebas de N = 48, costo 3333,33, 3404,26 tras una falta, división por cero devuelve `null`, etc.
- **HU-02 Persistencia y configuración**: cumplido. Formulario con validaciones exactas, documento `version: 1` en `localStorage`, aviso ante datos corruptos, "Editar membresía" que conserva estados.
- **HU-03 Registro de asistencia**: cumplido. Lista con fecha, día, estado y costo vigente; "Asistí", "Falté", "Deshacer"; futuras deshabilitadas; "Sin registrar".
- **HU-04 Panel motivador**: cumplido. Próxima clase con aumento, perdido en rojo, aprovechado en verde, conteos, barra "X de N clases" y los cuatro mensajes con su prioridad.
- **HU-05 Racha y meta semanal**: cumplido. Racha actual, mejor racha, meta semanal lunes a domingo y avisos.
- **HU-06 Calendario mensual**: cumplido. Cuadrícula lun–dom, navegación limitada al periodo, colores, leyenda, clic para alternar estados, título en español.
- **HU-07 Respaldo, reinicio y pulido**: cumplido, con una salvedad (ver Pendientes). Exportar `seguimiento-gimnasio.json`, importar con "Archivo inválido", reiniciar con confirmación, textos en español.
- **Casos de uso CU-01 a CU-04**: cubiertos por las pruebas de integración de `App.test.tsx`, `ListaClases.test.tsx`, `RespaldoMembresia.test.tsx`.

## Pendientes y riesgos

- **Usabilidad a 360 px no verificada en navegador.** Se revisó solo el CSS (la navegación va en 2×2 y no hay anchos mínimos). Conviene abrir la app con las herramientas de desarrollo del navegador en modo móvil de 360 px y confirmar que no hay scroll horizontal.
- **Prueba visual manual pendiente.** No se pudo abrir la app en un navegador en este entorno; los colores y el diseño se validaron por código y pruebas jsdom.
- **Ciclo del calendario**: al hacer clic en un día, el estado pasa por pendiente → asistida → faltada → pendiente (incluye "pendiente" en el ciclo). Es una interpretación del requisito, que describía el ciclo sin el paso inicial; se dejó así y se puede cambiar si lo prefieres.
- **Fecha de "hoy" en el panel**: se calcula al renderizar. Si la app queda abierta después de medianoche, la fecha no se actualiza hasta el siguiente render. Impacto bajo.
- **Respaldos con fechas fuera del calendario**: un JSON importado puede tener estados de fechas que no caen en el periodo; se aceptan y se ignoran al analizar. No causa fallos, pero el archivo puede conservar datos sin efecto.
- **Datos solo en este navegador**: `localStorage` es por navegador y dispositivo. Para moverlos, usar Exportar/Importar. Borrar los datos del navegador borra la membresía si no hay respaldo.
- **Fuera de alcance (sin cambios)**: sin cuentas, sincronización, notificaciones, PWA, ni varias membresías simultáneas.
