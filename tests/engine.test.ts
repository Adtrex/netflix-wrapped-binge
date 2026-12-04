import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import Papa from 'papaparse';
import { parseRows, parseTitle, detectDateOrder, resolveTitles } from '../src/engine/parse';
import { computeStats } from '../src/engine/stats';
import { generateSample } from '../src/engine/sample';

function parseCsv(text: string) {
  const r = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true });
  return parseRows(r.data, r.meta.fields ?? []);
}

describe('title parsing', () => {
  it('treats a "Pilot" ending as an episode even without a season label', () => {
    expect(parseTitle('Gotham: Pilot')).toMatchObject({ kind: 'series', show: 'Gotham', episode: 'Pilot' });
    expect(parseTitle('Lost: The Pilot')).toMatchObject({ kind: 'series', show: 'Lost' });
  });
  it('handles season words, subtitles and missing titles', () => {
    expect(parseTitle('Squid Game: Season 2: Red Light, Green Light')).toMatchObject({ kind: 'series', show: 'Squid Game', season: 'Season 2', episode: 'Red Light, Green Light' });
    expect(parseTitle('The Legend of Korra: Book Four: Balance: The Last Stand')).toMatchObject({ kind: 'series', show: 'The Legend of Korra', season: 'Book Four: Balance', episode: 'The Last Stand' });
    expect(parseTitle('Itaewon Class: Episode 16')).toMatchObject({ kind: 'series', show: 'Itaewon Class', episode: 'Episode 16' });
    expect(parseTitle(' : Episode 16').kind).toBe('unknown');
    expect(parseTitle(' ').kind).toBe('unknown');
    expect(parseTitle('Dead-End Job: Limited Series: Last Carnival')).toMatchObject({ kind: 'series', show: 'Dead-End Job' });
  });

  it('decides films vs series by prefix repetition', () => {
    const r = resolveTitles(['Spider-Man: Brand New Day', 'Taxi Driver: A', 'Taxi Driver: B', 'Taxi Driver: C', 'Terror Tuesday: Extreme: Viral Curse']);
    expect(r.get('Spider-Man: Brand New Day')!.kind).toBe('film');
    expect(r.get('Taxi Driver: B')!).toMatchObject({ kind: 'series', show: 'Taxi Driver' });
    expect(r.get('Terror Tuesday: Extreme: Viral Curse')!).toMatchObject({ kind: 'series', show: 'Terror Tuesday', season: 'Extreme' });
  });

  it('keys rewatches by show + season + episode', () => {
    const r = resolveTitles(['Lupin: Part 1: Chapter 8', 'Lupin: Part 3: Chapter 8']);
    expect(r.get('Lupin: Part 1: Chapter 8')!.epKey).not.toBe(r.get('Lupin: Part 3: Chapter 8')!.epKey);
  });
});

describe('dates', () => {
  it('detects M/D vs D/M from the whole file', () => {
    expect(detectDateOrder(['12/3/26', '11/26/26'])).toBe('MDY');
    expect(detectDateOrder(['26/11/2026', '3/12/2026'])).toBe('DMY');
    expect(detectDateOrder(['2026-03-12'])).toBe('YMD');
  });
});

const fixture = 'tests/fixtures/NetflixViewingHistory.csv';
describe.runIf(existsSync(fixture))('real quick export (spec §18.3)', () => {
  const data = parseCsv(readFileSync(fixture, 'utf8'));
  const s = computeStats(data, { year: 2026 });

  it('reads the file shape', () => {
    expect(data.format).toBe('quick');
    expect(data.years[0]).toBe(2019);
    expect(data.years.at(-1)).toBe(2026);
  });
  it('matches the spec numbers', () => {
    expect(s.totals.plays).toBe(357);
    expect(s.totals.days).toBe(151);
    expect(s.top[0].name).toBe('Heroes');
    expect(s.top[0].plays).toBe(67);
    expect(s.top[1].name).toBe('MINDHUNTER');
    expect(s.streak.length).toBe(14);
    expect(s.busiestMonth).toBe(6);
    expect(s.byWeekday[0]).toBe(104);
    expect(s.biggestDay).toMatchObject({ date: '2026-07-24', topShow: 'Heroes', topShowPlays: 9 });
    // File is newest-first, so the last Jan 2 row is the earliest play of the year
    expect(s.first?.show).toBe('Stranger Things');
    expect(s.first?.season).toBe('Stranger Things 5');
    expect(s.persona.id).toBe('weekend');
    console.log({ titles: s.totals.titles, eps: s.totals.episodes, films: s.totals.films, cancelled: s.cancelled.map((c) => c.name), quiet: s.quietestMonth, hours: Math.round(s.totals.seconds / 3600), insights: s.insights.map((i) => i.trait), episodes: s.episodes.join(',') });
  });
});

describe('sample generator', () => {
  it('produces a full export that exercises every episode', () => {
    const { rows, headers } = generateSample(2026);
    const data = parseRows(rows, headers);
    expect(data.format).toBe('full');
    expect(data.profiles.length).toBeGreaterThan(1);
    const s = computeStats(data, { year: 2026 });
    for (const e of ['stillwatching', 'afterdark', 'comfort', 'cancelled', 'streak', 'devices', 'household'] as const) expect(s.episodes).toContain(e);
  });
});
