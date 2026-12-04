import type { Insight, Stats } from '../engine/types';
import { fmtDate, fmtInt, MONTHS, spell, WEEKDAYS } from '../engine/format';
import { weekday } from '../engine/stats';

/** Character profile lines (spec §20.1). Roasts habits, never the person. */
export function characterLines(s: Stats, who: string, ins: Insight[]) {
  const top = s.top[0];
  const big = s.biggestDay;
  const favDay = WEEKDAYS[s.byWeekday.indexOf(Math.max(...s.byWeekday))];
  const peakHour = s.byHour ? s.byHour.indexOf(Math.max(...s.byHour)) : null;
  const strength = top
    ? top.kind === 'series'
      ? `Will get through ${fmtInt(top.plays)} episodes of ${top.name} without blinking`
      : `Can rewatch ${top.name} and still act surprised`
    : 'Unknown, but promising';
  const weakness =
    s.cancelled.length >= 3
      ? `Starting new shows on ${favDay}s and never seeing episode two`
      : peakHour !== null && (peakHour >= 23 || peakHour < 4)
        ? 'The words “next episode in 5”, after midnight'
        : `${favDay}s. Specifically, ${favDay}s with nothing planned`;
  const catchphrase = (big?.topShowPlays ?? 0) >= 6 ? '“Just one more.”' : s.rewatch ? '“I’ve seen this one, it’s good.”' : '“What should we watch?”';
  const last = s.last;
  const lastSeen = last
    ? `${WEEKDAYS[weekday(last.date)]}, ${fmtDate(last.date)}, ${last.kind === 'series' ? `somewhere in ${last.show}` : `watching ${last.show}`}`
    : 'Off-screen';
  const traits = ins.slice(0, 3).map((i) => i.trait.toLowerCase());
  const bio =
    `${who} spent ${s.year} as a ${traits.length ? traits.join(', ').replace(/, ([^,]*)$/, ' and $1') : 'mysterious'} lead in a series of their own making. ` +
    `${ins.slice(0, 3).map((i) => i.line).join(' ')} ` +
    (top ? `The main storyline was ${top.name}, with ${fmtInt(top.plays)} ${top.kind === 'series' ? 'episodes' : 'viewings'} between ${fmtDate(top.firstSeen)} and ${fmtDate(top.lastSeen)}. ` : '') +
    `Busiest month: ${MONTHS[s.busiestMonth]}. Favourite night: ${favDay}. Persona: ${s.persona.name}.`;
  return { strength, weakness, catchphrase, lastSeen, bio };
}

/** "Your year in one sentence" (spec §20.3), built from templates. */
export function buildSentence(s: Stats): (string | { hl: string })[] {
  const out: (string | { hl: string })[] = [`In ${s.year} you were `];
  const adj: string[] = [];
  const topShare = s.top[0] ? s.top[0].plays / (s.totals.plays || 1) : 0;
  if (topShare >= 0.15) adj.push('loyal');
  else if (s.totals.titles > 60) adj.push('restless');
  if (s.weekendShare > 0.5) adj.push('weekend');
  else if ((s.nightShare ?? 0) > 0.3) adj.push('late-night');
  const noun = (s.biggestDay?.topShowPlays ?? 0) >= 6 ? 'binger' : s.split.filmSeconds > s.split.seriesSeconds ? 'film buff' : 'viewer';
  out.push({ hl: `a ${adj.join(' ')} ${noun}`.replace(/\s+/g, ' ') });
  const clauses: (string | { hl: string })[][] = [];
  if (s.top[0]) clauses.push([' who ', { hl: `lived inside ${s.top[0].name}` }]);
  if (s.biggestDay && s.biggestDay.topShowPlays >= 5) clauses.push([', ', { hl: `watched ${spell(s.biggestDay.topShowPlays)} episodes in one sitting` }]);
  if (s.streak.length >= 7) clauses.push([', ', { hl: `showed up ${spell(s.streak.length)} days in a row` }]);
  if (s.cancelled.length >= 3) clauses.push([' and ', { hl: `gave ${spell(s.cancelled.length)} shows exactly one chance` }]);
  else if (s.rewatch) clauses.push([' and ', { hl: `kept going back to ${s.rewatch.title.name}` }]);
  clauses.slice(0, 4).forEach((c, i, arr) => {
    const joiner = i === 0 ? c[0] : i === arr.length - 1 ? ' and ' : ', ';
    out.push(joiner as string, c[1]);
  });
  out.push('.');
  return out;
}
