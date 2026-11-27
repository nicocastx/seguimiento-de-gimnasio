// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHoy } from './useHoy';

describe('useHoy', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('cambia de día al pasar la medianoche', () => {
    vi.setSystemTime(new Date('2026-11-27T23:59:50'));
    const { result } = renderHook(() => useHoy());
    expect(result.current).toBe('2026-11-27');
    act(() => {
      vi.advanceTimersByTime(15_000);
    });
    expect(result.current).toBe('2026-11-28');
  });

  it('se actualiza en visibilitychange', () => {
    vi.setSystemTime(new Date('2026-11-27T10:00:00'));
    const { result } = renderHook(() => useHoy());
    expect(result.current).toBe('2026-11-27');
    vi.setSystemTime(new Date('2026-11-29T10:00:00'));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe('2026-11-29');
  });

  it('se actualiza en focus', () => {
    vi.setSystemTime(new Date('2026-11-27T10:00:00'));
    const { result } = renderHook(() => useHoy());
    vi.setSystemTime(new Date('2026-11-30T10:00:00'));
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(result.current).toBe('2026-11-30');
  });

  it('limpia timers y listeners al desmontar', () => {
    vi.setSystemTime(new Date('2026-11-27T10:00:00'));
    const { unmount } = renderHook(() => useHoy());
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
