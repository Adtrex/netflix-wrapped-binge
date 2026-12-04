import type { Enrichment, Insight } from './types';
import type { StatsBase } from './stats';
import { MONTHS } from './format';

/** Stable pick so two friends with different data don't get identical wording. */
function pick<T>(arr: T[], seed: string): T {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  return arr[Math.abs(h) % arr.length];
}

const GENRE_LINES: Record<string, [string, string]> = {
  crime: ['Suspicious', 'You trust no one. Especially the nice neighbour.'],
  thriller: ['Suspicious', 'You trust no one. Especially the nice neighbour.'],
  mystery: ['Suspicious', 'You solved it in episode two and stayed for the ride.'],
  romance: ['Romantic', 'A hopeless romantic with very high standards.'],
  'sci-fi & fantasy': ['Otherworldly', 'Reality is optional for you.'],
  'science fiction': ['Otherworldly', 'Reality is optional for you.'],
  fantasy: ['Otherworldly', 'Reality is optional for you.'],
  horror: ['Fearless', 'You find screaming relaxing.'],
  documentary: ['Curious', 'You’ve become an expert in things you’ll never need.'],
  comedy: ['Sunny', 'You’re here to feel good, and honestly, respect.'],
  animation: ['Sunny', 'You’re here to feel good, and honestly, respect.'],
  'action & adventure': ['Restless', 'If nothing explodes by minute ten, you check your phone.'],
  action: ['Restless', 'If nothing explodes by minute ten, you check your phone.'],
  drama: ['Feeling', 'You like your stories with a lump in the throat.'],
  reality: ['Nosy', 'Other people’s chaos is your self-care.'],
};

/** Rule bank (spec §20.2). Roast habits, never the person; never infer sensitive things. */
export function buildInsights(s: StatsBase, en: (k: string) => Enrichment | undefined): Insight[] {
  const out: Insight[] = [];
  const seed = String(s.totals.plays) + (s.top[0]?.name ?? '');
  const t = s.totals;
  const top = s.top[0];
  const topShare = top ? top.plays / (t.plays || 1) : 0;
  const top3 = s.top.slice(0, 3).reduce((a, x) => a + x.plays, 0) / (t.plays || 1);
  const avgMonth = t.plays / Math.max(1, s.byMonth.filter((x) => x > 0).length);

  if (top && topShare >= 0.15)
    out.push({ id: 'loyal', trait: 'Loyal', strength: topShare * 4, line: pick(['When you commit, you COMMIT.', `${top.name} had your full attention. Nobody else stood a chance.`], seed) });
  if (t.titles >= 40 && top3 < 0.35)
    out.push({ id: 'curious', trait: 'Curious', strength: t.titles / 60, line: 'You’d rather try ten shows than finish one.' });
  if (s.cancelled.length >= 4)
    out.push({ id: 'picky', trait: 'Picky', strength: s.cancelled.length / 5, line: pick(['You give a show one chance, and one only.', `${s.cancelled.length} pilots. Zero second dates.`], seed) });
  if (s.satSunShare >= 0.45)
    out.push({ id: 'weekend', trait: 'Weekend main character', strength: s.satSunShare * 2, line: 'Weekdays are just the trailer.' });
  if ((s.biggestDay?.topShowPlays ?? 0) >= 8)
    out.push({ id: 'focus', trait: 'Dangerously focused', strength: (s.biggestDay!.topShowPlays) / 8, line: 'Capable of extreme focus, as long as it has a cliffhanger.' });
  if (s.streak.length >= 10)
    out.push({ id: 'consistent', trait: 'Consistent', strength: s.streak.length / 12, line: pick(['Your gym coach wishes.', `${s.streak.length} days in a row. Habits are habits.`], seed) });
  if (s.rewatchShare >= 0.1 || (s.rewatch?.times ?? 0) >= 3)
    out.push({ id: 'comfort', trait: 'Sentimental', strength: s.rewatchShare * 5 + (s.rewatch?.times ?? 0) / 6, line: 'You find comfort in knowing how it ends.' });
  if (s.byMonth[s.busiestMonth] >= avgMonth * 1.8)
    out.push({ id: 'month', trait: 'Seasonal', strength: s.byMonth[s.busiestMonth] / avgMonth / 2, line: `Something happened in ${MONTHS[s.busiestMonth]}. We won’t ask.` });
  if ((s.nightShare ?? 0) >= 0.3)
    out.push({ id: 'night', trait: 'Nocturnal', strength: (s.nightShare ?? 0) * 2.5, line: 'Your best decisions are not made after midnight.' });

  // Enrichment-backed insights
  const g = new Map<string, number>();
  let nonEn = 0;
  let enTotal = 0;
  let years = 0;
  let yearsN = 0;
  for (const ti of s.titles) {
    const e = en(ti.key);
    if (!e || e.confidence < 0.6) continue;
    enTotal += ti.plays;
    if (e.language && e.language !== 'en') nonEn += ti.plays;
    if (e.year) {
      years += e.year * ti.plays;
      yearsN += ti.plays;
    }
    for (const name of e.genres.slice(0, 1)) g.set(name.toLowerCase(), (g.get(name.toLowerCase()) ?? 0) + ti.plays);
  }
  const topGenre = [...g].sort((a, b) => b[1] - a[1])[0];
  if (topGenre && GENRE_LINES[topGenre[0]]) {
    const [trait, line] = GENRE_LINES[topGenre[0]];
    out.push({ id: 'genre', trait, line, strength: topGenre[1] / (enTotal || 1) * 3 });
  }
  if (enTotal > 20 && nonEn / enTotal >= 0.4)
    out.push({ id: 'global', trait: 'Worldly', strength: (nonEn / enTotal) * 2, line: 'Subtitles on, always. A true global citizen.' });
  if (yearsN > 20 && s.year - years / yearsN >= 8)
    out.push({ id: 'classics', trait: 'Fashionably late', strength: 1.2, line: 'Late to the party, but always shows up. You watch the classics everyone “meant to”.' });

  return out.sort((a, b) => b.strength - a.strength).slice(0, 6);
}
