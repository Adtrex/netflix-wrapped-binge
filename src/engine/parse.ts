import type { FileFormat, Kind, ParseResult, Play } from './types';

export const SEASON_RE =
  /^(Season|Limited Series|Part|Book|Volume|Vol\.|Series|Collection|Chapter|Temporada|Saison|Staffel)\b/i;
/** A last part that can only be an episode: "Episode 4", or "Pilot" (e.g. "Gotham: Pilot", with no season label). */
export const EPISODE_RE = /^(?:(?:Episode|Ep\.?|Épisode|Episodio|Folge)\s*\d+|(?:The\s+)?Pilot(?:\s+Episode)?|Piloto|Pilote)$/i;

export type Row = Record<string, string | undefined>;

export interface RawTitle {
  kind: Kind | 'maybe';
  show?: string;
  season?: string | null;
  episode?: string;
  title?: string;
  parts: string[];
}

/** First-pass title parser (see spec §18.5). */
export function parseTitle(raw: string): RawTitle {
  const t = (raw ?? '').trim();
  if (!t || t.startsWith(':')) return { kind: 'unknown', parts: [] };
  const parts = t.split(': ').map((p) => p.trim());
  // "Stranger Things: Stranger Things 5: Chapter Eight" → the show name + a number is a season label
  const numbered = new RegExp('^' + parts[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+\\d+$', 'i');
  const s = parts.findIndex((p, i) => i > 0 && (SEASON_RE.test(p) || numbered.test(p)));
  if (s > 0) {
    // The season may have its own subtitle ("Book Four: Balance: The Last Stand")
    const rest = parts.slice(s + 1);
    const labelled = rest.length > 1 && /^(Chapter|Episode|Ep\.?)\s/i.test(rest[0]);
    const episode = labelled ? rest.join(': ') : rest.length ? rest[rest.length - 1] : parts[s];
    const seasonSub = !labelled && rest.length > 1 ? ': ' + rest.slice(0, -1).join(': ') : '';
    return {
      kind: 'series',
      show: parts.slice(0, s).join(': '),
      season: parts[s] + seasonSub,
      episode,
      parts,
    };
  }
  if (parts.length >= 2 && EPISODE_RE.test(parts[parts.length - 1])) {
    return { kind: 'series', show: parts.slice(0, -1).join(': '), season: null, episode: parts[parts.length - 1], parts };
  }
  return { kind: 'maybe', title: t, parts };
}

const key = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** Second pass: decide "maybe" titles using how often their prefix repeats. */
export function resolveTitles(raws: string[]): Map<string, Omit<Play, 'date' | 'ts'>> {
  const parsed = new Map<string, RawTitle>();
  const prefixCount = new Map<string, number>();
  const knownSeries = new Set<string>();
  for (const r of raws) {
    if (parsed.has(r)) continue;
    const p = parseTitle(r);
    parsed.set(r, p);
    if (p.kind === 'series' && p.show) knownSeries.add(key(p.show));
  }
  // Count prefixes over occurrences (not unique titles) of unique maybe-titles
  const uniqMaybe = new Set<string>();
  for (const [r, p] of parsed) {
    if (p.kind === 'maybe' && p.parts.length >= 2) {
      uniqMaybe.add(r);
      const k = key(p.parts[0]);
      prefixCount.set(k, (prefixCount.get(k) ?? 0) + 1);
    }
  }
  const out = new Map<string, Omit<Play, 'date' | 'ts'>>();
  for (const [r, p] of parsed) {
    let kind: Kind;
    let show: string | undefined;
    let season: string | null | undefined = null;
    let episode: string | undefined;
    if (p.kind === 'unknown') {
      kind = 'unknown';
    } else if (p.kind === 'series') {
      kind = 'series';
      show = p.show;
      season = p.season ?? null;
      episode = p.episode;
    } else {
      const prefix = p.parts[0];
      const repeats = (prefixCount.get(key(prefix)) ?? 0) >= 3 || knownSeries.has(key(prefix));
      if (p.parts.length >= 3) {
        // "Terror Tuesday: Extreme: Viral Curse" → sub-series grouping
        kind = 'series';
        show = prefix;
        season = p.parts.slice(1, -1).join(': ');
        episode = p.parts[p.parts.length - 1];
      } else if (p.parts.length === 2 && repeats) {
        kind = 'series';
        show = prefix;
        season = null;
        episode = p.parts[1];
      } else {
        kind = 'film';
        show = p.title;
      }
    }
    const name = show ?? '';
    const titleKey = kind === 'unknown' ? '__unknown__' : key(name);
    out.set(r, {
      raw: r,
      kind,
      show: name || undefined,
      season,
      episode,
      titleKey,
      epKey: kind === 'series' ? `${titleKey}|${key(season ?? '')}|${key(episode ?? '')}` : titleKey,
    });
  }
  return out;
}

export function detectFormat(headers: string[]): FileFormat | null {
  const h = headers.map((x) => x.trim().toLowerCase());
  if (h.includes('start time') && h.includes('title')) return 'full';
  if (h.includes('title') && h.includes('date')) return 'quick';
  return null;
}

/** Work out M/D/Y vs D/M/Y (vs Y-M-D) by checking which reading is valid across the whole file. */
export function detectDateOrder(dates: string[], localeHint = 'en-US'): 'MDY' | 'DMY' | 'YMD' {
  let mdyOk = true;
  let dmyOk = true;
  let ymd = 0;
  for (const d of dates) {
    const parts = d.trim().split(/[/.\-]/).map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) continue;
    if (String(d.trim().split(/[/.\-]/)[0]).length === 4) {
      ymd++;
      continue;
    }
    const [a, b] = parts;
    if (a > 12 || b > 31) mdyOk = false;
    if (b > 12 || a > 31) dmyOk = false;
  }
  if (ymd > dates.length / 2) return 'YMD';
  if (mdyOk && !dmyOk) return 'MDY';
  if (dmyOk && !mdyOk) return 'DMY';
  return /^en-(US|PH)|^en$/i.test(localeHint) ? 'MDY' : 'DMY';
}

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

export function parseQuickDate(s: string, order: 'MDY' | 'DMY' | 'YMD'): string | null {
  const parts = s.trim().split(/[/.\-]/).map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  let y: number, m: number, d: number;
  if (order === 'YMD') [y, m, d] = parts;
  else if (order === 'MDY') [m, d, y] = parts;
  else [d, m, y] = parts;
  if (y < 100) y += 2000;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return isoDate(y, m, d);
}

function durationToSec(s?: string): number | undefined {
  if (!s) return undefined;
  const p = s.split(':').map(Number);
  if (p.some(Number.isNaN)) return undefined;
  return p.reduce((acc, v) => acc * 60 + v, 0);
}

export function normalizeDevice(d?: string): string | undefined {
  if (!d) return undefined;
  const s = d.toLowerCase();
  if (/iphone|android phone|phone|mobile/.test(s) && !/tablet|ipad/.test(s)) return 'Phone';
  if (/ipad|tablet|kindle|fire hd/.test(s)) return 'Tablet';
  if (/playstation|ps4|ps5|xbox|nintendo|switch/.test(s)) return 'Console';
  if (/chrome pc|mac|windows|pc|browser|safari|firefox|edge|cadmium|laptop/.test(s)) return 'Computer';
  if (/tv|roku|fire stick|firetv|chromecast|apple tv|android tv|sony|samsung|lg|vizio|hisense|tcl|stb|set top|panasonic|philips/.test(s))
    return 'TV';
  return 'Other';
}

export interface ParseOptions {
  locale?: string;
  onProgress?: (n: number, sampleTitle?: string) => void;
}

/** Turn CSV rows (from either Netflix export) into normalized plays. */
export function parseRows(rows: Row[], headers: string[], opts: ParseOptions = {}): ParseResult {
  const format = detectFormat(headers);
  if (!format) throw new Error('BNG-404');
  const get = (r: Row, name: string) => {
    const k = Object.keys(r).find((x) => x.trim().toLowerCase() === name);
    return k ? (r[k] ?? '').trim() : '';
  };

  const titles: string[] = [];
  const kept: { row: Row; i: number }[] = [];
  let dropped = 0;
  rows.forEach((row, i) => {
    if (format === 'full') {
      const supp = get(row, 'supplemental video type');
      const dur = durationToSec(get(row, 'duration'));
      if (supp || (dur !== undefined && dur < 120)) {
        dropped++;
        return;
      }
    }
    const title = get(row, 'title');
    titles.push(title);
    kept.push({ row, i });
  });

  const resolved = resolveTitles(titles);
  let order: 'MDY' | 'DMY' | 'YMD' | undefined;
  if (format === 'quick') order = detectDateOrder(kept.map((k) => get(k.row, 'date')), opts.locale);

  const plays: Play[] = [];
  const profiles = new Set<string>();
  let untitled = 0;
  const n = kept.length;
  kept.forEach(({ row }, idx) => {
    const title = get(row, 'title');
    const base = resolved.get(title)!;
    let date: string | null = null;
    let ts = 0;
    let hour: number | undefined;
    let minute: number | undefined;
    if (format === 'full') {
      const st = get(row, 'start time');
      const d = new Date(st.replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(st) ? '' : 'Z'));
      if (Number.isNaN(d.getTime())) return;
      ts = d.getTime();
      date = isoDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
      hour = d.getHours();
      minute = hour * 60 + d.getMinutes();
    } else {
      date = parseQuickDate(get(row, 'date'), order!);
      if (!date) return;
      const [y, m, dd] = date.split('-').map(Number);
      // File is newest-first: later rows on the same day happened earlier.
      ts = new Date(y, m - 1, dd).getTime() + (n - idx);
    }
    const profile = format === 'full' ? get(row, 'profile name') || undefined : undefined;
    if (profile) profiles.add(profile);
    if (base.kind === 'unknown') untitled++;
    plays.push({
      ...base,
      date,
      ts,
      hour,
      minute,
      durationSec: format === 'full' ? durationToSec(get(row, 'duration')) : undefined,
      device: format === 'full' ? normalizeDevice(get(row, 'device type')) : undefined,
      profile,
    });
    if (opts.onProgress && idx % 250 === 0) opts.onProgress(idx, base.show);
  });
  plays.sort((a, b) => a.ts - b.ts);
  const years = [...new Set(plays.map((p) => Number(p.date.slice(0, 4))))].sort((a, b) => a - b);
  return { format, plays, profiles: [...profiles].sort(), years, dropped, untitled, dateOrder: order };
}
