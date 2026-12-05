/**
 * Anonymous usage counts (Umami, cookieless). Off unless VITE_UMAMI_WEBSITE_ID is set at build time.
 *
 * Privacy rule: events carry only coarse, non-identifying values (file format, a size bucket,
 * which poster design). Never names, titles, dates or anything from the viewing history.
 */
type Props = Record<string, string | number | boolean>;
type Umami = { track: (event: string, data?: Props) => void };

export type Event =
  | 'file_loaded' // a real file was parsed
  | 'sample_used' // { from: where the sample was started }
  | 'story_started' // { sample: true/false }
  | 'story_finished' // { sample: true/false }
  | 'poster_downloaded'
  | 'poster_shared'
  | 'poster_copied'
  | 'tip_clicked'
  | 'sample_cta'; // someone on sample data clicked "try yours"

const ID = (import.meta.env.VITE_UMAMI_WEBSITE_ID as string | undefined)?.trim();
const SRC = (import.meta.env.VITE_UMAMI_SRC as string | undefined)?.trim() || 'https://cloud.umami.is/script.js';

export const analyticsOn = Boolean(ID);

export function initAnalytics() {
  if (!ID || typeof document === 'undefined') return;
  // never count local testing (localhost / LAN); any deployed address (vercel.app or your domain) counts
  const h = location.hostname;
  if (h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h.endsWith('.local') || /^(10|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(h)) return;
  const s = document.createElement('script');
  s.defer = true;
  s.src = SRC;
  s.dataset.websiteId = ID;
  s.dataset.doNotTrack = 'true'; // respect the browser's Do Not Track setting
  document.head.appendChild(s);
}

const queue: [Event, Props | undefined][] = [];

export function track(event: Event, data?: Props) {
  if (!ID) return;
  const u = (window as unknown as { umami?: Umami }).umami;
  if (!u) {
    // script still loading: hold a few events and flush shortly
    if (queue.length < 20) queue.push([event, data]);
    setTimeout(flush, 1500);
    return;
  }
  try {
    u.track(event, data);
  } catch {
    /* analytics must never break the app */
  }
}

function flush() {
  const u = (window as unknown as { umami?: Umami }).umami;
  if (!u) return;
  while (queue.length) {
    const [e, d] = queue.shift()!;
    try {
      u.track(e, d);
    } catch {
      /* ignore */
    }
  }
}

/** Bucket a count so small households can't be singled out. */
export const bucket = (n: number) => (n <= 1 ? '1' : n <= 3 ? '2-3' : n <= 5 ? '4-5' : '6+');
