/**
 * Each page is its own file, and a new release replaces those files. A tab left open across a release then asks
 * for one that is gone. Reloading once fetches the new version, so nobody has to do it by hand.
 */
const KEY = 'finsage:reloaded-at';
const ONCE_PER_MS = 30_000;

export interface PageEnvironment { online: boolean; storage: Pick<Storage, 'getItem' | 'setItem'>; reload: () => void; now: number }

const browser = (): PageEnvironment => ({ online: navigator.onLine, storage: sessionStorage, reload: () => window.location.reload(), now: Date.now() });

export async function loadPage<T>(load: () => Promise<T>, environment: () => PageEnvironment = browser): Promise<T> {
  try {
    return await load();
  } catch (problem) {
    let reloading = false;
    try {
      const { online, storage, reload, now } = environment();
      // Offline, or already reloaded a moment ago: show the error instead of going round in circles.
      if (online && now - Number(storage.getItem(KEY) ?? 0) > ONCE_PER_MS) {
        storage.setItem(KEY, String(now));
        reloading = true;
        reload();
      }
    } catch {
      // Without browser storage there is no safe way to reload only once.
    }
    console.error('Page file missing:', problem);
    // Keep the loading spinner up until the new page takes over.
    if (reloading) return new Promise<T>(() => {});
    throw new Error('This page could not be loaded. Check your connection, then try again.');
  }
}
