import type { EpisodeId, Stats } from '../engine/types';
import type { Act } from '../audio/sound';
import { fmtDate, fmtHours, MONTHS, WEEKDAYS, fmtInt } from '../engine/format';

export interface EpMeta {
  title: string;
  /** structural slides (chapter cards, next-episode cards) don't get an E-number or a progress segment */
  structural?: boolean;
  /** waits for the viewer before auto-advancing */
  interactive?: boolean;
  ms: number;
  act: Exclude<Act, null>;
  /** background colour world (spec §7.2) */
  world: string;
  /** one-line text alternative announced via aria-live (spec §11) */
  summary: (s: Stats, who: string) => string;
  teaser?: (s: Stats) => string;
}

export const META: Record<EpisodeId, EpMeta> = {
  chapter1: { title: 'Chapter One: The Setup', structural: true, ms: 3200, act: 'setup', world: '#000', summary: () => 'Chapter one: The Setup.' },
  previously: {
    title: 'Previously On…', ms: 8500, act: 'setup', world: '#0a0606',
    summary: (s) => (s.first ? `Your year started on ${fmtDate(s.first.date)} with ${s.first.show}.` : ''),
    teaser: (s) => `In which it all starts with ${s.first?.show ?? 'one innocent click'}.`,
  },
  numbers: {
    title: 'By the Numbers', ms: 9500, act: 'setup', world: 'linear-gradient(150deg,#5a0010,#d10a11 55%,#ff3d7f)',
    summary: (s) => `${fmtHours(s.totals.seconds).text} watched${s.totals.estimated ? ' (estimated)' : ''}, ${s.totals.titles} titles, ${s.totals.episodes} episodes and ${s.totals.films} films.`,
    teaser: (s) => `In which ${fmtInt(s.totals.seconds / 3600)} hours quietly disappear.`,
  },
  quiz: { title: 'Pop Quiz', interactive: true, ms: 6000, act: 'setup', world: '#0b0b0b', summary: () => 'Quiz: guess your most-watched title of the year.', teaser: () => 'In which you guess your own #1 (and get it wrong?).' },
  top10: {
    title: 'Your Top 10', ms: 12500, act: 'setup', world: 'radial-gradient(120% 90% at 80% 20%,#3d0006,#120002 60%,#000)',
    summary: (s) => `Your top 10: ${s.top.slice(0, 10).map((t, i) => `${i + 1}, ${t.name}`).join('; ')}.`,
    teaser: () => 'In which ten titles fight for one throne.',
  },
  theone: { title: 'The One', ms: 9500, act: 'setup', world: '#000', summary: (s) => `Your number one: ${s.top[0]?.name}, ${s.top[0]?.plays} plays.`, teaser: (s) => `In which ${s.top[0]?.name} takes over.` },
  next1: { title: 'Next Episode', structural: true, ms: 5200, act: 'setup', world: '#000', summary: () => 'Next episode starting in five seconds.' },
  chapter2: { title: 'Chapter Two: The Binge', structural: true, ms: 3200, act: 'binge', world: '#000', summary: () => 'Chapter two: The Binge.' },
  stillwatching: {
    title: 'Are You Still Watching?', interactive: true, ms: 6500, act: 'binge', world: 'linear-gradient(160deg,#1c0640,#4a12a8 60%,#6a1bff)',
    summary: (s) => `Your biggest binge: ${s.biggestDay?.topShowPlays} episodes of ${s.biggestDay?.topShow} on ${s.biggestDay ? fmtDate(s.biggestDay.date, { weekday: true }) : ''}.`,
    teaser: (s) => `In which you watch ${s.biggestDay?.topShowPlays} episodes in one day.`,
  },
  afterdark: {
    title: 'After Dark', ms: 9500, act: 'binge', world: '#0f1626',
    summary: (s) => {
      const h = s.byHour!.indexOf(Math.max(...s.byHour!));
      return `Your peak viewing hour is ${h}:00.`;
    },
    teaser: () => 'In which the sun goes down and the remote comes out.',
  },
  week: {
    title: 'Your Week', ms: 8500, act: 'binge', world: 'linear-gradient(180deg,#000,#1a0004)',
    summary: (s) => `Your busiest day of the week is ${WEEKDAYS[s.byWeekday.indexOf(Math.max(...s.byWeekday))]}.`,
    teaser: () => 'In which one day of the week does all the work.',
  },
  seasons: {
    title: 'Your Seasons', ms: 9500, act: 'binge', world: 'linear-gradient(180deg,#000,#16060a)',
    summary: (s) => `Your busiest month was ${MONTHS[s.busiestMonth]}; your quietest was ${MONTHS[s.quietestMonth]}.`,
    teaser: (s) => `In which ${MONTHS[s.busiestMonth]} becomes a season finale.`,
  },
  comfort: {
    title: 'Comfort Rewatch', ms: 8500, act: 'binge', world: 'radial-gradient(90% 80% at 50% 40%,#7a3e00,#2a1200 60%,#0d0600)',
    summary: (s) => `Your comfort rewatch: ${s.rewatch?.title.name}, ${s.rewatch?.times} times.`,
    teaser: (s) => `In which ${s.rewatch?.title.name} becomes home.`,
  },
  next2: { title: 'Next Episode', structural: true, ms: 5200, act: 'binge', world: '#000', summary: () => 'Next episode starting in five seconds.' },
  cancelled: {
    title: 'Cancelled After One Episode', ms: 9000, act: 'binge', world: '#0c0c0c',
    summary: (s) => `${s.cancelled.length} shows you started and never continued, including ${s.cancelled.slice(0, 3).map((t) => t.name).join(', ')}.`,
    teaser: (s) => `In which ${s.cancelled.length} pilots never get a second date.`,
  },
  streak: {
    title: 'The Streak', ms: 9000, act: 'binge', world: 'linear-gradient(180deg,#000,#2a0a00)',
    summary: (s) => `Your longest streak: ${s.streak.length} days in a row.`,
    teaser: (s) => `In which you show up ${s.streak.length} days straight.`,
  },
  devices: {
    title: 'Where You Watched', ms: 8500, act: 'binge', world: 'linear-gradient(160deg,#001a14,#00382a)',
    summary: (s) => s.devices!.map((d) => `${d.name} ${Math.round(d.share * 100)}%`).join(', '),
    teaser: () => 'In which we find out where you were lying down.',
  },
  moviesvsseries: {
    title: 'Movies vs Series', ms: 8000, act: 'binge', world: '#000',
    summary: (s) => {
      const tot = s.split.filmSeconds + s.split.seriesSeconds || 1;
      return `Series ${Math.round((s.split.seriesSeconds / tot) * 100)}%, films ${Math.round((s.split.filmSeconds / tot) * 100)}%.`;
    },
  },
  household: {
    title: 'Household Battle', ms: 9500, act: 'binge', world: 'linear-gradient(180deg,#0d0a00,#3a2c00)',
    summary: (s) => `Household ranking: ${s.household!.map((h) => h.profile).join(', ')}.`,
    teaser: () => 'In which the household finally learns the truth.',
  },
  chapter3: { title: 'Chapter Three: The Reveal', structural: true, ms: 3200, act: 'reveal', world: '#000', summary: () => 'Chapter three: The Reveal.' },
  genres: { title: 'Your Genre DNA', ms: 9500, act: 'reveal', world: '#0a0a0a', summary: () => 'Your top genres.' },
  world: { title: 'Around the World', ms: 8500, act: 'reveal', world: '#000', summary: () => 'The countries your shows came from.' },
  persona: { title: 'Your Viewer Persona', ms: 13000, act: 'reveal', world: '#000', summary: (s) => `Your persona: ${s.persona.name}. ${s.persona.tagline}` },
  character: { title: 'Character Profile', ms: 13000, act: 'reveal', world: '#000', summary: (s, who) => `Character profile for ${who}: ${s.insights.map((i) => i.trait).join(', ')}.` },
  sentence: { title: 'Your Year in One Sentence', ms: 10000, act: 'reveal', world: '#000', summary: () => 'Your year in one sentence.' },
  credits: { title: 'End Credits', ms: 26000, act: 'credits', world: '#000', summary: () => 'End credits.' },
  postcredits: { title: 'Post-Credits Scene', ms: 8000, act: 'credits', world: '#000', summary: () => 'Post-credits scene.' },
  finale: { title: 'Finale', interactive: true, ms: 999999, act: 'credits', world: '#000', summary: () => 'The end. Watch again, browse your year, or share.' },
};

export const CHAPTER_OF = (id: EpisodeId, list: EpisodeId[]) => {
  const i = list.indexOf(id);
  const c3 = list.indexOf('chapter3');
  const c2 = list.indexOf('chapter2');
  if (i >= list.indexOf('credits')) return 'Credits';
  if (c3 >= 0 && i >= c3) return 'Chapter Three';
  if (c2 >= 0 && i >= c2) return 'Chapter Two';
  return 'Chapter One';
};
