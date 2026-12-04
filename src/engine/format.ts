export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MON = MONTHS.map((m) => m.slice(0, 3));
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const fmtInt = (n: number) => Math.round(n).toLocaleString('en-US');

export function fmtDate(iso: string, opts: { weekday?: boolean; year?: boolean } = {}) {
  const [y, m, d] = iso.split('-').map(Number);
  const wd = opts.weekday ? WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] + ', ' : '';
  return `${wd}${MON[m - 1]} ${d}${opts.year ? ', ' + y : ''}`;
}

export function fmtHours(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return { h, m, text: `${fmtInt(h)}h ${m}m` };
}

export function fmtClock(hour: number) {
  if (hour === 0) return '12am';
  if (hour === 12) return '12pm';
  return hour < 12 ? `${hour}am` : `${hour - 12}pm`;
}

export function fmtTime(minute?: number) {
  if (minute === undefined) return '';
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  const ap = h < 12 ? 'am' : 'pm';
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}${ap}`;
}

/** Relatable equivalents for a number of hours (spec §9.5). */
export function comparisons(hours: number) {
  const list = [
    { unit: 'flights from Lagos to London', per: 6.5 },
    { unit: 'football matches', per: 1.75 },
    { unit: 'full nights of sleep', per: 8 },
    { unit: 'working days', per: 8 },
    { unit: 'extended fantasy-trilogy marathons', per: 11.4 },
    { unit: 'trips around a running track at a slow jog', per: 0.05 },
  ];
  return list
    .slice(0, 5)
    .map((c) => ({ ...c, count: Math.floor(hours / c.per) }))
    .filter((c) => c.count >= 2);
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;

export function plural(n: number, one: string, many = one + 's') {
  return `${fmtInt(n)} ${n === 1 ? one : many}`;
}

export const SPELLED = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const spell = (n: number) => SPELLED[n] ?? fmtInt(n);
