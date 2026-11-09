import { describe, expect, it } from 'vitest';
import { analizarMembresia } from './membresia';
import {
  avisoMetaSemanal,
  calcularAumentoCosto,
  describirRacha,
  formatearPorcentaje,
  membresiaCompletada,
  mensajeMotivacional,
  porcentajeAsistencia,
  textoMetaSemanal,
} from './panel';
import type { ConfiguracionMembresia, EstadosClases, ProgresoSemanal } from './tipos';

const ejemplo: ConfiguracionMembresia = {
  precio: 160000,
  fechaInicio: '2026-11-02',
  meses: 4,
  diasSemana: [1, 3, 5],
};

function resumenCon(estados: EstadosClases, hoy = '2026-11-09') {
  return analizarMembresia(ejemplo, estados, { hoy });
}

describe('aumento del costo por clase', () => {
  it('sin faltas no hay cambios', () => {
    const aumento = calcularAumentoCosto(resumenCon({}));

    expect(aumento.diferencia).toBeCloseTo(0, 5);
    expect(aumento.texto).toBe('Sin cambios');
  });

  it('con una falta muestra la diferencia en pesos y en porcentaje', () => {
    const aumento = calcularAumentoCosto(resumenCon({ '2026-11-02': 'faltada' }));

    expect(aumento.diferencia).toBeCloseTo(70.93, 1);
    expect(aumento.porcentaje).toBeCloseTo(2.128, 2);
    expect(aumento.texto).toBe('+$71 (+2,1%)');
  });

  it('con dos faltas el aumento sigue creciendo', () => {
    const aumento = calcularAumentoCosto(
      resumenCon({ '2026-11-02': 'faltada', '2026-11-04': 'faltada' }),
    );

    // 160000 ÷ 46 ≈ 3478,26 frente a 3333,33 → +$145 (+4,3%).
    expect(aumento.texto).toBe('+$145 (+4,3%)');
  });

  it('no hay variación posible cuando el costo es nulo', () => {
    const resumen = resumenCon({});
    const aumento = calcularAumentoCosto({
      ...resumen,
      costoInicial: null,
      costoProximaClase: null,
    });

    expect(aumento.texto).toBe('Sin cambios');
  });
});

describe('formatearPorcentaje', () => {
  it('usa coma decimal y un decimal', () => {
    expect(formatearPorcentaje(2.128)).toBe('2,1%');
    expect(formatearPorcentaje(4.2553)).toBe('4,3%');
    expect(formatearPorcentaje(100)).toBe('100,0%');
  });
});

describe('porcentaje de asistencia', () => {
  it('es 0 sin clases asistidas y crece con las asistencias', () => {
    expect(porcentajeAsistencia(resumenCon({}))).toBe(0);

    const conAsistencias = resumenCon({
      '2026-11-02': 'asistida',
      '2026-11-04': 'asistida',
    });
    expect(porcentajeAsistencia(conAsistencias)).toBeCloseTo((2 / 48) * 100, 5);
  });
});

describe('mensaje motivacional', () => {
  it('avisa cuando la membresía está completada', () => {
    const resumen = analizarMembresia(
      { precio: 80000, fechaInicio: '2026-11-02', meses: 1, diasSemana: [1] },
      {
        '2026-11-02': 'asistida',
        '2026-11-09': 'asistida',
        '2026-11-16': 'faltada',
        '2026-11-23': 'asistida',
      },
      { hoy: '2026-11-30' },
    );

    expect(membresiaCompletada(resumen)).toBe(true);
    expect(mensajeMotivacional(resumen)).toEqual({
      tono: 'completada',
      texto: '¡Membresía completada! Asististe a 3 de 4 clases.',
    });
  });

  it('celebra cuando no hay faltas', () => {
    expect(mensajeMotivacional(resumenCon({}))).toEqual({
      tono: 'perfecto',
      texto: '¡Vas perfecto! Cada clase te cuesta lo mínimo.',
    });
  });

  it('prioriza la membresía completada sobre la ausencia de faltas', () => {
    const resumen = analizarMembresia(
      { precio: 80000, fechaInicio: '2026-11-02', meses: 1, diasSemana: [1] },
      {
        '2026-11-02': 'asistida',
        '2026-11-09': 'asistida',
        '2026-11-16': 'asistida',
        '2026-11-23': 'asistida',
      },
      { hoy: '2026-11-30' },
    );

    expect(mensajeMotivacional(resumen).tono).toBe('completada');
  });

  it('avisa cuando la última clase registrada fue una falta', () => {
    expect(mensajeMotivacional(resumenCon({ '2026-11-02': 'faltada' }))).toEqual({
      tono: 'alerta',
      texto:
        'Faltar te costó $3.333. La próxima clase ya vale $3.404: ¡ve hoy!',
    });
  });

  it('usa el mensaje de pérdidas cuando la última registrada no fue falta', () => {
    expect(
      mensajeMotivacional(resumenCon({ '2026-11-02': 'faltada', '2026-11-04': 'asistida' })),
    ).toEqual({
      tono: 'neutral',
      texto: 'Llevas $3.333 perdidos. Cada clase a la que vas lo compensa.',
    });
  });
});

const SEMANA: ProgresoSemanal = {
  inicio: '2026-11-09',
  fin: '2026-11-15',
  dentroDelPeriodo: true,
  asistidas: 2,
  programadas: 3,
  pendientesPorVenir: 1,
};

describe('meta semanal', () => {
  it('muestra el avance como X/Y clases', () => {
    expect(textoMetaSemanal(SEMANA)).toBe('2/3 clases');
    expect(textoMetaSemanal({ ...SEMANA, asistidas: 0, programadas: 0 })).toBe('0/0 clases');
  });

  it('indica que no hay clases cuando hoy está fuera del periodo', () => {
    expect(
      textoMetaSemanal({ ...SEMANA, dentroDelPeriodo: false, asistidas: 0, programadas: 0 }),
    ).toBe('Sin clases programadas esta semana');
  });

  it('avisa cuando la semana está cumplida', () => {
    expect(avisoMetaSemanal({ ...SEMANA, asistidas: 3, pendientesPorVenir: 0 })).toEqual({
      tono: 'cumplida',
      texto: '¡Meta semanal cumplida!',
    });
  });

  it('avisa cuando falta exactamente una clase y todavía se puede asistir', () => {
    expect(avisoMetaSemanal(SEMANA)).toEqual({
      tono: 'casi',
      texto: '¡Te falta 1 clase para cumplir tu meta semanal!',
    });
  });

  it('no avisa si la única clase que falta ya pasó', () => {
    expect(avisoMetaSemanal({ ...SEMANA, pendientesPorVenir: 0 })).toBeNull();
  });

  it('no avisa si faltan dos clases', () => {
    expect(avisoMetaSemanal({ ...SEMANA, asistidas: 1, pendientesPorVenir: 2 })).toBeNull();
  });

  it('no avisa fuera del periodo ni en una semana sin clases', () => {
    expect(avisoMetaSemanal({ ...SEMANA, dentroDelPeriodo: false })).toBeNull();
    expect(avisoMetaSemanal({ ...SEMANA, asistidas: 0, programadas: 0 })).toBeNull();
  });
});

describe('descripción de rachas', () => {
  it('distingue racha vacía, de una clase y de varias', () => {
    expect(describirRacha(0)).toBe('Sin clases consecutivas');
    expect(describirRacha(1)).toBe('1 clase consecutiva');
    expect(describirRacha(4)).toBe('4 clases consecutivas');
  });
});
