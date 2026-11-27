// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useSeccion } from './useSeccion';

describe('useSeccion', () => {
  afterEach(cleanup);
  beforeEach(() => {
    window.location.hash = '';
  });

  it('hash vacío devuelve hoy', () => {
    const { result } = renderHook(() => useSeccion());
    expect(result.current[0]).toBe('hoy');
  });

  it('lee #logros', () => {
    window.location.hash = '#logros';
    const { result } = renderHook(() => useSeccion());
    expect(result.current[0]).toBe('logros');
  });

  it('hash desconocido devuelve hoy', () => {
    window.location.hash = '#xyz';
    const { result } = renderHook(() => useSeccion());
    expect(result.current[0]).toBe('hoy');
  });

  it('el setter escribe el hash', () => {
    const { result } = renderHook(() => useSeccion());
    act(() => result.current[1]('progreso'));
    expect(window.location.hash).toBe('#progreso');
  });

  it('hashchange actualiza el valor', () => {
    const { result } = renderHook(() => useSeccion());
    act(() => {
      window.location.hash = '#calendario';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(result.current[0]).toBe('calendario');
  });
});
