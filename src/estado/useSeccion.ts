import { useCallback, useEffect, useState } from 'react';

export type SeccionApp = 'hoy' | 'progreso' | 'logros' | 'calendario' | 'ajustes';

const SECCIONES: readonly SeccionApp[] = ['hoy', 'progreso', 'logros', 'calendario', 'ajustes'];

function leerHash(): SeccionApp {
  const valor = window.location.hash.replace(/^#/, '');
  return SECCIONES.find((seccion) => seccion === valor) ?? 'hoy';
}

/** Sección activa de la app, sincronizada con `location.hash`. */
export function useSeccion(): [SeccionApp, (seccion: SeccionApp) => void] {
  const [seccion, setSeccion] = useState<SeccionApp>(leerHash);

  useEffect(() => {
    const alCambiar = () => setSeccion(leerHash());
    window.addEventListener('hashchange', alCambiar);
    alCambiar();
    return () => window.removeEventListener('hashchange', alCambiar);
  }, []);

  const cambiar = useCallback((nueva: SeccionApp) => {
    window.location.hash = nueva;
    setSeccion(nueva);
  }, []);

  return [seccion, cambiar];
}
