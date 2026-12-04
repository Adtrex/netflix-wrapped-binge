import type { Row } from './parse';

/**
 * Synthetic "full export" for the "Try with sample data" button.
 * Fake people, real-world show names (names only), deterministic so the demo
 * is the same for everyone. Built to exercise every story episode.
 */
export const SAMPLE_HEADERS = ['Profile Name', 'Start Time', 'Duration', 'Attributes', 'Title', 'Supplemental Video Type', 'Device Type', 'Bookmark', 'Latest Bookmark', 'Country'];

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

export function generateSample(year = new Date().getFullYear()): { rows: Row[]; headers: string[] } {
  const r = rng(2026);
  const rows: Row[] = [];
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const choice = <T,>(a: T[]) => a[Math.floor(r() * a.length)];

  const add = (profile: string, y: number, mo: number, d: number, hour: number, min: number, title: string, durMin: number, device: string) => {
    const local = new Date(y, mo - 1, d, hour, min, int(0, 59));
    const u = local;
    const start = `${u.getUTCFullYear()}-${pad(u.getUTCMonth() + 1)}-${pad(u.getUTCDate())} ${pad(u.getUTCHours())}:${pad(u.getUTCMinutes())}:${pad(u.getUTCSeconds())}`;
    const dur = Math.max(3, Math.round(durMin + (r() - 0.5) * 6));
    rows.push({
      'Profile Name': profile,
      'Start Time': start,
      Duration: `${pad(Math.floor(dur / 60))}:${pad(dur % 60)}:${pad(int(0, 59))}`,
      Attributes: '',
      Title: title,
      'Supplemental Video Type': '',
      'Device Type': device,
      Bookmark: '',
      'Latest Bookmark': '',
      Country: 'NG (Nigeria)',
    });
  };
  const TV = 'Samsung 2021 QLED TV';
  const PHONE = 'Apple iPhone 14';
  const LAPTOP = 'Chrome PC (Cadmium)';
  const TABLET = 'Apple iPad Air';
  const dev = (): string => (r() < 0.5 ? PHONE : r() < 0.7 ? TV : LAPTOP);

  /** Watch episodes of a show sequentially across a list of [month, day, count, hour] sessions. */
  const binge = (profile: string, show: string, seasonEps: number[], sessions: [number, number, number, number][], epMin: number, device = dev, yr = year) => {
    let s = 0;
    let e = 1;
    for (const [mo, d, count, hour] of sessions) {
      let h = hour;
      let m = int(0, 20);
      for (let i = 0; i < count; i++) {
        if (s >= seasonEps.length) return;
        add(profile, yr, mo, d + Math.floor(h / 24), h % 24, m, `${show}: Season ${s + 1}: Episode ${e}`, epMin, device());
        m += epMin + int(1, 6);
        h += Math.floor(m / 60);
        m %= 60;
        e++;
        if (e > seasonEps[s]) {
          s++;
          e = 1;
        }
      }
    }
  };

  // ── ALEX (main profile, a night-owl binger) ──
  // The #1 show: three seasons in about three weeks, with a monster Friday.
  binge('Alex', 'Dark', [10, 8, 8], [
    [3, 6, 3, 21], [3, 7, 2, 22], [3, 8, 4, 20], [3, 10, 2, 23], [3, 13, 9, 19], [3, 14, 3, 0], [3, 15, 2, 21], [3, 17, 1, 23], [3, 20, 4, 22],
  ], 55);
  binge('Alex', 'Squid Game', [9, 7, 6], [[1, 3, 2, 22], [1, 4, 4, 21], [1, 5, 3, 23], [6, 27, 5, 20], [6, 28, 6, 21], [6, 29, 2, 22]], 58);
  binge('Alex', 'Wednesday', [8, 8], [[9, 5, 4, 20], [9, 6, 4, 21], [9, 12, 3, 22], [9, 13, 5, 21]], 50);
  binge('Alex', 'Mindhunter', [10, 9], [[10, 16, 3, 23], [10, 17, 4, 22], [10, 24, 2, 0], [10, 25, 3, 23]], 60);
  binge('Alex', 'Kingdom', [6, 6], [[11, 7, 4, 21], [11, 8, 5, 22]], 47);
  binge('Alex', 'Lupin', [5, 5, 7], [[4, 11, 3, 21], [4, 12, 4, 20], [4, 18, 3, 22]], 46);
  binge('Alex', 'Black Mirror', [6, 6, 5], [[2, 14, 2, 22], [2, 21, 2, 1], [5, 9, 3, 23]], 60);
  binge('Alex', 'The Queen\'s Gambit', [7], [[8, 1, 4, 20], [8, 2, 3, 21]], 58);
  binge('Alex', 'Arcane', [9, 9], [[12, 1, 3, 22]], 40);

  // A streak in May: something every night for 17 days.
  const streakShows = ['Narcos', 'Ozark', 'Peaky Blinders'];
  for (let i = 0; i < 17; i++) {
    const d = 1 + i;
    const show = streakShows[Math.floor(i / 6)];
    add('Alex', year, 5, d, int(21, 23), int(0, 50), `${show}: Season 1: Episode ${(i % 6) + 1}`, 52, choice([TV, PHONE]));
  }

  // Comfort rewatch: the same episode on many separate days (plus last year).
  for (const [mo, d] of [[1, 20], [3, 29], [6, 2], [8, 23], [10, 31], [11, 28]] as const)
    add('Alex', year, mo, d, int(22, 23), int(0, 40), 'Sex Education: Season 1: Episode 1', 52, PHONE);
  add('Alex', year - 1, 12, 30, 23, 10, 'Sex Education: Season 1: Episode 1', 52, PHONE);

  // Cancelled after one episode
  const pilots = ['The Witcher', 'Emily in Paris', 'Shadow and Bone', 'Bridgerton', '3 Body Problem', 'The Umbrella Academy', 'Locke & Key'];
  pilots.forEach((p, i) => add('Alex', year, 1 + ((i * 2) % 11), 2 + i * 3, int(20, 23), int(0, 50), `${p}: Season 1: Episode 1`, 50, dev()));

  // Films, scattered, often late
  const films = ['Glass Onion', 'The Irishman', 'Extraction', 'Roma', 'The Gray Man', 'Don\'t Look Up', 'Red Notice', 'Marriage Story', 'Enola Holmes', 'Bird Box', 'The Old Guard', 'Nimona', 'Leave the World Behind', 'All Quiet on the Western Front', 'The Platform', 'Rebel Moon', 'Murder Mystery'];
  films.forEach((f, i) => add('Alex', year, 1 + (i % 12), int(1, 27), choice([20, 21, 22, 23, 0, 1]), int(0, 50), f, int(95, 150), choice([TV, LAPTOP, TV])));

  // Filler: random single nights through the year
  const filler = ['Formula 1: Drive to Survive', 'Love Is Blind', 'Money Heist', 'Stranger Things', 'The Crown', 'One Piece'];
  for (let i = 0; i < 40; i++) {
    const show = choice(filler);
    add('Alex', year, int(1, 11), int(1, 27), choice([19, 21, 22, 23, 0, 1, 2]), int(0, 50), `${show}: Season ${int(1, 2)}: Episode ${int(1, 8)}`, 50, dev());
  }

  // Previous season (for the year picker)
  binge('Alex', 'Money Heist', [9, 6, 8, 8], [[2, 3, 5, 21], [2, 4, 6, 20], [2, 10, 8, 19], [2, 11, 5, 21], [3, 2, 6, 20]], 50, dev, year - 1);
  binge('Alex', 'Stranger Things', [8, 9], [[7, 4, 4, 21], [7, 5, 5, 20], [7, 11, 4, 22]], 55, dev, year - 1);
  ['Glass Onion', 'Roma', 'Hustle'].forEach((f, i) => add('Alex', year - 1, 5 + i, 12, 21, 0, f, 120, TV));

  // ── SAM (weekend viewer) ──
  binge('Sam', 'The Crown', [10, 10], [[2, 7, 4, 14], [2, 8, 5, 13], [3, 21, 4, 15], [3, 22, 5, 14]], 55, () => TV);
  binge('Sam', 'Bridgerton', [8, 8], [[5, 16, 4, 15], [5, 17, 4, 16], [6, 13, 4, 14]], 60, () => TABLET);
  binge('Sam', 'Love Is Blind', [10, 10], [[9, 19, 5, 19], [9, 20, 6, 18], [10, 4, 4, 19]], 55, () => TV);
  ['Marriage Story', 'Enola Holmes', 'The Old Guard'].forEach((f, i) => add('Sam', year, 3 + i * 3, 9, 20, 0, f, 120, TV));

  // ── KIDS ──
  binge('Kids', 'Avatar: The Last Airbender', [20, 20], [[1, 10, 4, 16], [1, 17, 5, 15], [4, 5, 6, 10], [7, 12, 5, 11], [8, 9, 5, 10]], 23, () => TABLET);
  binge('Kids', 'Gabby\'s Dollhouse', [10], [[6, 1, 4, 9], [6, 8, 3, 9]], 24, () => TABLET);

  // Noise the parser must drop: trailers and autoplay previews
  for (let i = 0; i < 12; i++) {
    const row = { ...rows[int(0, rows.length - 1)] };
    row['Supplemental Video Type'] = choice(['TRAILER', 'HOOK', 'TEASER_TRAILER']);
    row.Duration = '00:00:42';
    rows.push(row);
  }

  return { rows: rows.reverse(), headers: SAMPLE_HEADERS };
}
