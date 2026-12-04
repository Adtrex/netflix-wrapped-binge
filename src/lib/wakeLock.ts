import { useEffect } from 'react';

type Sentinel = { release(): Promise<void>; addEventListener(t: 'release', f: () => void): void };
type WakeLockNav = Navigator & { wakeLock?: { request(type: 'screen'): Promise<Sentinel> } };

/**
 * Keeps the phone screen on while `active` (like a video player does), so the story
 * doesn't get cut off by auto-lock. The browser drops the lock whenever the tab is
 * hidden, so it is asked for again when the tab comes back. Browsers without the
 * Screen Wake Lock API (and insecure http pages) just behave as before.
 */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    const wl = (navigator as WakeLockNav).wakeLock;
    if (!active || !wl) return;
    let lock: Sentinel | null = null;
    let gone = false;
    const get = async () => {
      if (gone || lock || document.visibilityState !== 'visible') return;
      try {
        const l = await wl.request('screen');
        if (gone) return void l.release().catch(() => {});
        lock = l;
        l.addEventListener('release', () => { if (lock === l) lock = null; });
      } catch {
        // refused (battery saver, permissions policy…): nothing to do
      }
    };
    const onVis = () => void get();
    get();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', onVis);
      lock?.release().catch(() => {});
      lock = null;
    };
  }, [active]);
}
