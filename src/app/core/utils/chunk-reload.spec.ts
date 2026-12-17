import { describe, expect, it, vi } from 'vitest';
import { isChunkLoadError, reloadOnChunkError } from './chunk-reload';

function fakeWindow() {
  const store = new Map<string, string>();
  return {
    location: { assign: vi.fn() },
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    },
  } as unknown as Window & { location: { assign: ReturnType<typeof vi.fn> } };
}

const chunkError = new TypeError(
  'Failed to fetch dynamically imported module: https://www.123voz.com.br/chunk-X.js',
);

describe('chunk reload', () => {
  it('recognises chunk load failures from Chrome, Firefox and Safari', () => {
    expect(isChunkLoadError(chunkError)).toBe(true);
    expect(isChunkLoadError(new Error('error loading dynamically imported module'))).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false);
  });

  it('reloads the target URL once', () => {
    const win = fakeWindow();
    expect(reloadOnChunkError({ url: '/admin/users', error: chunkError }, win, 1000)).toBe(true);
    expect(win.location.assign).toHaveBeenCalledWith('/admin/users');
  });

  it('does not loop when the same URL fails again right after reloading', () => {
    const win = fakeWindow();
    reloadOnChunkError({ url: '/admin/users', error: chunkError }, win, 1000);
    expect(reloadOnChunkError({ url: '/admin/users', error: chunkError }, win, 3000)).toBe(false);
    expect(win.location.assign).toHaveBeenCalledTimes(1);
    expect(reloadOnChunkError({ url: '/admin/users', error: chunkError }, win, 20_000)).toBe(true);
  });

  it('leaves other navigation errors to the router', () => {
    const win = fakeWindow();
    expect(reloadOnChunkError({ url: '/x', error: new Error('boom') }, win)).toBe(false);
    expect(win.location.assign).not.toHaveBeenCalled();
  });
});
