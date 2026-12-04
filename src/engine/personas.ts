import type { Persona, PersonaId } from './types';
import type { StatsBase } from './stats';

export const PERSONAS: Record<PersonaId, Omit<Persona, 'score' | 'reason'>> = {
  binger: { id: 'binger', name: 'The Binger', tagline: '“One more episode” is a lifestyle.', color: '#6A1BFF', ink: '#F5F2EB' },
  nightowl: { id: 'nightowl', name: 'The Night Owl', tagline: 'Your best viewing happens after bad decisions.', color: '#0B1E5B', ink: '#7CF7FF' },
  comfort: { id: 'comfort', name: 'The Comfort Rewatcher', tagline: 'Why risk something new when the old one is perfect?', color: '#E08A12', ink: '#1A0B00' },
  explorer: { id: 'explorer', name: 'The Explorer', tagline: 'You’ve seen more trailers than most people have seen shows.', color: '#0F7A52', ink: '#F5F2EB' },
  loyalist: { id: 'loyalist', name: 'The Loyalist', tagline: 'One show. Total commitment.', color: '#D10A11', ink: '#F5F2EB' },
  weekend: { id: 'weekend', name: 'The Weekend Warrior', tagline: 'Monday to Thursday you’re a citizen. Weekends, a critic.', color: '#FF3D7F', ink: '#14000A' },
  quitter: { id: 'quitter', name: 'The Quitter', tagline: 'You have commitment issues and a full Continue Watching row.', color: '#3A3A3A', ink: '#F5F2EB' },
  cinephile: { id: 'cinephile', name: 'The Cinephile', tagline: 'Series are a trap. You know this.', color: '#C9A227', ink: '#0D0A00' },
};

/** Score each persona against its threshold; ≥1 means the rule fires. */
export function pickPersonas(s: StatsBase): { persona: Persona; secondary: Persona[] } {
  const t = s.totals;
  const topShare = s.top[0] ? s.top[0].seconds / (t.seconds || 1) : 0;
  const top3 = s.top.slice(0, 3).reduce((a, x) => a + x.seconds, 0) / (t.seconds || 1);
  const maxDay = s.biggestDay?.topShowPlays ?? 0;
  const perDay = t.plays / (t.days || 1);
  const filmShare = s.split.filmSeconds / (s.split.filmSeconds + s.split.seriesSeconds || 1);
  const seriesCount = s.titles.filter((x) => x.kind === 'series').length || 1;
  // One weekend day carrying a quarter of the year (e.g. a Sunday spike)
  const weekendDay = Math.max(s.byWeekday[0], s.byWeekday[6]) / (t.plays || 1);

  const raw: [PersonaId, number, string][] = [
    ['binger', (maxDay / 8) * Math.min(1.3, perDay / 2.5), `${maxDay} episodes in one day`],
    ['nightowl', s.nightShare !== undefined ? s.nightShare / 0.4 : 0, `${Math.round((s.nightShare ?? 0) * 100)}% of your viewing after 11pm`],
    ['comfort', s.rewatchShare / 0.25, `${Math.round(s.rewatchShare * 100)}% rewatches`],
    ['explorer', Math.min(1.6, (t.titles / 150) * (0.2 / Math.max(top3, 0.1))), `${t.titles} different titles`],
    ['loyalist', topShare / 0.3, `${Math.round(topShare * 100)}% of your time on ${s.top[0]?.name ?? 'one show'}`],
    ['weekend', Math.max(s.weekendShare / 0.6, weekendDay / 0.25), `${Math.round(s.weekendShare * 100)}% of your viewing Fri–Sun`],
    ['quitter', (s.cancelled.length / seriesCount) / 0.3 * Math.min(1, s.cancelled.length / 5), `${s.cancelled.length} shows dropped after one episode`],
    ['cinephile', filmShare / 0.5, `${Math.round(filmShare * 100)}% films`],
  ];
  const scored = raw
    .map(([id, score, reason]) => ({ ...PERSONAS[id], score: Number.isFinite(score) ? score : 0, reason }))
    .sort((a, b) => b.score - a.score);
  const persona = scored[0];
  const secondary = scored.slice(1).filter((p) => p.score >= 0.8).slice(0, 2);
  return { persona, secondary };
}
