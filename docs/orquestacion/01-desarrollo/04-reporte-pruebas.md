# Reporte de pruebas

## Ejecución

- `npm test` → **12 archivos, 108/108 pruebas pasan** (sin regresiones; las pruebas de HU-01 a HU-06 siguen en verde).
- `npm run build` → OK (`tsc --noEmit` + `vite build`, 50 módulos, sin errores).
- No se pudo probar a mano en navegador (entorno no interactivo): lo visual (360 px sin scroll horizontal, colores) se verificó por revisión de código/CSS y pruebas jsdom, no visualmente.

## Criterios de aceptación

### HU-01 Base y lógica de cálculo
| Criterio | Estado | Verificación |
|---|---|---|
| install/dev/build/test sin errores | ✅ | `npm test` y `npm run build` ejecutados; `dev` reportado por el implementador |
| Módulo puro con generación, costos, perdido/aprovechado, conteos, rachas, progreso semanal | ✅ | `src/logica/membresia.ts` sin React ni localStorage |
| 160000, 4 meses, L/M/V → N=48, ≈3333,33 | ✅ | `membresia.test.ts` |
| 1 falta ≈3404,26; 2 faltas ≈3478,26 | ✅ | `membresia.test.ts` |
| Primera falta 160000÷48, siguiente ÷47, perdido = suma | ✅ | `membresia.test.ts` |
| Corregir falta → asistida/pendiente recalcula | ✅ | `membresia.test.ts` |
| N−faltas=0 → `null` | ✅ | `membresia.test.ts` |
| Primera/última clase dentro del periodo y solo días elegidos | ✅ | `membresia.test.ts` |

### HU-02 Persistencia y configuración
| Criterio | Estado | Verificación |
|---|---|---|
| Formulario inicial con campos y fecha por defecto hoy | ✅ | `App.test.tsx` |
| Mensajes exactos y no guarda con errores | ✅ | `validacion.test.ts`, `App.test.tsx` |
| Vista previa "Total de clases: N" / "Costo por clase: $X" | ✅ | `App.test.tsx` (48 y $3.333) |
| Una clave, JSON `version: 1`, membresía y mapa de estados | ✅ | `almacenamiento.test.ts`, `App.test.tsx` |
| Recargar muestra el panel | ✅ | `App.test.tsx` |
| JSON corrupto/versión desconocida → formulario + aviso | ✅ | `almacenamiento.test.ts`, `App.test.tsx` |
| "Editar membresía" conserva estados de fechas vigentes | ✅ | `App.test.tsx` |

### HU-03 Registro de asistencia
| Criterio | Estado | Verificación |
|---|---|---|
| Lista ordenada con fecha, día, estado y costo vigente | ✅ | `ListaClases.test.tsx` |
| Botones Asistí/Falté en clases ≤ hoy | ✅ | `ListaClases.test.tsx` |
| Futuras deshabilitadas | ✅ | `ListaClases.test.tsx` |
| Cambiar estado y "Deshacer" | ✅ | `ListaClases.test.tsx` |
| Guardado inmediato que sobrevive a recarga | ✅ | `ListaClases.test.tsx` |
| Indicador "Sin registrar" | ✅ | `ListaClases.test.tsx` |
| HU-02 sigue funcionando | ✅ | `App.test.tsx` en verde |

### HU-04 Panel motivador
| Criterio | Estado | Verificación |
|---|---|---|
| Costo próxima clase y aumento ("+$71 (+2,1%)" / "Sin cambios") | ✅ | `panel.test.ts`, `PanelMembresia.test.tsx` |
| Perdido (rojo), aprovechado (verde), asistidas/faltadas/restantes | ✅ | `PanelMembresia.test.tsx`; colores en CSS |
| Barra "X de N clases" | ✅ | `PanelMembresia.test.tsx` |
| Mensajes con la prioridad pedida | ✅ | `panel.test.ts` (4 mensajes y prioridades) |
| Ejemplo 160000: `$3.333`; con 1 falta `$3.404` y perdido `$3.333` | ✅ | `PanelMembresia.test.tsx` |
| Actualización inmediata sin recargar | ✅ | `PanelMembresia.test.tsx` |

### HU-05 Racha y meta semanal
| Criterio | Estado | Verificación |
|---|---|---|
| Racha actual (ignora pendientes futuras; falta o pasada sin registrar corta) | ✅ | `membresia.ts:83`, `membresia.test.ts` |
| Mejor racha | ✅ | `membresia.test.ts` (corte por falta) |
| Meta semanal "X/Y clases" y "Sin clases programadas esta semana" | ✅ | `panel.test.ts`, `Constancia.test.tsx` |
| Avisos "Te falta 1 clase" / "Meta semanal cumplida" | ✅ | `panel.test.ts`, `Constancia.test.tsx` |
| Pruebas Vitest de racha, mejor racha y progreso semanal | ✅ | presentes |
| HU-01 a HU-04 siguen funcionando | ✅ | suite completa en verde |

### HU-06 Calendario mensual
| Criterio | Estado | Verificación |
|---|---|---|
| Cuadrícula 7 columnas lun–dom, anterior/siguiente, mes inicial correcto, navegación limitada | ✅ | `calendario.test.ts`, `Calendario.test.tsx` |
| Colores por estado, neutros sin clase, hoy resaltado | ✅ | `Calendario.test.tsx` (clases CSS) |
| Leyenda con los cuatro estados | ✅ | `Calendario.test.tsx` |
| Clic alterna asistida → faltada → pendiente y guarda | ✅ | `Calendario.test.tsx` (ver observación 1) |
| Título "noviembre 2026" | ✅ | `calendario.test.ts` |

### HU-07 Respaldo, reinicio y pulido
| Criterio | Estado | Verificación |
|---|---|---|
| Exportar `seguimiento-gimnasio.json` con el documento guardado | ✅ | `transferencia.test.ts`, `RespaldoMembresia.test.tsx` |
| Importar válido reemplaza; inválido → "Archivo inválido" sin cambios | ✅ | `RespaldoMembresia.test.tsx` |
| Reiniciar con confirmación exacta; cancelar no cambia | ✅ | `RespaldoMembresia.test.tsx` |
| Usable a 360 px sin scroll horizontal | ✅ (parcial) | Solo por revisión de CSS (nav 2×2, sin anchos mínimos); no medido en navegador |
| Textos en español; navegación Panel/Clases/Calendario/Configuración | ✅ | `RespaldoMembresia.test.tsx` |
| build y test pasan; funciones previas intactas | ✅ | ejecutados |

**Resultado: ningún criterio ❌.**

## Revisión de código

1. **Ciclo del calendario**: pendiente → asistida → faltada → pendiente. El requisito dice "asistida → faltada → pendiente"; la implementación lo cumple y documenta la elección. Aceptable.
2. **Navegación**: son secciones con scroll en una sola página, no vistas separadas; el requisito permite "pestañas o secciones". Correcto.
3. **Riesgo menor**: la importación valida estructura con `esDocumentoValido`, pero un respaldo con fechas de estados fuera del calendario se acepta y luego se ignora al analizar. No es un fallo.
4. **Mejora**: las pruebas de integración dependen de textos exactos y de `window.confirm`; razonable. Falta una prueba E2E real de 360 px (verificar manualmente).
5. La fecha de hoy en `PanelMembresia` se calcula una vez por render; si la app queda abierta pasada la medianoche no se actualiza hasta el siguiente render. Impacto bajo.
6. Código bien estructurado: lógica pura separada, almacenamiento inyectable, sin excepciones no controladas en localStorage.

```json
{"veredicto": "aprobado"}
```

```json
{"estado": "listo", "mensaje": "Pruebas: 108/108 en verde y build OK; todos los criterios de HU-01 a HU-07 cumplen (360 px verificado solo por CSS). Veredicto aprobado.", "veredicto": "aprobado"}
```
