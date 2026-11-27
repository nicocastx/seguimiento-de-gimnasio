import { useMemo, type CSSProperties } from 'react';

const COLORES = ['var(--ember)', 'var(--gain)', 'var(--ink)'];
const PIEZAS = 24;

/** 24 piezas que caen una sola vez; solo CSS. */
export default function Confeti() {
  const piezas = useMemo(
    () =>
      Array.from({ length: PIEZAS }, (_, i) => ({
        '--x': `${Math.round(Math.random() * 100)}%`,
        '--giro': `${Math.round(Math.random() * 720 - 360)}deg`,
        '--retraso': `${Math.round(Math.random() * 400)}ms`,
        '--color': COLORES[i % COLORES.length],
      })) as CSSProperties[],
    [],
  );

  return (
    <div className="confeti" data-testid="confeti" aria-hidden="true">
      {piezas.map((estilo, i) => (
        <i key={i} style={estilo} />
      ))}
    </div>
  );
}
