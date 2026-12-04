import type { Enrichment, Stats, TitleStat } from '../engine/types';
import { fmtDate, fmtHours, fmtInt, fmtClock, MONTHS } from '../engine/format';
import { palette } from '../components/ui';
import { img } from '../lib/enrich';
import { possessive } from '../lib/store';
import { renderDesign, type Design } from './designs';

export type Format = 'story' | 'post' | 'square' | 'wide';
export type PosterStyle = 'streaming' | 'cinema' | 'light' | 'bold';
export type CardType = Design | 'summary' | 'top10' | 'still' | 'persona' | 'credits' | 'title';
export const DESIGNS: Design[] = ['review', 'wall', 'ranked', 'onesheet'];
export const SIZES: Record<Format, [number, number]> = { story: [1080, 1920], post: [1080, 1350], square: [1080, 1080], wide: [1200, 675] };

export interface Privacy {
  hidden: Set<string>;
  guilty: string | null;
  hideName: boolean;
}

export interface RenderInput {
  type: CardType;
  format: Format;
  s: Stats;
  who: string;
  enrich: Record<string, Enrichment>;
  theme: 'red' | 'white';
  privacy: Privacy;
  title?: TitleStat;
  style?: PosterStyle;
  colorway?: number;
}

const RED = '#D10A11';
const BRAND = '"Anton", Impact, "Arial Narrow", sans-serif';
const INTER = '"Inter Variable", "Helvetica Neue", Arial, sans-serif';
const NEWS = '"Newsreader", Georgia, serif';

interface Look {
  label: string;
  bg: string | ((ctx: CanvasRenderingContext2D, W: number, H: number, s: Stats) => void);
  text: string;
  ink: string;
  muted: string;
  display: string; // family
  displayWeight: number;
  body: string;
  italic: boolean;
  upper: boolean;
  tracking: number; // em, for display text
  grain: boolean;
  grade: string; // canvas filter for artwork
  rule: string;
}

export const LOOKS: Record<PosterStyle, Look> = {
  streaming: { label: 'Streaming', bg: '#141414', text: '#FFFFFF', ink: '#E50914', muted: '#A3A3A3', display: INTER, displayWeight: 900, body: INTER, italic: false, upper: false, tracking: -0.035, grain: false, grade: 'none', rule: 'rgba(255,255,255,0.18)' },
  cinema: { label: 'Cinema', bg: '#000000', text: '#F5F2EB', ink: RED, muted: 'rgba(245,242,235,0.55)', display: BRAND, displayWeight: 400, body: NEWS, italic: true, upper: true, tracking: 0, grain: true, grade: 'contrast(1.06) saturate(0.92) sepia(0.08)', rule: 'rgba(209,10,17,0.6)' },
  light: { label: 'Light', bg: '#F4F1EA', text: '#141414', ink: '#C8102E', muted: '#6B6B6B', display: INTER, displayWeight: 900, body: INTER, italic: false, upper: false, tracking: -0.035, grain: false, grade: 'none', rule: 'rgba(20,20,20,0.18)' },
  bold: {
    label: 'Bold',
    bg: (ctx, W, H, s) => {
      const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
      g.addColorStop(0, s.persona.color);
      g.addColorStop(0.55, '#1a0a14');
      g.addColorStop(1, '#050505');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    },
    text: '#FFFFFF', ink: '#FFFFFF', muted: 'rgba(255,255,255,0.7)', display: INTER, displayWeight: 900, body: INTER, italic: false, upper: true, tracking: -0.02, grain: false, grade: 'none', rule: 'rgba(255,255,255,0.35)',
  },
};

let L: Look = LOOKS.streaming;
let WHITE = L.text;
/** Display font string at a size. */
const D = (px: number) => `${L.displayWeight} ${Math.round(px)}px ${L.display}`;
/** Body font string; `it` asks for the italic voice where the look has one. */
const B = (px: number, it = false) => `${it && L.italic ? 'italic ' : ''}${L.body === INTER ? 400 : 400} ${Math.round(px)}px ${L.body}`;
/** Small label font. */
const S = (px: number) => `${L.display === INTER ? 600 : 400} ${Math.round(px)}px ${L.display}`;
/** Case for display copy. */
const U = (t: string) => (L.upper ? t.toUpperCase() : t);
function setTracking(ctx: CanvasRenderingContext2D, px: number) {
  (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${(L.tracking * px).toFixed(1)}px`;
}

const imgCache = new Map<string, Promise<HTMLImageElement | null>>();
export function loadImage(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  if (!imgCache.has(src))
    imgCache.set(
      src,
      new Promise((resolve) => {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.onload = () => resolve(im);
        im.onerror = () => resolve(null);
        // Separate cache key: the page may already hold a non-CORS copy of this image,
        // which the browser would reuse and then refuse to draw onto the canvas.
        im.src = src + (src.includes('?') ? '&' : '?') + 'cors=1';
        setTimeout(() => resolve(null), 6000);
      }),
    );
  return imgCache.get(src)!;
}

export async function ensureFonts() {
  try {
    await Promise.all([document.fonts.load(`100px ${BRAND}`), document.fonts.load(`900 100px ${INTER}`), document.fonts.load(`400 40px ${INTER}`), document.fonts.load(`600 40px ${INTER}`), document.fonts.load(`40px ${NEWS}`), document.fonts.load(`600 40px ${NEWS}`), document.fonts.load(`800 40px ${NEWS}`), document.fonts.load(`700 40px ${INTER}`), document.fonts.load(`500 40px ${INTER}`), document.fonts.load(`800 40px ${INTER}`), document.fonts.load(`italic 40px ${NEWS}`)]);
  } catch {
    /* fall back to system fonts */
  }
}

export const label = (t: TitleStat, p: Privacy) => (p.guilty === t.key ? '[REDACTED]' : p.hidden.has(t.key) ? 'Classified' : t.name);

/** Draws one poster tile: real artwork, a "Classified" blur, or generated art. */
async function poster(ctx: CanvasRenderingContext2D, t: TitleStat, en: Enrichment | undefined, x: number, y: number, w: number, h: number, p: Privacy, wide = false) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const hidden = p.hidden.has(t.key) || p.guilty === t.key;
  const src = en && en.confidence >= 0.6 ? img(wide ? en.backdrop ?? en.poster : en.poster, w > 400 ? 'w780' : 'w342') : undefined;
  const im = hidden ? null : await loadImage(src);
  if (im) {
    const r = Math.max(w / im.width, h / im.height);
    const iw = im.width * r;
    const ih = im.height * r;
    ctx.filter = L.grade;
    ctx.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    ctx.filter = 'none';
  } else {
    const pal = palette(hidden ? 'classified' + t.key : t.key);
    const g = ctx.createLinearGradient(x, y, x + w * 0.6, y + h);
    g.addColorStop(0, hidden ? '#1a1a1a' : pal.a);
    g.addColorStop(0.7, hidden ? '#0a0a0a' : pal.b);
    g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    if (hidden) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (let i = 0; i < 18; i++) ctx.fillRect(x + ((i * 53) % w), y + ((i * 97) % h), w * 0.35, h * 0.04);
      ctx.fillStyle = RED;
      ctx.font = D(w * 0.13);
      ctx.textAlign = 'center';
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(-0.2);
      ctx.strokeStyle = RED;
      ctx.lineWidth = Math.max(2, w * 0.012);
      const tw = ctx.measureText('CLASSIFIED').width;
      ctx.strokeRect(-tw / 2 - w * 0.04, -w * 0.11, tw + w * 0.08, w * 0.16);
      ctx.fillText('CLASSIFIED', 0, w * 0.02);
      ctx.restore();
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = pal.accentA(0.33);
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.18, w * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = WHITE;
      const fs = Math.max(14, Math.min(w * 0.2, (w * 1.6) / Math.max(4, t.name.length)));
      ctx.fillStyle = '#FFFFFF';
      ctx.font = D(fs);
      wrap(ctx, U(t.name), x + w * 0.08, y + h - w * 0.1, w * 0.84, fs * 0.92, true);
    }
  }
  ctx.restore();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, bottomUp = false) {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  const y0 = bottomUp ? y - (lines.length - 1) * lh : y;
  lines.forEach((l, i) => ctx.fillText(l, x, y0 + i * lh));
  return lines.length;
}

function fitFont(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxSize: number) {
  let size = maxSize;
  setTracking(ctx, size);
  ctx.font = D(size);
  const w = ctx.measureText(text).width;
  if (w > maxW) size = Math.floor((size * maxW) / w);
  setTracking(ctx, size);
  ctx.font = D(size);
  return size;
}

function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number) {
  const chars = text.split('');
  const ws = chars.map((c) => ctx.measureText(c).width);
  const total = ws.reduce((a, b) => a + b, 0);
  const gap = chars.length > 1 ? (width - total) / (chars.length - 1) : 0;
  let cx = x;
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y);
    cx += ws[i] + gap;
  });
}

function rule(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, 2);
}

function grain(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const g = ctx.createImageData(W, H);
  for (let i = 0; i < g.data.length; i += 4) {
    const v = Math.random() * 255;
    g.data[i] = g.data[i + 1] = g.data[i + 2] = v;
    g.data[i + 3] = 10;
  }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  c.getContext('2d')!.putImageData(g, 0, 0);
  ctx.drawImage(c, 0, 0);
}

export async function renderCard(inp: RenderInput): Promise<HTMLCanvasElement> {
  await ensureFonts();
  const [W, H] = SIZES[inp.format];
  if ((DESIGNS as string[]).includes(inp.type)) {
    return renderDesign({ design: inp.type as Design, colorway: inp.colorway ?? 0, W, H, s: inp.s, who: inp.who, enrich: inp.enrich, privacy: inp.privacy });
  }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  // Tight tracking belongs to big display type only: whenever a font is set, set the matching
  // letter-spacing too, so small labels drawn after a headline don't inherit it.
  const fontProp = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'font')!;
  Object.defineProperty(ctx, 'font', {
    get() { return fontProp.get!.call(this); },
    set(v: string) {
      fontProp.set!.call(this, v);
      const px = parseFloat(/(\d+(?:\.\d+)?)px/.exec(v)?.[1] ?? '0');
      const isDisplay = v.includes(L.display) && v.startsWith(`${L.displayWeight} `);
      (this as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = isDisplay ? `${(L.tracking * px).toFixed(1)}px` : '0px';
    },
  });
  L = LOOKS[inp.style ?? 'streaming'];
  WHITE = L.text;
  const ink = L === LOOKS.cinema ? (inp.theme === 'red' ? RED : L.text) : L.ink;
  const muted = L.muted;
  const m = Math.round(W * 0.055);
  const s = inp.s;
  const name = U(inp.privacy.hideName ? 'My' : possessive(inp.who));
  const visTop = s.top;
  if (typeof L.bg === 'string') {
    ctx.fillStyle = L.bg;
    ctx.fillRect(0, 0, W, H);
  } else L.bg(ctx, W, H, s);
  ctx.textBaseline = 'alphabetic';

  // corner header
  ctx.fillStyle = L === LOOKS.bold ? '#FFFFFF' : RED;
  ctx.font = `${Math.round(W * 0.03)}px ${BRAND}`;
  ctx.fillText('BINGE TAPE', m, m + W * 0.03);
  ctx.fillStyle = L.text;
  ctx.font = S(W * 0.02);
  ctx.textAlign = 'right';
  ctx.fillText(`${name} ${s.year}`, W - m, m + W * 0.028);
  ctx.textAlign = 'left';

  const story = inp.format === 'story';
  const wide = inp.format === 'wide';

  if (inp.type === 'summary') {
    // poster panels with thin gutters (spec §23.5F)
    const panels = visTop.slice(0, wide ? 5 : 4);
    const gut = Math.round(W * 0.012);
    const top = m + W * 0.06;
    const ph = story ? H * 0.27 : wide ? H * 0.3 : H * 0.26;
    const pw = (W - m * 2 - gut * (panels.length - 1)) / panels.length;
    for (let i = 0; i < panels.length; i++) await poster(ctx, panels[i], inp.enrich[panels[i].key], m + i * (pw + gut), top, pw, ph, inp.privacy);
    let y = top + ph + W * 0.05;
    ctx.fillStyle = ink;
    fitFont(ctx, `${name} ${s.year}`, W - m * 2, story ? 190 : wide ? 96 : 130);
    ctx.fillText(`${name} ${s.year}`, m, y + (story ? 150 : wide ? 70 : 100));
    y += story ? 190 : wide ? 92 : 130;
    const h = fmtHours(s.totals.seconds);
    const stats: [string, string][] = [
      [`${fmtInt(h.h)}${s.totals.estimated ? '*' : ''}`, 'hours'],
      [fmtInt(s.totals.titles), 'titles'],
      [fmtInt(s.totals.episodes), 'episodes'],
      [s.byHour ? fmtClock(s.byHour.indexOf(Math.max(...s.byHour))) : MONTHS[s.busiestMonth].slice(0, 3), s.byHour ? 'peak hour' : 'top month'],
    ];
    rule(ctx, m, y, W - m * 2, L.rule);
    const cw = (W - m * 2) / 4;
    stats.forEach(([v, l], i) => {
      ctx.fillStyle = ink;
      ctx.font = D(story ? 84 : wide ? 44 : 62);
      ctx.fillText(v, m + i * cw, y + (story ? 110 : wide ? 60 : 82));
      ctx.fillStyle = muted;
      ctx.font = D(story ? 26 : wide ? 15 : 20);
      ctx.font = S(story ? 26 : wide ? 15 : 20);
      ctx.fillText(U(l), m + i * cw, y + (story ? 148 : wide ? 82 : 112));
    });
    y += story ? 190 : wide ? 100 : 140;
    rule(ctx, m, y, W - m * 2, L.rule);
    if (story) {
      // top 5 list (story only; square and wide don't have the height)
      const list = s.top.slice(0, story ? 5 : 3);
      const lh = story ? 66 : 50;
      list.forEach((t, i) => {
        ctx.fillStyle = ink;
        ctx.font = D(story ? 54 : 38);
        ctx.fillText(String(i + 1), m, y + lh * (i + 1));
        ctx.fillStyle = WHITE;
        fitFont(ctx, U(label(t, inp.privacy)), W - m * 2 - 90, story ? 54 : 38);
        ctx.fillText(U(label(t, inp.privacy)), m + (story ? 70 : 50), y + lh * (i + 1));
      });
      y += lh * list.length + (story ? 40 : 26);
      rule(ctx, m, y, W - m * 2, L.rule);
    }
    if (!wide) {
    ctx.fillStyle = ink;
    ctx.font = S(story ? 30 : 22);
    ctx.fillText(U('Persona'), m, y + (story ? 60 : wide ? 34 : 44));
    ctx.fillStyle = WHITE;
    fitFont(ctx, U(s.persona.name), W - m * 2, story ? 110 : wide ? 54 : 70);
    ctx.fillText(U(s.persona.name), m, y + (story ? 165 : wide ? 90 : 116));
    ctx.fillStyle = muted;
    ctx.font = B(story ? 38 : wide ? 22 : 28, true);
    wrap(ctx, s.persona.tagline, m, y + (story ? 225 : wide ? 122 : 156), W - m * 2, story ? 48 : 30);
    }
    if (s.totals.estimated) {
      ctx.font = B(story ? 20 : 14);
      ctx.fillText('* estimated from the quick export', m, H - m - (story ? 175 : 40));
    }
  } else if (inp.type === 'top10') {
    ctx.fillStyle = ink;
    fitFont(ctx, U('Top 10'), W - m * 2, story ? 260 : wide ? 110 : 170);
    ctx.fillText(U('Top 10'), m, m + W * 0.06 + (story ? 220 : wide ? 90 : 140));
    const list = s.top.slice(0, 10);
    const startY = m + W * 0.06 + (story ? 290 : wide ? 120 : 190);
    const cols = wide ? 2 : story ? 1 : 2;
    const rowsN = Math.ceil(list.length / cols);
    const rh = (H - startY - m * 2 - (story ? 150 : 0)) / rowsN;
    const colW = (W - m * 2) / cols;
    for (let i = 0; i < list.length; i++) {
      const col = Math.floor(i / rowsN);
      const row = i % rowsN;
      const x = m + col * colW;
      const y = startY + row * rh;
      ctx.save();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.font = D(Math.round(rh * 0.95));
      ctx.strokeText(String(i + 1), x, y + rh * 0.88);
      const nw = ctx.measureText(String(i + 1)).width;
      ctx.restore();
      const ph = rh * 0.86;
      await poster(ctx, list[i], inp.enrich[list[i].key], x + nw + 10, y + rh * 0.07, ph * 0.667, ph, inp.privacy);
      ctx.fillStyle = WHITE;
      fitFont(ctx, U(label(list[i], inp.privacy)), colW - nw - ph * 0.667 - 40, Math.min(48, rh * 0.32));
      ctx.fillText(U(label(list[i], inp.privacy)), x + nw + 10 + ph * 0.667 + 20, y + rh * 0.58);
    }
  } else if (inp.type === 'still' && s.biggestDay) {
    // Text block is laid out bottom-up from the footer, measured first, so nothing collides
    // and there is no dead space; the artwork fills everything above it.
    const b = s.biggestDay;
    const t = s.titles.find((x) => x.name === b.topShow);
    const u = Math.min(W, H) / 1080;
    const tw = W - m * 2;
    const bottom = H - (story ? m + 28 + 110 + 56 : m + 46 * u); // room for the story wordmark / footer line
    const show = t ? label(t, inp.privacy) : b.topShow;
    const day = fmtDate(b.date, { weekday: true }).split(',')[0];
    // sub lines
    const subPx = (story ? 70 : wide ? 44 : 56) * u;
    const subLh = subPx * 1.12;
    const sub2Y = bottom;
    const sub1Y = sub2Y - subLh;
    // "YOU WERE."
    const youPx = fitFont(ctx, U('You were.'), tw, (story ? 230 : wide ? 150 : 180) * u);
    const youY = sub1Y - subPx * 0.95 - 22 * u;
    // question: up to 2 lines, shrinking for long titles
    const q = `Are you still watching ${show}?`;
    let qPx = (story ? 56 : wide ? 36 : 44) * u;
    const minQ = qPx * 0.7;
    let qLines: string[] = [];
    for (; ; qPx -= 1) {
      ctx.font = B(qPx);
      qLines = [];
      let cur = '';
      for (const w of q.split(' ')) {
        const test = cur ? cur + ' ' + w : w;
        if (ctx.measureText(test).width > tw && cur) { qLines.push(cur); cur = w; } else cur = test;
      }
      if (cur) qLines.push(cur);
      if (qLines.length <= 2 || qPx <= minQ) break;
    }
    const qLh = qPx * 1.22;
    const qLastY = youY - youPx * 0.8 - 30 * u;
    const qTop = qLastY - (qLines.length - 1) * qLh - qPx;
    // artwork: fills the card down to just below the question, then fades to the background
    const artH = Math.min(H, qTop + (H - qTop) * 0.35);
    if (t) await poster(ctx, t, inp.enrich[t.key], 0, 0, W, artH, inp.privacy, true);
    const solid = typeof L.bg === 'string' ? L.bg : '#0b0b0b';
    const g = ctx.createLinearGradient(0, 0, 0, H);
    const fadeAt = Math.max(0.05, (qTop - 40 * u) / H);
    g.addColorStop(0, solid + '00');
    g.addColorStop(Math.max(0, fadeAt - 0.22), solid + '33');
    g.addColorStop(Math.min(1, fadeAt + 0.06), solid);
    g.addColorStop(1, solid);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // draw
    ctx.fillStyle = WHITE;
    ctx.font = B(qPx);
    qLines.forEach((l, i) => ctx.fillText(l, m, qLastY - (qLines.length - 1 - i) * qLh));
    ctx.fillStyle = ink;
    fitFont(ctx, U('You were.'), tw, youPx);
    ctx.fillText(U('You were.'), m, youY);
    setTracking(ctx, 0);
    ctx.fillStyle = WHITE;
    ctx.font = D(subPx);
    ctx.fillText(U(`For ${b.topShowPlays} episodes.`), m, sub1Y);
    ctx.fillText(U(`On a ${day}.`), m, sub2Y);
  } else if (inp.type === 'persona') {
    const pc = s.persona.color;
    ctx.fillStyle = pc;
    const cw = story ? W * 0.76 : wide ? W * 0.34 : W * 0.56;
    const ch = cw * 1.45;
    const cx = wide ? m : (W - cw) / 2;
    const cy = wide ? (H - ch * 0.82) / 2 : story ? H * 0.12 : (H - ch * 0.82) / 2;
    const chh = wide || !story ? ch * 0.82 : ch;
    ctx.fillRect(cx, cy, cw, chh);
    const foil = ctx.createLinearGradient(cx, cy, cx + cw, cy + chh);
    foil.addColorStop(0, 'rgba(255,255,255,0)');
    foil.addColorStop(0.45, 'rgba(255,255,255,0.18)');
    foil.addColorStop(0.55, 'rgba(255,200,255,0.12)');
    foil.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = foil;
    ctx.fillRect(cx, cy, cw, chh);
    ctx.fillStyle = s.persona.ink;
    ctx.font = D(Math.round(cw * 0.04));
    ctx.font = S(cw * 0.04);
    ctx.fillText(`${name} ${U('viewer persona')}`, cx + cw * 0.07, cy + cw * 0.1);
    fitFont(ctx, U(s.persona.name), cw * 0.86, cw * 0.2);
    ctx.fillText(U(s.persona.name), cx + cw * 0.07, cy + chh * 0.72);
    ctx.font = B(Math.round(cw * 0.05), true);
    wrap(ctx, s.persona.tagline, cx + cw * 0.07, cy + chh * 0.8, cw * 0.86, cw * 0.065);
    ctx.font = D(Math.round(cw * 0.48));
    ctx.globalAlpha = 0.25;
    ctx.fillText('B', cx + cw * 0.55, cy + chh * 0.5);
    ctx.globalAlpha = 1;
    // traits
    const tx = wide ? cx + cw + m : m;
    let ty = wide ? cy + 40 : cy + chh + (story ? 110 : 70);
    ctx.fillStyle = ink;
    ctx.font = D(story ? 30 : 22);
    ctx.font = S(story ? 30 : 22);
    ctx.fillText(U('Character traits'), tx, ty);
    ty += story ? 70 : 46;
    ctx.fillStyle = WHITE;
    for (const i of s.insights.slice(0, wide ? 3 : story ? 3 : 2)) {
      ctx.font = D(story ? 50 : 34);
      ctx.fillText(U(i.trait), tx, ty);
      ctx.fillStyle = muted;
      ctx.font = B(story ? 30 : 22, true);
      const n = wrap(ctx, i.line, tx, ty + (story ? 44 : 30), (wide ? W - tx - m : W - m * 2), story ? 38 : 28);
      ctx.fillStyle = WHITE;
      ty += (story ? 110 : 76) + (n - 1) * (story ? 38 : 28);
    }
  } else if (inp.type === 'credits') {
    ctx.textAlign = 'center';
    let y = H * 0.14;
    ctx.fillStyle = ink;
    fitFont(ctx, `${name} ${s.year}`, W - m * 2, story ? 120 : 80);
    ctx.fillText(`${name} ${s.year}`, W / 2, y);
    y += story ? 120 : wide ? 60 : 80;
    const rows: [string, string[]][] = [
      [U('Directed by'), [inp.privacy.hideName ? U('You') : U(inp.who)]],
      [U('Starring'), s.top.slice(0, story ? 4 : 3).map((t) => U(label(t, inp.privacy)))],
      [U('Total runtime'), [U(`${fmtInt(Math.floor(s.totals.seconds / 3600))} hours${s.totals.estimated ? ' (est.)' : ''}`)]],
      [U('Persona'), [U(s.persona.name)]],
      [U('Snacks consumed'), [U('Unknown (but significant)')]],
    ];
    const rs = story ? 1 : wide ? 0.5 : 0.7;
    for (const [role, names] of rows) {
      ctx.fillStyle = muted;
      ctx.font = D(Math.round(28 * rs));
      ctx.fillText(role, W / 2, y);
      y += 50 * rs;
      ctx.fillStyle = WHITE;
      for (const n of names) {
        fitFont(ctx, n, W - m * 2, Math.round(56 * rs));
        ctx.fillText(n, W / 2, y);
        y += 62 * rs;
      }
      y += 40 * rs;
    }
    ctx.fillStyle = muted;
    ctx.font = B(Math.round(32 * rs), true);
    ctx.fillText('No sleep schedules were harmed in the making of this year.', W / 2, Math.min(y + 20, H - m * 2.5), W - m * 2);
    ctx.textAlign = 'left';
  } else if (inp.type === 'title' && inp.title) {
    const t = inp.title;
    await poster(ctx, t, inp.enrich[t.key], wide ? 0 : m, wide ? 0 : m + W * 0.06, wide ? W * 0.45 : W - m * 2, wide ? H : story ? H * 0.55 : H * 0.48, inp.privacy, !wide);
    const x = wide ? W * 0.45 + m : m;
    let y = wide ? H * 0.3 : story ? H * 0.68 : H * 0.66;
    ctx.fillStyle = ink;
    ctx.font = D(story ? 30 : 22);
    ctx.fillText(`${name} ${s.year}`, x, y - (story ? 70 : 50));
    ctx.fillStyle = WHITE;
    fitFont(ctx, U(label(t, inp.privacy)), W - x - m, story ? 140 : 90);
    ctx.fillText(U(label(t, inp.privacy)), x, y + 20);
    y += story ? 110 : 80;
    ctx.fillStyle = muted;
    ctx.font = B(story ? 36 : 26);
    const rank = s.top.indexOf(t) + 1;
    const lines = [
      t.kind === 'series' ? `${fmtInt(t.plays)} episodes · ${fmtHours(t.seconds).text}` : `${t.plays} viewing${t.plays > 1 ? 's' : ''}`,
      `${fmtDate(t.firstSeen)} → ${fmtDate(t.lastSeen)}`,
      rank ? `#${rank} of ${s.year}` : '',
    ].filter(Boolean);
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * (story ? 50 : 36)));
  }

  // giant spread wordmark + watermark
  ctx.fillStyle = L === LOOKS.bold ? '#FFFFFF' : RED;
  setTracking(ctx, 0);
  // Spread wordmark along the bottom of story cards, where the layouts leave room for it
  if (story && (inp.type === 'summary' || inp.type === 'still' || inp.type === 'top10' || inp.type === 'credits' || inp.type === 'title')) {
    ctx.font = `110px ${BRAND}`;
    spaced(ctx, 'BINGE TAPE', m, H - m - 28, W - m * 2);
  }
  ctx.fillStyle = muted;
  ctx.font = D(Math.round(W * 0.017));
  ctx.textAlign = 'right';
  ctx.fillText(U(`Get yours at ${(location.host || 'bingetape.com').replace(/^www\./, '')} · Not affiliated with Netflix`), W - m, H - m * 0.55);
  ctx.textAlign = 'left';
  if (L.grain) grain(ctx, W, H);
  setTracking(ctx, 0);
  return c;
}

export const toBlob = (c: HTMLCanvasElement) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Export failed'))), 'image/png'));
