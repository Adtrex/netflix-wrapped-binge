import type { DayStat, Enrichment, EpisodeId, ParseResult, Play, Stats, TitleStat } from './types';
import { pickPersonas } from './personas';
import { buildInsights } from './insights';

export const AVG_EPISODE_SEC = 45 * 60;
export const AVG_FILM_SEC = 110 * 60;

const DAY = 86400000;
export const dayNum = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / DAY;
};
export const weekday = (iso: string) => new Date(dayNum(iso) * DAY).getUTCDay();
export const fromDayNum = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);

export interface StatsOptions {
  year: number;
  profile?: string | null;
  enrich?: Map<string, Enrichment> | Record<string, Enrichment>;
}

function getEnrich(e: StatsOptions['enrich'], key: string): Enrichment | undefined {
  if (!e) return undefined;
  return e instanceof Map ? e.get(key) : e[key];
}

export function playSeconds(p: Play, en?: Enrichment): number {
  if (p.durationSec !== undefined) return p.durationSec;
  if (en?.runtimeMin && en.confidence >= 0.6) return en.runtimeMin * 60;
  return p.kind === 'film' ? AVG_FILM_SEC : AVG_EPISODE_SEC;
}

export function computeStats(data: ParseResult, opts: StatsOptions): Stats {
  const { year } = opts;
  const profile = opts.profile ?? null;
  const all = profile ? data.plays.filter((p) => p.profile === profile) : data.plays;
  const plays = all.filter((p) => p.date.startsWith(String(year)));
  const sec = (p: Play) => playSeconds(p, getEnrich(opts.enrich, p.titleKey));

  // ── Titles ───────────────────────────────────────────────
  const map = new Map<string, TitleStat>();
  const eps = new Map<string, Set<string>>();
  const seasons = new Map<string, Set<string>>();
  for (const p of plays) {
    if (p.kind === 'unknown') continue;
    let t = map.get(p.titleKey);
    if (!t) {
      t = { key: p.titleKey, name: p.show ?? p.raw, kind: p.kind === 'series' ? 'series' : 'film', plays: 0, episodes: 0, seasons: [], seconds: 0, firstSeen: p.date, lastSeen: p.date, list: [] };
      map.set(p.titleKey, t);
      eps.set(p.titleKey, new Set());
      seasons.set(p.titleKey, new Set());
    }
    t.plays++;
    t.seconds += sec(p);
    t.lastSeen = p.date;
    t.list.push(p);
    if (p.kind === 'series') {
      t.kind = 'series';
      eps.get(p.titleKey)!.add(p.epKey);
      if (p.season) seasons.get(p.titleKey)!.add(p.season);
    }
  }
  for (const t of map.values()) {
    t.episodes = eps.get(t.key)!.size;
    t.seasons = [...seasons.get(t.key)!];
  }
  const titles = [...map.values()];
  const top = [...titles].sort((a, b) => b.plays - a.plays || b.seconds - a.seconds || a.firstSeen.localeCompare(b.firstSeen));

  // ── Totals ───────────────────────────────────────────────
  const dates = new Set(plays.map((p) => p.date));
  const activeDates = [...dates].sort();
  const totalSec = plays.reduce((s, p) => s + sec(p), 0);
  const totals = {
    plays: plays.length,
    titles: titles.length,
    episodes: plays.filter((p) => p.kind === 'series').length,
    films: plays.filter((p) => p.kind === 'film').length,
    days: dates.size,
    seconds: totalSec,
    estimated: data.format === 'quick',
    untitled: plays.filter((p) => p.kind === 'unknown').length,
  };

  // ── Time distributions ───────────────────────────────────
  const byMonth = Array(12).fill(0);
  const byWeekday = Array(7).fill(0);
  const byHour = data.format === 'full' ? Array(24).fill(0) : undefined;
  let night = 0;
  let friSun = 0;
  let satSun = 0;
  for (const p of plays) {
    byMonth[Number(p.date.slice(5, 7)) - 1]++;
    const wd = weekday(p.date);
    byWeekday[wd]++;
    if (wd === 5 || wd === 6 || wd === 0) friSun += sec(p);
    if (wd === 6 || wd === 0) satSun += sec(p);
    if (byHour && p.hour !== undefined) {
      byHour[p.hour] += sec(p) / 60;
      if (p.hour >= 23 || p.hour < 4) night += sec(p);
    }
  }
  const busiestMonth = byMonth.indexOf(Math.max(...byMonth));
  const activeMonths = byMonth.map((v, i) => [v, i] as const).filter(([v]) => v > 0);
  let quietestMonth = busiestMonth;
  if (activeMonths.length) {
    const firstM = activeMonths[0][1];
    const lastM = activeMonths[activeMonths.length - 1][1];
    const range: (readonly [number, number])[] = [];
    for (let i = firstM; i <= lastM; i++) range.push([byMonth[i], i] as const);
    const candidates = range.length > 2 ? range.slice(0, -1) : range; // the last month is usually partial
    quietestMonth = candidates.reduce((a, b) => (b[0] < a[0] ? b : a))[1];
  }

  // ── Biggest day ──────────────────────────────────────────
  const byDay = new Map<string, Play[]>();
  for (const p of plays) {
    if (p.kind === 'unknown') continue;
    (byDay.get(p.date) ?? byDay.set(p.date, []).get(p.date)!).push(p);
  }
  let biggestDay: DayStat | undefined;
  for (const [date, list] of byDay) {
    const counts = new Map<string, number>();
    for (const p of list) counts.set(p.show ?? p.raw, (counts.get(p.show ?? p.raw) ?? 0) + 1);
    const [topShow, topShowPlays] = [...counts].sort((a, b) => b[1] - a[1])[0];
    const cand: DayStat = { date, plays: list.length, topShow, topShowPlays, titles: [...counts.keys()] };
    if (!biggestDay || cand.topShowPlays > biggestDay.topShowPlays || (cand.topShowPlays === biggestDay.topShowPlays && cand.plays > biggestDay.plays))
      biggestDay = cand;
  }

  // ── Streak ───────────────────────────────────────────────
  let best = { length: 0, start: undefined as string | undefined, end: undefined as string | undefined };
  let runStart = 0;
  for (let i = 0; i < activeDates.length; i++) {
    if (i > 0 && dayNum(activeDates[i]) - dayNum(activeDates[i - 1]) !== 1) runStart = i;
    const len = i - runStart + 1;
    if (len > best.length) best = { length: len, start: activeDates[runStart], end: activeDates[i] };
  }
  const streakDays: string[] = [];
  if (best.start) for (let d = dayNum(best.start); d <= dayNum(best.end!); d++) streakDays.push(fromDayNum(d));

  // ── Rewatches (key = show+season+episode, across distinct days) ──
  const seenBefore = new Map<string, string>(); // epKey -> first date ever
  for (const p of all) if (p.kind !== 'unknown' && !seenBefore.has(p.epKey)) seenBefore.set(p.epKey, p.date);
  let rewatchPlays = 0;
  const epDays = new Map<string, Set<string>>();
  const epSample = new Map<string, Play>();
  for (const p of plays) {
    if (p.kind === 'unknown') continue;
    if (seenBefore.get(p.epKey)! < p.date) rewatchPlays++;
    (epDays.get(p.epKey) ?? epDays.set(p.epKey, new Set()).get(p.epKey)!).add(p.date);
    epSample.set(p.epKey, p);
  }
  let rewatch: Stats['rewatch'];
  const priorEps = new Set(all.filter((p) => p.date < `${year}-01-01`).map((p) => p.epKey));
  for (const [k, days] of epDays) {
    const prior = priorEps.has(k) ? 1 : 0;
    const times = days.size + prior;
    if (times >= 2 && (!rewatch || times > rewatch.times)) {
      const p = epSample.get(k)!;
      rewatch = {
        title: map.get(p.titleKey)!,
        label: p.kind === 'series' ? [p.season, p.episode].filter(Boolean).join(', ') : p.show ?? p.raw,
        times,
        isFilm: p.kind === 'film',
      };
    }
  }

  // ── Cancelled after one episode ──────────────────────────
  const everEps = new Map<string, Set<string>>();
  const firstEver = new Map<string, string>();
  for (const p of all) {
    if (p.kind !== 'series') continue;
    (everEps.get(p.titleKey) ?? everEps.set(p.titleKey, new Set()).get(p.titleKey)!).add(p.epKey);
    if (!firstEver.has(p.titleKey)) firstEver.set(p.titleKey, p.date);
  }
  const lastDataDay = all.length ? all[all.length - 1].date : `${year}-12-31`;
  const cancelled = titles
    .filter((t) => t.kind === 'series' && everEps.get(t.key)!.size === 1 && firstEver.get(t.key)!.startsWith(String(year)))
    .filter((t) => dayNum(lastDataDay) - dayNum(t.lastSeen) >= 0)
    .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen));

  // ── Continue watching (stopped mid-way) ──────────────────
  const yearEnd = activeDates[activeDates.length - 1] ?? `${year}-12-31`;
  const continueWatching = titles
    .filter((t) => t.kind === 'series' && t.episodes >= 2)
    .filter((t) => {
      const en = getEnrich(opts.enrich, t.key);
      const watched = everEps.get(t.key)?.size ?? t.episodes;
      if (en?.episodes && en.confidence >= 0.6) return watched < en.episodes * 0.9;
      return dayNum(yearEnd) - dayNum(t.lastSeen) >= 14 || t === top[0];
    })
    .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))
    .slice(0, 14);

  // ── Binged in a weekend ──────────────────────────────────
  const wk = new Map<string, number>();
  for (const p of plays) {
    if (p.kind !== 'series') continue;
    const wd = weekday(p.date);
    if (wd !== 5 && wd !== 6 && wd !== 0) continue;
    const fri = dayNum(p.date) - ((wd + 2) % 7);
    const k = `${p.titleKey}|${fri}`;
    wk.set(k, (wk.get(k) ?? 0) + 1);
  }
  const weekendKeys = new Set([...wk].filter(([, n]) => n >= 4).map(([k]) => k.split('|')[0]));
  const weekendBinges = top.filter((t) => weekendKeys.has(t.key));

  // ── Late night picks (full export) ───────────────────────
  const lateKeys = new Map<string, number>();
  for (const p of plays) if (p.hour !== undefined && p.hour < 5 && p.kind !== 'unknown') lateKeys.set(p.titleKey, (lateKeys.get(p.titleKey) ?? 0) + 1);
  const lateNight = [...lateKeys].sort((a, b) => b[1] - a[1]).map(([k]) => map.get(k)!).filter(Boolean);

  // ── Devices & household ──────────────────────────────────
  let devices: Stats['devices'];
  if (data.format === 'full') {
    const d = new Map<string, number>();
    for (const p of plays) if (p.device) d.set(p.device, (d.get(p.device) ?? 0) + sec(p));
    const tot = [...d.values()].reduce((a, b) => a + b, 0) || 1;
    devices = [...d].map(([name, seconds]) => ({ name, seconds, share: seconds / tot })).sort((a, b) => b.seconds - a.seconds);
    if (!devices.length) devices = undefined;
  }
  let household: Stats['household'];
  if (!profile && data.profiles.length > 1) {
    household = data.profiles
      .map((pr) => {
        const ps = plays.filter((p) => p.profile === pr);
        const c = new Map<string, number>();
        for (const p of ps) if (p.show) c.set(p.show, (c.get(p.show) ?? 0) + 1);
        return {
          profile: pr,
          plays: ps.length,
          seconds: ps.reduce((s, p) => s + sec(p), 0),
          top: [...c].sort((a, b) => b[1] - a[1])[0]?.[0],
        };
      })
      .filter((h) => h.plays > 0)
      .sort((a, b) => b.seconds - a.seconds);
    if (household.length < 2) household = undefined;
  }

  const split = { filmSeconds: 0, seriesSeconds: 0, filmPlays: 0, seriesPlays: 0 };
  for (const p of plays) {
    if (p.kind === 'film') {
      split.filmSeconds += sec(p);
      split.filmPlays++;
    } else if (p.kind === 'series') {
      split.seriesSeconds += sec(p);
      split.seriesPlays++;
    }
  }

  const base = {
    year,
    profile,
    format: data.format,
    totals,
    first: plays.find((p) => p.kind !== 'unknown'),
    last: [...plays].reverse().find((p) => p.kind !== 'unknown'),
    titles,
    top,
    byMonth,
    byWeekday,
    byHour,
    biggestDay,
    streak: { ...best, days: streakDays },
    rewatch,
    rewatchShare: plays.length ? rewatchPlays / plays.length : 0,
    cancelled,
    continueWatching,
    weekendBinges,
    lateNight,
    devices,
    household,
    split,
    nightShare: byHour ? night / (totalSec || 1) : undefined,
    weekendShare: friSun / (totalSec || 1),
    satSunShare: satSun / (totalSec || 1),
    busiestMonth,
    quietestMonth,
    activeDates,
  };
  const { persona, secondary } = pickPersonas(base);
  const insights = buildInsights(base, getEnrichFn(opts.enrich));
  const stats: Stats = { ...base, persona, secondary, insights, episodes: [] };
  stats.episodes = chooseEpisodes(stats, opts.enrich);
  return stats;
}

const getEnrichFn = (e: StatsOptions['enrich']) => (k: string) => getEnrich(e, k);

export type StatsBase = Omit<Stats, 'persona' | 'secondary' | 'insights' | 'episodes'> & { satSunShare: number };

/** Decide which story episodes this person gets, skipping anything their data can't support. */
export function chooseEpisodes(s: Stats, enrich?: StatsOptions['enrich']): EpisodeId[] {
  const out: EpisodeId[] = ['chapter1', 'previously', 'numbers'];
  const series = s.top.filter((t) => t.kind === 'series');
  if (s.top.length >= 4) out.push('quiz');
  if (s.top.length >= 3) out.push('top10');
  if (s.top[0]) out.push('theone');
  out.push('next1', 'chapter2');
  if (s.biggestDay && s.biggestDay.topShowPlays >= 3) out.push('stillwatching');
  out.push(s.byHour ? 'afterdark' : 'week');
  out.push('seasons');
  if (s.rewatch) out.push('comfort');
  out.push('next2');
  if (s.cancelled.length >= 2) out.push('cancelled');
  if (s.streak.length >= 3) out.push('streak');
  if (s.devices && s.devices.length >= 1) out.push('devices');
  if (s.split.filmPlays > 0 && series.length > 0) out.push('moviesvsseries');
  if (s.household) out.push('household');
  out.push('chapter3');
  const withGenres = s.top.filter((t) => (getEnrich(enrich, t.key)?.genres.length ?? 0) > 0);
  if (withGenres.length >= Math.min(5, s.top.length * 0.4)) {
    out.push('genres');
    const withLang = s.top.filter((t) => getEnrich(enrich, t.key)?.countries.length);
    if (withLang.length >= 5) out.push('world');
  }
  out.push('persona', 'character', 'sentence', 'credits', 'postcredits', 'finale');
  return out;
}

/** Plays-weighted genre shares (needs enrichment). */
export function genreShares(s: Stats, enrich: StatsOptions['enrich']) {
  const g = new Map<string, number>();
  let total = 0;
  for (const t of s.titles) {
    const en = getEnrich(enrich, t.key);
    if (!en || en.confidence < 0.6 || !en.genres.length) continue;
    for (const name of en.genres.slice(0, 2)) {
      const w = t.seconds / Math.min(2, en.genres.length);
      g.set(name, (g.get(name) ?? 0) + w);
      total += w;
    }
  }
  return [...g].map(([name, v]) => ({ name, share: v / (total || 1) })).sort((a, b) => b.share - a.share);
}

export function countryShares(s: Stats, enrich: StatsOptions['enrich']) {
  const c = new Map<string, number>();
  const langs = new Set<string>();
  let nonEnglish = 0;
  let total = 0;
  for (const t of s.titles) {
    const en = getEnrich(enrich, t.key);
    if (!en || en.confidence < 0.6) continue;
    total += t.seconds;
    if (en.language) langs.add(en.language);
    if (en.language && en.language !== 'en') nonEnglish += t.seconds;
    for (const country of en.countries.slice(0, 1)) c.set(country, (c.get(country) ?? 0) + t.seconds);
  }
  return {
    countries: [...c].sort((a, b) => b[1] - a[1]).map(([code, v]) => ({ code, share: v / (total || 1) })),
    languages: langs.size,
    nonEnglishShare: nonEnglish / (total || 1),
  };
}
