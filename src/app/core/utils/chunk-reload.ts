import { NavigationError } from '@angular/router';

const CHUNK_ERROR =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk [\w-]+ failed/i;
const GUARD_KEY = 'chunk-reload';
const GUARD_MS = 10_000;

export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return CHUNK_ERROR.test(message);
}

/**
 * A lazy page whose code fails to load (a deploy replaced its chunk, or the
 * network dropped) leaves the router on a blank screen. Load the target URL
 * once from the server instead; if that same URL already reloaded in the last
 * few seconds, stop, so a page that is really broken cannot loop.
 */
export function reloadOnChunkError(
  event: Pick<NavigationError, 'url' | 'error'>,
  win: Pick<Window, 'location' | 'sessionStorage'>,
  now = Date.now(),
): boolean {
  if (!isChunkLoadError(event.error)) return false;
  try {
    const last = JSON.parse(win.sessionStorage.getItem(GUARD_KEY) ?? 'null') as {
      url: string;
      at: number;
    } | null;
    if (last?.url === event.url && now - last.at < GUARD_MS) return false;
    win.sessionStorage.setItem(GUARD_KEY, JSON.stringify({ url: event.url, at: now }));
  } catch {
    // Without storage there is no loop guard, so do not reload.
    return false;
  }
  win.location.assign(event.url);
  return true;
}
