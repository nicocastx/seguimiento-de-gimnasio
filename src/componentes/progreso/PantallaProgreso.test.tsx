// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { DocumentoApp } from '../../datos/documento';
import { analizarMembresia, type EstadosClases } from '../../logica';
import PantallaProgreso from './PantallaProgreso';

const MEMBRESIA = { precio: 160000, fechaInicio: '2026-11-02', meses: 4, diasSemana: [1, 3, 5] as [1, 3, 5] };
const ESTADOS: EstadosClases = {
  '2026-11-02': 'asistida',
  '2026-11-04': 'faltada',
  '2026-11-06': 'asistida',
};

function montar(hoy: string, estados: EstadosClases = ESTADOS) {
  const documento: DocumentoApp = { version: 2, membresia: MEMBRESIA, estadosClases: estados, logrosVistos: [] };
  const resumen = analizarMembresia(MEMBRESIA, estados, { hoy });
  render(<PantallaProgreso documento={documento} resumen={resumen} hoy={hoy} />);
}

afterEach(cleanup);

describe('PantallaProgreso', () => {
  it('muestra la plata aprovechada y la proyección', () => {
    montar('2026-11-09');
    expect(screen.getByRole('heading', { level: 1, name: 'Tu progreso' })).toBeTruthy();
    expect(screen.getByText('Semana 2 de 16 · 3 de 48 clases jugadas')).toBeTruthy();
    expect(screen.getByText('$6.738')).toBeTruthy();
    expect(screen.getByText('aprovechados de $160.000')).toBeTruthy();
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/^Aprovechado \$6\.738, perdido \$3\.333, por jugar /);
    expect(document.body.textContent).toContain('A este ritmo (67%)');
    expect(document.body.textContent).toContain('Si no faltas más, llegas a $159.929');
  });

  it('dibuja 16 semanas con su resumen accesible', () => {
    montar('2026-11-09');
    const grupos = screen.getAllByRole('group').filter((g) => g.getAttribute('aria-label')?.startsWith('Semana'));
    expect(grupos).toHaveLength(16);
    expect(grupos[0].getAttribute('aria-label')).toBe('Semana 1: 2 de 3');
    expect(screen.getByText('Hoy')).toBeTruthy();
  });

  it('muestra la subida del precio y los récords', () => {
    montar('2026-11-09');
    expect(screen.getByRole('heading', { level: 2, name: 'Precio por clase' })).toBeTruthy();
    expect(screen.getByText('Subió 1 vez')).toBeTruthy();
    expect(screen.getByText('$3.333 → $3.404')).toBeTruthy();
    expect(screen.getByText(/Por la falta del/)).toBeTruthy();
    expect(screen.getByText('Mejor racha')).toBeTruthy();
    expect(screen.getByText('Semanas perfectas')).toBeTruthy();
    expect(screen.getByText('Asistencia')).toBeTruthy();
  });

  it('sin estados: sin cambios y sin proyección por ritmo', () => {
    montar('2026-11-09', {});
    expect(screen.getByText('Sin cambios, sigue así')).toBeTruthy();
    expect(document.body.textContent).not.toContain('A este ritmo');
    expect(document.body.textContent).toContain('Si no faltas más, llegas a $160.000');
  });

  it('antes del inicio muestra cuándo empieza', () => {
    montar('2026-10-20', {});
    expect(screen.getByText(/^Empieza el /)).toBeTruthy();
  });

  it('asistencia es sobre clases jugadas, o guion sin registros', () => {
    montar('2026-11-09');
    expect(screen.getByText('Asistencia').previousElementSibling?.textContent).toBe('67%');
    cleanup();
    montar('2026-11-09', {});
    expect(screen.getByText('Asistencia').previousElementSibling?.textContent).toBe('–');
  });

  it('membresía terminada con faltas sigue mostrando la subida', () => {
    montar('2027-03-01', ESTADOS);
    expect(screen.getByText('Subió 1 vez')).toBeTruthy();
    expect(screen.getByText('$3.333 → $3.404')).toBeTruthy();
    cleanup();
    montar('2027-03-01', { '2026-11-02': 'faltada', '2026-11-04': 'faltada' });
    expect(screen.getByText('Subió 2 veces')).toBeTruthy();
  });

  it('todas faltadas: sigue diciendo que subió, sin flecha', () => {
    const estados: EstadosClases = {};
    const resumen = analizarMembresia(MEMBRESIA, {}, { hoy: '2027-03-01' });
    resumen.clases.forEach((c) => (estados[c.fecha] = 'faltada'));
    montar('2027-03-01', estados);
    expect(screen.getByText('Subió 48 veces')).toBeTruthy();
    expect(screen.queryByText('Sin cambios, sigue así')).toBeNull();
  });
});
