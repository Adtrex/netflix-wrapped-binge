/**
 * Binge Tape enrichment proxy (spec §19, §21.5, §22).
 * The only server code: receives show TITLES ONLY (never dates or history),
 * looks them up on TMDB, and returns trimmed artwork + metadata.
 * Written against the Fetch API so it runs on Vercel Edge, Cloudflare Workers and the Vite dev server.
 */

type Kind = 'series' | 'film';
interface InTitle { key: string; name: string; kind: Kind; year?: number }

const API = 'https://api.themoviedb.org/3';
const MAX_TITLES = 50;
const cache = new Map<string, unknown>();
const hits = new Map<string, { n: number; t: number }>();

const env = (k: string): string | undefined =>
  (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env?.[k];

function json(data: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', ...extra },
  });
}

async function tmdb<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  // Accept either credential in either variable: v4 tokens are long JWTs (eyJ…),
  // v3 keys are 32 hex chars and must go in the query string instead.
  const creds = [env('TMDB_TOKEN'), env('TMDB_API_KEY')].map((v) => (v || '').trim()).filter(Boolean);
  const token = creds.find((v) => v.startsWith('eyJ'));
  const key = creds.find((v) => !v.startsWith('eyJ'));
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  if (!token && key) url.searchParams.set('api_key', key);
  const ck = url.toString();
  if (cache.has(ck)) return cache.get(ck) as T;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}`, accept: 'application/json' } : { accept: 'application/json' } });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw new Error(`TMDB ${res.status}`);
    const data = (await res.json()) as T;
    if (cache.size > 5000) cache.clear();
    cache.set(ck, data);
    return data;
  }
  throw new Error('TMDB rate limited');
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

interface SearchHit { id: number; name?: string; title?: string; original_name?: string; original_title?: string; popularity: number; first_air_date?: string; release_date?: string; poster_path?: string | null }
interface Img { file_path: string; iso_639_1: string | null; vote_average: number; vote_count: number; aspect_ratio: number; width: number }

function best(list: SearchHit[], name: string, year?: number) {
  const n = norm(name);
  let top: { hit: SearchHit; score: number; exact: boolean } | null = null;
  list.slice(0, 10).forEach((hit, i) => {
    const titles = [hit.name, hit.title, hit.original_name, hit.original_title].filter(Boolean).map((x) => norm(x!));
    const exact = titles.includes(n);
    const partial = !exact && titles.some((t) => t.startsWith(n) || n.startsWith(t));
    const y = Number((hit.first_air_date || hit.release_date || '').slice(0, 4)) || undefined;
    let score = (exact ? 3 : partial ? 1.2 : 0) + Math.log10(1 + hit.popularity) * 0.6 - i * 0.15;
    if (year && y && y > year) score -= 4; // can't have watched it before it existed
    if (!hit.poster_path) score -= 0.5;
    if (!top || score > top.score) top = { hit, score, exact };
  });
  return top as { hit: SearchHit; score: number; exact: boolean } | null;
}

function pickImage(list: Img[] = [], prefer: (string | null)[], opts: { wide?: boolean } = {}) {
  const rank = (i: Img) => {
    const li = prefer.indexOf(i.iso_639_1);
    return (li === -1 ? 10 : li) * 100 - i.vote_average * 5 - Math.log10(1 + i.vote_count) - (opts.wide && i.aspect_ratio > 2 ? 3 : 0);
  };
  return [...list].sort((a, b) => rank(a) - rank(b))[0]?.file_path;
}

async function enrichOne(t: InTitle) {
  const order: ('tv' | 'movie')[] = t.kind === 'series' ? ['tv', 'movie'] : ['movie', 'tv'];
  for (const type of order) {
    const res = await tmdb<{ results: SearchHit[] }>(`/search/${type}`, { query: t.name, include_adult: 'false' });
    const b = best(res.results ?? [], t.name, t.year);
    if (!b || b.score < 0.8) continue;
    const d = await tmdb<Record<string, any>>(`/${type}/${b.hit.id}`, {
      append_to_response: 'images,credits',
      include_image_language: 'en,null,ko,ja,es,fr,de',
    });
    const lang: string = d.original_language;
    const isTv = type === 'tv';
    return {
      id: d.id,
      type,
      name: d.name ?? d.title,
      poster: pickImage(d.images?.posters, ['en', lang, null]) ?? d.poster_path ?? undefined,
      backdrop: pickImage(d.images?.backdrops, [null, 'en', lang]) ?? d.backdrop_path ?? undefined,
      logo: pickImage(d.images?.logos, ['en', lang], { wide: true }),
      genres: (d.genres ?? []).map((g: { name: string }) => g.name),
      language: lang,
      countries: isTv ? d.origin_country ?? [] : (d.production_countries ?? []).map((c: { iso_3166_1: string }) => c.iso_3166_1),
      year: Number((d.first_air_date ?? d.release_date ?? '').slice(0, 4)) || undefined,
      runtimeMin: isTv ? d.episode_run_time?.[0] ?? d.last_episode_to_air?.runtime ?? undefined : d.runtime || undefined,
      episodes: isTv ? d.number_of_episodes : undefined,
      seasons: isTv ? d.number_of_seasons : undefined,
      cast: (d.credits?.cast ?? []).slice(0, 4).map((c: { name: string }) => c.name),
      popularity: d.popularity,
      rating: d.vote_average,
      confidence: b.exact ? 0.92 : 0.65,
    };
  }
  return null;
}

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        // a failed lookup is undefined (left out of the reply) so the client retries it later; null means "not on TMDB"
        out[idx] = await fn(items[idx]).catch(() => undefined as R);
      }
    }),
  );
  return out;
}

function limited(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? req.headers.get('cf-connecting-ip') ?? 'local';
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.t > 60_000) {
    hits.set(ip, { n: 1, t: now });
    return false;
  }
  h.n++;
  return h.n > 40; // 40 batches / minute / IP
}

export async function route(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');
  if (req.method === 'OPTIONS') return json(null, 204, { 'access-control-allow-methods': 'GET,POST', 'access-control-allow-headers': 'content-type' });
  const configured = Boolean(env('TMDB_TOKEN') || env('TMDB_API_KEY'));

  if (path === '/api/health') return json({ tmdb: configured });
  if (!configured) return json({ error: 'TMDB is not configured on the server.' }, 503);
  if (limited(req)) return json({ error: 'Too many requests' }, 429);

  if (path === '/api/enrich' && req.method === 'POST') {
    let body: { titles?: InTitle[] };
    try {
      body = await req.json();
    } catch {
      return json({ error: 'Bad JSON' }, 400);
    }
    const titles = (body.titles ?? [])
      .filter((t) => t && typeof t.name === 'string' && t.name.length < 200)
      .slice(0, MAX_TITLES)
      .map((t) => ({ key: String(t.key).slice(0, 200), name: t.name, kind: t.kind === 'film' ? 'film' : 'series', year: Number(t.year) || undefined }) as InTitle);
    const results = await pool(titles, 6, enrichOne);
    const out: Record<string, unknown> = {};
    titles.forEach((t, i) => (out[t.key] = results[i]));
    return json({ results: out }, 200, { 'cache-control': 'no-store' });
  }

  if (path === '/api/trending') {
    const data = await tmdb<{ results: Record<string, any>[] }>('/trending/tv/week');
    const items = (data.results ?? [])
      .filter((r) => r.backdrop_path && r.poster_path)
      .slice(0, 8)
      .map((r) => ({ name: r.name ?? r.title, poster: r.poster_path, backdrop: r.backdrop_path }));
    return json({ items }, 200, { 'cache-control': 'public, s-maxage=86400, max-age=3600' });
  }

  return json({ error: 'Not found' }, 404);
}
