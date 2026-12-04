import type { Enrichment, ParseResult } from '../engine/types';
import { idbGet, idbSet } from './idb';

export const IMG = 'https://image.tmdb.org/t/p/';
export const img = (path: string | undefined, size: 'w92' | 'w185' | 'w342' | 'w500' | 'w780' | 'w1280' | 'original' = 'w342') =>
  path ? `${IMG}${size}${path}` : undefined;

const CACHE_KEY = 'enrich-cache-v1';
type Cache = Record<string, { v: Enrichment | null; t: number }>;
const MAX_AGE = 1000 * 60 * 60 * 24 * 30; // re-check after 30 days
const MISS_AGE = 1000 * 60 * 60 * 24; // "not found" answers are re-checked after a day

let available: Promise<boolean> | null = null;
export function enrichAvailable(): Promise<boolean> {
  if (!available)
    available = fetch('/api/health')
      .then((r) => (r.ok ? r.json() : { tmdb: false }))
      .then((j: { tmdb?: boolean }) => Boolean(j.tmdb))
      .catch(() => false);
  return available;
}

interface Want { key: string; name: string; kind: 'series' | 'film'; year: number }

/** Unique titles across the whole history, most-watched first (those appear in the story). */
export function titlesToEnrich(data: ParseResult): Want[] {
  const m = new Map<string, Want & { n: number }>();
  for (const p of data.plays) {
    if (p.kind === 'unknown' || !p.show) continue;
    const w = m.get(p.titleKey);
    if (w) w.n++;
    else m.set(p.titleKey, { key: p.titleKey, name: p.show, kind: p.kind, year: Number(p.date.slice(0, 4)), n: 1 });
  }
  return [...m.values()].sort((a, b) => b.n - a.n).map(({ n: _n, ...w }) => w);
}

/**
 * Sends TITLES ONLY (plus the year first watched as a matching hint) to our proxy.
 * Calls onUpdate with the growing map as batches arrive.
 */
export async function enrich(data: ParseResult, onUpdate: (m: Record<string, Enrichment>) => void, signal?: AbortSignal) {
  if (!(await enrichAvailable())) return false;
  const cache: Cache = (await idbGet<Cache>(CACHE_KEY)) ?? {};
  const out: Record<string, Enrichment> = {};
  const now = Date.now();
  const want = titlesToEnrich(data);
  const missing: Want[] = [];
  for (const w of want) {
    const c = cache[w.key];
    if (c && now - c.t < (c.v ? MAX_AGE : MISS_AGE)) {
      if (c.v) out[w.key] = c.v;
    } else missing.push(w);
  }
  if (Object.keys(out).length) onUpdate({ ...out });
  const BATCH = 40;
  // every title, least-watched included: the "cancelled after one episode" row is made of them
  let fails = 0;
  for (let i = 0; i < missing.length && i < 3000; i += BATCH) {
    if (signal?.aborted) break;
    const batch = missing.slice(i, i + BATCH);
    try {
      const res = await fetch('/api/enrich', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ titles: batch }),
        signal,
      });
      if (res.status === 429) {
        await new Promise((r) => setTimeout(r, 3000));
        i -= BATCH;
        continue;
      }
      if (!res.ok) {
        // one bad batch (a timeout, say) shouldn't stop the rest; give up only if the server keeps failing
        if (++fails >= 3) break;
        continue;
      }
      const { results } = (await res.json()) as { results: Record<string, Enrichment | null> };
      for (const [k, v] of Object.entries(results)) {
        cache[k] = { v, t: now };
        if (v) out[k] = v;
      }
      onUpdate({ ...out });
      idbSet(CACHE_KEY, cache);
    } catch {
      if (signal?.aborted || ++fails >= 3) break;
    }
  }
  return true;
}

export async function trending(): Promise<{ name: string; poster: string; backdrop: string }[]> {
  if (!(await enrichAvailable())) return [];
  try {
    const r = await fetch('/api/trending');
    return r.ok ? ((await r.json()) as { items: { name: string; poster: string; backdrop: string }[] }).items : [];
  } catch {
    return [];
  }
}
