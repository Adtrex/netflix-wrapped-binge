/**
 * Editorial share-poster designs. Each one is drawn on a canvas with flat colour, a strict grid,
 * real key art and print-style details (rank tiles, hairlines, halftone, paper folds), so the
 * result reads like a designed poster rather than a generated image.
 */
import type { Enrichment, Stats, TitleStat } from '../engine/types';
import { fmtDate, fmtHours, fmtInt } from '../engine/format';
import { img } from '../lib/enrich';
import { palette } from '../components/ui';
import { possessive } from '../lib/store';
import { label, loadImage, type Privacy } from './render';

export type Design = 'review' | 'wall' | 'ranked' | 'onesheet';

export interface DesignInput {
  design: Design;
  colorway: number;
  W: number;
  H: number;
  s: Stats;
  who: string;
  enrich: Record<string, Enrichment>;
  privacy: Privacy;
}

const INTER = '"Inter Variable", "Helvetica Neue", Arial, sans-serif';
const ANTON = '"Anton", Impact, "Arial Narrow", sans-serif';
const NEWS = '"Newsreader", Georgia, serif';
const font = (weight: number | string, px: number, fam: string) => `${weight} ${Math.round(px)}px ${fam}`;

/** Colourways offered per design (name + swatch colour for the picker). */
export const COLORWAYS: Record<Design, { name: string; swatch: string }[]> = {
  review: [{ name: 'Rust', swatch: '#7B2F22' }, { name: 'Navy', swatch: '#17305A' }, { name: 'Forest', swatch: '#1F3A2E' }],
  wall: [{ name: 'Midnight', swatch: '#1D3461' }, { name: 'Oxblood', swatch: '#6B1B1B' }, { name: 'Paper', swatch: '#F1EEE7' }],
  ranked: [{ name: 'Red', swatch: '#C8102E' }, { name: 'Amber', swatch: '#E8A33D' }, { name: 'Electric', swatch: '#2F7DF6' }],
  onesheet: [{ name: 'Rust', swatch: '#8E3B29' }, { name: 'Teal', swatch: '#1E4B5F' }, { name: 'Ink', swatch: '#2B2B2B' }],
};

export const DESIGN_LABELS: Record<Design, string> = { review: 'Year in Review', wall: 'Poster Wall', ranked: 'Ranked', onesheet: 'One-sheet' };

/* ── small canvas helpers ─────────────────────────────────── */
type Ctx = CanvasRenderingContext2D & { letterSpacing?: string };

function track(ctx: Ctx, px: number) {
  ctx.letterSpacing = `${px.toFixed(1)}px`;
}

async function art(t: TitleStat | undefined, en: Enrichment | undefined, p: Privacy, wide: boolean, size: Parameters<typeof img>[1]) {
  if (!t || p.hidden.has(t.key) || p.guilty === t.key) return null;
  if (!en || en.confidence < 0.6) return null;
  const path = wide ? en.backdrop ?? en.poster : en.poster ?? en.backdrop;
  return loadImage(img(path, size));
}

function cover(ctx: Ctx, im: HTMLImageElement, x: number, y: number, w: number, h: number, fy = 0.35) {
  const r = Math.max(w / im.width, h / im.height);
  const iw = im.width * r;
  const ih = im.height * r;
  ctx.drawImage(im, x + (w - iw) / 2, y + (h - ih) * fy, iw, ih);
}

function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Flat, poster-like stand-in when there's no artwork (or the title is hidden). */
/** Generated art when there is no key art. Wide (banner) art carries no title, since the designs print titles elsewhere and it would collide with headlines. */
function fallbackArt(ctx: Ctx, t: TitleStat | undefined, p: Privacy, x: number, y: number, w: number, h: number, label = true) {
  const hidden = !!t && (p.hidden.has(t.key) || p.guilty === t.key);
  const pal = palette(t ? (hidden ? 'x' + t.key : t.key) : 'none');
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = hidden ? '#1b1b1b' : pal.b;
  ctx.fillRect(x, y, w, h);
  if (!hidden) {
    const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
    g.addColorStop(0, pal.b);
    g.addColorStop(1, pal.a);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    const v = ctx.createRadialGradient(x + w * 0.5, y + h * 0.45, 0, x + w * 0.5, y + h * 0.45, Math.max(w, h) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = v;
    ctx.fillRect(x, y, w, h);
  }
  if (!label && !hidden) {
    ctx.restore();
    return;
  }
  ctx.fillStyle = hidden ? '#C8102E' : '#FFFFFF';
  const text = hidden ? 'CLASSIFIED' : (t?.name ?? '').toUpperCase();
  const size = Math.max(12, Math.min(w * 0.16, (w * 1.7) / Math.max(5, text.length)));
  ctx.font = font(400, size, ANTON);
  const lines = wrapLines(ctx, text, w * 0.84).slice(0, 3);
  lines.forEach((l, i) => ctx.fillText(l, x + w * 0.08, y + h * 0.9 - (lines.length - 1 - i) * size * 1.02));
  ctx.restore();
}

async function drawArt(ctx: Ctx, t: TitleStat | undefined, s: DesignInput, x: number, y: number, w: number, h: number, wide: boolean, fy = 0.35) {
  const im = await art(t, t && s.enrich[t.key], s.privacy, wide, w > 600 ? 'w1280' : w > 260 ? 'w780' : 'w342');
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (im) cover(ctx, im, x, y, w, h, fy);
  else fallbackArt(ctx, t, s.privacy, x, y, w, h, !wide);
  ctx.restore();
}

function wrapLines(ctx: Ctx, text: string, maxW: number) {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Largest size (≤ max) at which `text` fits in maxW. Leaves ctx.font set. */
function fit(ctx: Ctx, text: string, maxW: number, max: number, f: (px: number) => string) {
  let px = max;
  ctx.font = f(px);
  const w = ctx.measureText(text).width;
  if (w > maxW) px = Math.floor((px * maxW) / w);
  ctx.font = f(px);
  return px;
}

/** Wrap to at most `maxLines`, shrinking until it fits. */
function fitWrap(ctx: Ctx, text: string, maxW: number, maxLines: number, max: number, min: number, f: (px: number) => string) {
  let px = max;
  for (; px > min; px -= 1) {
    ctx.font = f(px);
    const lines = wrapLines(ctx, text, maxW);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { px, lines };
  }
  ctx.font = f(min);
  const lines = wrapLines(ctx, text, maxW);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = lines[maxLines - 1];
    while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
    lines[maxLines - 1] = last + '…';
  }
  return { px: min, lines };
}

function paperNoise(ctx: Ctx, W: number, H: number, alpha: number) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const t = tile.getContext('2d')!;
  const d = t.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = Math.random() * 255;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = alpha * 255 * Math.random();
  }
  t.putImageData(d, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
  ctx.fillRect(0, 0, W, H);
}

const meta = (t: TitleStat) => (t.kind === 'series' ? `${fmtInt(t.plays)} episode${t.plays === 1 ? '' : 's'}` : t.plays > 1 ? `Film · ${t.plays} viewings` : 'Film');
const host = () => (location.host || 'bingetape.com').replace(/^www\./, '');

/* ── entry ────────────────────────────────────────────────── */
export async function renderDesign(s: DesignInput): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  c.width = s.W;
  c.height = s.H;
  const ctx = c.getContext('2d') as Ctx;
  ctx.textBaseline = 'alphabetic';
  if (s.design === 'review') await review(ctx, s);
  else if (s.design === 'wall') await wall(ctx, s);
  else if (s.design === 'ranked') await ranked(ctx, s);
  else await onesheet(ctx, s);
  track(ctx, 0);
  return c;
}

const nameOf = (s: DesignInput) => (s.privacy.hideName ? 'My' : possessive(s.who));

/* ── 1. Year in Review (editorial list) ───────────────────── */
async function review(ctx: Ctx, s: DesignInput) {
  const P = [
    { bg: '#7B2F22', head: '#CDEFE6', tile: '#4E8F88', tile1: '#CDEFE6', tileInk: '#7B2F22' },
    { bg: '#17305A', head: '#FFFFFF', tile: '#E9B44C', tile1: '#FFFFFF', tileInk: '#17305A' },
    { bg: '#1F3A2E', head: '#F3E9D2', tile: '#D9774F', tile1: '#F3E9D2', tileInk: '#1F3A2E' },
  ][s.colorway % 3];
  const { W, H } = s;
  const wide = W > H * 1.3;
  const u = (wide ? H : W) / 1080;
  const m = 48 * u;
  const top = s.s.top.slice(0, 10);
  ctx.fillStyle = P.bg;
  ctx.fillRect(0, 0, W, H);

  // header band: copy on the left, #1 artwork on the right, headline overlapping the seam
  const bandH = wide ? H * 0.5 : H * (H / W > 1.6 ? 0.3 : W === H ? 0.33 : 0.37);
  const bandW = wide ? W * 0.4 : W;
  const imgX = wide ? 0 : W * 0.47;
  await drawArt(ctx, top[0], s, imgX, 0, bandW - imgX, bandH, true, 0.3);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = font(400, 34 * u, ANTON);
  ctx.fillText('BINGE TAPE', m, m + 30 * u);
  const textTop = wide ? bandH + 20 * u : 0;
  track(ctx, 1.5 * u);
  // kicker: must stop short of the artwork, so long names wrap (upwards) and shrink a little
  const kickW = wide ? bandW - m * 2 : imgX - m - 28 * u;
  const kick = fitWrap(ctx, `${nameOf(s)} ${s.s.year} year in review`.toUpperCase(), kickW, 2, 26 * u, 18 * u, (px) => font(700, px, INTER));
  const kickY = wide ? textTop + 30 * u : bandH * 0.36;
  const kickLh = kick.px * 1.25;
  kick.lines.forEach((l, i) => ctx.fillText(l, m, wide ? kickY + i * kickLh : kickY - (kick.lines.length - 1 - i) * kickLh));
  track(ctx, 0);
  const kickExtra = wide ? (kick.lines.length - 1) * kickLh : 0; // wide: the headline moves down for a 2nd kicker line
  const lines = ['MOST', 'WATCHED'];
  const headMax = wide ? bandW - m * 2 : W * 0.66;
  const room = wide ? H - textTop - kickExtra - 60 * u - m : bandH * 0.64 - 24 * u;
  track(ctx, -3 * u);
  let hp = fit(ctx, 'WATCHED', headMax, room / 1.72, (px) => font(900, px, INTER));
  hp = Math.min(hp, room / 1.72);
  ctx.font = font(900, hp, INTER);
  ctx.fillStyle = P.head;
  const baseY = wide ? textTop + kickExtra + 48 * u + hp * 0.9 : bandH - 20 * u - hp * 0.86;
  lines.forEach((l, i) => ctx.fillText(l, m - 4 * u, baseY + i * hp * 0.86));
  track(ctx, 0);

  // list
  const lx = wide ? bandW + m * 0.6 : m;
  const lw = (wide ? W - bandW - m * 1.6 : W - m * 2);
  const ly = wide ? m : bandH + 34 * u;
  const footer = 70 * u;
  const lh = (wide ? H - m * 2 : H - ly - footer - m * 0.5);
  const cols = 2;
  const rowsN = 5;
  const gap = 26 * u;
  const colW = (lw - gap) / cols;
  const rowH = lh / rowsN;
  for (let i = 0; i < Math.min(10, top.length); i++) {
    const t = top[i];
    const col = Math.floor(i / rowsN);
    const row = i % rowsN;
    const x = lx + col * (colW + gap);
    const y = ly + row * rowH;
    const h = rowH - 12 * u;
    const tw = Math.min(h * 0.74, 78 * u);
    ctx.fillStyle = i === 0 ? P.tile1 : P.tile;
    ctx.fillRect(x, y, tw, h);
    ctx.fillStyle = P.tileInk;
    ctx.font = font(600, Math.min(h * 0.42, tw * 0.62), NEWS);
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x + tw / 2, y + h - h * 0.14);
    ctx.textAlign = 'left';
    const pw = h * 0.667;
    await drawArt(ctx, t, s, x + tw, y, pw, h, false, 0.2);
    const tx = x + tw + pw + 18 * u;
    const maxW = colW - (tx - x) - 4 * u;
    ctx.fillStyle = '#FFFFFF';
    const { px, lines: tl } = fitWrap(ctx, label(t, s.privacy), maxW, 2, Math.min(32 * u, h * 0.24), 15 * u, (p) => font(700, p, INTER));
    const metaPx = Math.max(13 * u, px * 0.72);
    const blockBottom = y + h - 10 * u;
    ctx.font = font(400, metaPx, INTER);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(meta(t), tx, blockBottom);
    ctx.font = font(700, px, INTER);
    ctx.fillStyle = '#FFFFFF';
    tl.forEach((l, k) => ctx.fillText(l, tx, blockBottom - metaPx * 1.35 - (tl.length - 1 - k) * px * 1.12));
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x + tw, y + h + 5 * u, colW - tw, Math.max(1, 1.5 * u));
  }

  // footer
  ctx.fillStyle = '#FFFFFF';
  ctx.font = font(500, 30 * u, INTER);
  if (!wide) ctx.fillText(`Get yours at ${host()}`, m, H - m * 0.9);
  ctx.font = font(400, 17 * u, INTER);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.textAlign = 'right';
  ctx.fillText('Not affiliated with Netflix', W - m, H - m * (wide ? 0.4 : 0.9));
  ctx.textAlign = 'left';
}

/* ── 2. Poster Wall ───────────────────────────────────────── */
async function wall(ctx: Ctx, s: DesignInput) {
  const P = [
    { bg: '#0D0D0F', banner: '#1D3461', text: '#FFFFFF', sub: 'rgba(255,255,255,0.6)', badge: '#FFFFFF', badgeInk: '#0D0D0F' },
    { bg: '#0D0D0F', banner: '#6B1B1B', text: '#FFFFFF', sub: 'rgba(255,255,255,0.6)', badge: '#FFFFFF', badgeInk: '#0D0D0F' },
    { bg: '#F1EEE7', banner: '#141414', text: '#FFFFFF', sub: 'rgba(20,20,20,0.6)', badge: '#141414', badgeInk: '#F1EEE7' },
  ][s.colorway % 3];
  const { W, H } = s;
  const wide = W > H * 1.3;
  const u = (wide ? H : W) / 1080;
  const m = 36 * u;
  const top = s.s.top;
  ctx.fillStyle = P.bg;
  ctx.fillRect(0, 0, W, H);
  paperNoise(ctx, W, H, 0.05);

  // banner
  const bx = m;
  const by = m;
  const bw = wide ? W * 0.36 : W - m * 2;
  const bh = wide ? H - m * 2 : H * (H / W > 1.6 ? 0.22 : W === H ? 0.3 : 0.29);
  const r = 22 * u;
  ctx.save();
  rrect(ctx, bx, by, bw, bh, r);
  ctx.clip();
  ctx.fillStyle = P.banner;
  ctx.fillRect(bx, by, bw, bh);
  const ix = wide ? bx : bx + bw * 0.5;
  const iy = wide ? by : by;
  const iw = wide ? bw : bw * 0.5;
  const ih = wide ? bh * 0.48 : bh;
  await drawArt(ctx, top[0], s, ix, iy, iw, ih, true, 0.3);
  // soft seam so the banner colour bleeds into the photo
  const seam = wide ? ctx.createLinearGradient(0, iy + ih - 90 * u, 0, iy + ih) : ctx.createLinearGradient(ix, 0, ix + 90 * u, 0);
  seam.addColorStop(0, P.banner);
  seam.addColorStop(1, P.banner + '00');
  ctx.fillStyle = seam;
  if (wide) ctx.fillRect(ix, iy + ih - 90 * u, iw, 90 * u);
  else ctx.fillRect(ix, iy, 90 * u, ih);
  ctx.restore();

  const tx = bx + 40 * u;
  const tTop = wide ? by + ih + 20 * u : by;
  const tH = wide ? bh - ih - 20 * u : bh;
  ctx.fillStyle = P.text;
  ctx.font = font(400, 36 * u, ANTON);
  ctx.fillText('BINGE TAPE', tx, tTop + 58 * u);
  const maxHead = wide ? bw - 80 * u : bw * 0.5 - 60 * u;
  // headline sits on the bottom edge; the kicker sits right above it
  const room = tH - 58 * u - 40 * u - 34 * u - 40 * u;
  track(ctx, -2.5 * u);
  const hp = Math.min(fit(ctx, 'WATCHED', maxHead, 150 * u, (px) => font(900, px, INTER)), room / 1.72);
  const base = tTop + tH - 40 * u;
  const mostY = base - hp * 0.88;
  ctx.font = font(900, hp, INTER);
  ctx.fillText('MOST', tx - 3 * u, mostY);
  ctx.fillText('WATCHED', tx - 3 * u, base);
  track(ctx, 1.5 * u);
  const kick = `${nameOf(s)} ${s.s.year} year in review`.toUpperCase();
  ctx.font = font(700, fit(ctx, kick, maxHead, 24 * u, (px) => font(700, px, INTER)), INTER);
  ctx.fillText(kick, tx, mostY - hp * 0.76 - 22 * u);
  track(ctx, 0);

  // poster grid
  const story = H / W > 1.6;
  const cols = wide ? 4 : story ? 3 : 4;
  const rows = wide ? 2 : story ? 3 : 2;
  const gx = wide ? bx + bw + m * 0.8 : m;
  const gy = wide ? m : by + bh + 28 * u;
  const gw = wide ? W - gx - m : W - m * 2;
  const gh = (wide ? H - m * 2 : H - gy - m - 44 * u);
  const gap = 14 * u;
  let cw = (gw - gap * (cols - 1)) / cols;
  let ch = cw * 1.5;
  if (ch * rows + gap * (rows - 1) > gh) {
    ch = (gh - gap * (rows - 1)) / rows;
    cw = ch / 1.5;
  }
  const ox = gx + (gw - (cw * cols + gap * (cols - 1))) / 2;
  for (let i = 0; i < Math.min(cols * rows, top.length); i++) {
    const x = ox + (i % cols) * (cw + gap);
    const y = gy + Math.floor(i / cols) * (ch + gap);
    ctx.save();
    rrect(ctx, x, y, cw, ch, 14 * u);
    ctx.clip();
    await drawArt(ctx, top[i], s, x, y, cw, ch, false, 0.2);
    ctx.restore();
    const b = 46 * u;
    ctx.fillStyle = P.badge;
    rrect(ctx, x + 10 * u, y + 10 * u, b, b, 10 * u);
    ctx.fill();
    ctx.fillStyle = P.badgeInk;
    ctx.font = font(800, b * 0.56, INTER);
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), x + 10 * u + b / 2, y + 10 * u + b * 0.7);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = P.sub;
  ctx.font = font(500, 20 * u, INTER);
  ctx.fillText(`Get yours at ${host()} · ${fmtInt(fmtHours(s.s.totals.seconds).h)} hours · ${fmtInt(s.s.totals.titles)} titles`, wide ? gx : m, H - m * 0.7);
  ctx.textAlign = 'right';
  ctx.font = font(400, 16 * u, INTER);
  ctx.fillText('Not affiliated with Netflix', W - m, H - m * 0.7);
  ctx.textAlign = 'left';
}

/* ── 3. Ranked (dark cards) ───────────────────────────────── */
async function ranked(ctx: Ctx, s: DesignInput) {
  const P = [
    { accent: '#C8102E', gold: '#D9B77E' },
    { accent: '#E08A1E', gold: '#F2E3C6' },
    { accent: '#2F7DF6', gold: '#BFD7FF' },
  ][s.colorway % 3];
  const { W, H } = s;
  const wide = W > H * 1.3;
  const u = (wide ? H : W) / 1080;
  const m = 34 * u;
  ctx.fillStyle = '#070707';
  ctx.fillRect(0, 0, W, H);
  paperNoise(ctx, W, H, 0.04);

  const n = Math.min(wide || W === H ? 6 : 10, s.s.top.length);
  const top = s.s.top.slice(0, n);
  // header — three lines of condensed type in three colours
  const hw = W - m * 2;
  let y = m;
  ctx.font = font(400, 10, ANTON);
  const l1a = `THE ${n} `;
  const l1b = n === 1 ? 'TITLE' : 'TITLES';
  const p1 = fit(ctx, l1a + l1b, hw, wide ? 92 * u : 150 * u, (px) => font(400, px, ANTON));
  y += p1 * 0.95;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(l1a, m, y);
  ctx.fillStyle = P.accent;
  ctx.fillText(l1b, m + ctx.measureText(l1a).width, y);
  const l2 = `${s.privacy.hideName ? 'You' : s.who} watched most in ${s.s.year}.`.toUpperCase();
  const p2 = fit(ctx, l2, hw, p1 * 0.62, (px) => font(400, px, ANTON));
  y += p2 * 1.08;
  ctx.fillStyle = P.gold;
  ctx.fillText(l2, m, y);
  track(ctx, 2 * u);
  const l3 = `${fmtInt(fmtHours(s.s.totals.seconds).h)} HOURS. ${fmtInt(s.s.totals.titles)} TITLES. NO REGRETS.`;
  const p3 = fit(ctx, l3, hw * 0.8, p2 * 0.62, (px) => font(400, px, ANTON));
  y += p3 * 1.5;
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.fillText(l3, m, y);
  track(ctx, 0);
  y += 26 * u;

  // cards
  const cols = wide ? 3 : 2;
  const rows = Math.ceil(n / cols);
  const gap = 12 * u;
  const cw = (W - m * 2 - gap * (cols - 1)) / cols;
  const ch = (H - y - m - 30 * u - gap * (rows - 1)) / rows;
  for (let i = 0; i < n; i++) {
    const t = top[i];
    const x = m + (i % cols) * (cw + gap);
    const cy = y + Math.floor(i / cols) * (ch + gap);
    ctx.fillStyle = '#111111';
    ctx.fillRect(x, cy, cw, ch);
    const iw = cw * 0.5;
    await drawArt(ctx, t, s, x, cy, iw, ch, true, 0.3);
    const fade = ctx.createLinearGradient(x + iw * 0.55, 0, x + iw, 0);
    fade.addColorStop(0, 'rgba(17,17,17,0)');
    fade.addColorStop(1, 'rgba(17,17,17,1)');
    ctx.fillStyle = fade;
    ctx.fillRect(x + iw * 0.55, cy, iw * 0.45 + 1, ch);
    ctx.strokeStyle = '#2A2A2A';
    ctx.lineWidth = Math.max(1, 2 * u);
    ctx.strokeRect(x, cy, cw, ch);
    // rank square
    const rs = Math.min(ch * 0.44, 92 * u);
    ctx.fillStyle = P.accent;
    ctx.fillRect(x, cy, rs, rs);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = font(400, rs * 0.78, ANTON);
    ctx.fillText(String(i + 1), x + rs / 2, cy + rs * 0.82);
    ctx.textAlign = 'left';
    // copy
    const tx = x + iw + 14 * u;
    const tw = cw - iw - 26 * u;
    const pad = ch * 0.1;
    let ty = cy + pad;
    ctx.fillStyle = '#FFFFFF';
    const { px, lines } = fitWrap(ctx, label(t, s.privacy).toUpperCase(), tw, 2, ch * 0.17, 12 * u, (p) => font(400, p, ANTON));
    lines.forEach((l) => {
      ty += px;
      ctx.fillText(l, tx, ty);
      ty += px * 0.08;
    });
    const small = Math.max(11 * u, px * 0.62);
    ty += small * 1.25;
    ctx.fillStyle = P.accent;
    ctx.font = font(400, small, ANTON);
    ctx.fillText(t.kind === 'series' ? '(SERIES)' : '(FILM)', tx, ty);
    ty += small * 0.6;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(tx, ty, tw * 0.8, Math.max(1, 1.5 * u));
    ctx.globalAlpha = 1;
    ty += small * 1.4;
    ctx.fillStyle = P.gold;
    ctx.fillText(meta(t).toUpperCase(), tx, ty);
    ty += small * 1.3;
    if (ty < cy + ch - pad * 0.4) {
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.font = font(400, small * 0.92, INTER);
      ctx.fillText(`(${fmtDate(t.firstSeen)} → ${fmtDate(t.lastSeen)})`, tx, ty);
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = font(500, 18 * u, INTER);
  ctx.fillStyle = P.accent;
  ctx.font = font(400, 26 * u, ANTON);
  ctx.fillText('BINGE TAPE', m, H - m * 0.6);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = font(400, 16 * u, INTER);
  ctx.textAlign = 'right';
  ctx.fillText(`Get yours at ${host()} · Not affiliated with Netflix`, W - m, H - m * 0.6);
  ctx.textAlign = 'left';
}

/* ── 4. One-sheet (vintage theatrical poster) ─────────────── */
async function halftone(ctx: Ctx, t: TitleStat | undefined, s: DesignInput, x: number, y: number, w: number, h: number, ink: string, paper: string) {
  ctx.fillStyle = paper;
  ctx.fillRect(x, y, w, h);
  const hidden = !!t && (s.privacy.hidden.has(t.key) || s.privacy.guilty === t.key);
  const cell = Math.max(4, Math.round(w / 150));
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  const off = document.createElement('canvas');
  off.width = cols;
  off.height = rows;
  const o = off.getContext('2d', { willReadFrequently: true }) as Ctx;
  const im = hidden ? null : await art(t, t && s.enrich[t.key], s.privacy, true, 'w780');
  if (im) cover(o, im, 0, 0, cols, rows, 0.3);
  else {
    const pal = palette(t?.key ?? 'x');
    const g = o.createRadialGradient(cols * 0.55, rows * 0.4, 2, cols * 0.5, rows * 0.5, cols * 0.7);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.5, pal.a);
    g.addColorStop(1, '#000');
    o.fillStyle = g;
    o.fillRect(0, 0, cols, rows);
  }
  let data: Uint8ClampedArray | null = null;
  try {
    data = o.getImageData(0, 0, cols, rows).data;
  } catch {
    data = null; // tainted — fall back to a plain greyscale print
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (!data && im) {
    ctx.filter = 'grayscale(1) contrast(1.5)';
    cover(ctx, im, x, y, w, h, 0.3);
    ctx.filter = 'none';
  } else if (data) {
    ctx.fillStyle = ink;
    const lums = new Float32Array(cols * rows);
    for (let i = 0; i < lums.length; i++) lums[i] = (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) / 255;
    const sorted = Float32Array.from(lums).sort();
    const lo = sorted[Math.floor(sorted.length * 0.03)];
    const hi = Math.max(lo + 0.08, sorted[Math.floor(sorted.length * 0.97)]);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const norm = Math.min(1, Math.max(0, (lums[r * cols + c] - lo) / (hi - lo)));
        const v = Math.pow(norm, 0.75);
        const dark = 1 - v;
        if (dark < 0.04) continue;
        const rad = cell * 0.72 * Math.sqrt(dark);
        const jx = (Math.random() - 0.5) * cell * 0.15;
        ctx.beginPath();
        ctx.arc(x + c * cell + cell / 2 + jx, y + r * cell + cell / 2, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (hidden) {
    ctx.fillStyle = '#C8102E';
    ctx.font = font(400, w * 0.12, ANTON);
    ctx.textAlign = 'center';
    ctx.fillText('CLASSIFIED', x + w / 2, y + h / 2 + w * 0.04);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

async function onesheet(ctx: Ctx, s: DesignInput) {
  const P = [
    { frame: '#8E3B29', head: '#F2C230' },
    { frame: '#1E4B5F', head: '#F2C230' },
    { frame: '#2B2B2B', head: '#E8452C' },
  ][s.colorway % 3];
  const paper = '#EDE8DC';
  const ink = '#161412';
  const { W, H } = s;
  const wide = W > H * 1.3;
  const story = H / W > 1.6;
  const u = (wide ? H : W) / 1080;
  const top = s.s.top;
  const one = top[0];
  const who = s.privacy.hideName ? 'You' : s.who;

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  paperNoise(ctx, W, H, 0.07);

  const m = 62 * u;
  const fx = m;
  const fy = m * 0.9;
  const fw = W - m * 2;
  const fh = H - fy - 120 * u;
  ctx.fillStyle = P.frame;
  ctx.fillRect(fx, fy, fw, fh);
  const p = 40 * u;
  const iw = fw - p * 2;

  // headline quote
  const n = one ? one.plays : 0;
  const quote = one ? (one.kind === 'series' ? [`“${n} EPISODES.`, 'ZERO REGRETS!”'] : [`“I WATCHED IT ${n > 1 ? n + ' TIMES' : 'TWICE'}.`, 'ZERO REGRETS!”']) : ['“A WHOLE YEAR.', 'ZERO REGRETS!”'];
  ctx.fillStyle = P.head;
  let y = fy + p;
  const qMax = wide ? 80 * u : story ? 120 * u : 104 * u;
  const qp = Math.min(fit(ctx, quote[0], iw, qMax, (px) => font(400, px, ANTON)), fit(ctx, quote[1], iw, qMax, (px) => font(400, px, ANTON)));
  ctx.font = font(400, qp, ANTON);
  ctx.textAlign = 'center';
  quote.forEach((l) => {
    y += qp * 0.98;
    ctx.fillText(l, W / 2, y);
  });
  ctx.textAlign = 'left';
  y += 26 * u;

  // measure the copy first, so the still gets whatever room is left
  const imgW = wide ? iw * 0.5 : iw;
  const cx = wide ? fx + p + imgW + p : fx + p;
  const cw = wide ? iw - imgW - p : iw;
  const centre = cx + cw / 2;
  const tag = ['Witness the cliffhangers that kept them up', 'and the sofa that never let them go!'];
  const tp = Math.min(fit(ctx, tag[0], cw * 0.96, 40 * u, (px) => font(900, px, INTER)), fit(ctx, tag[1], cw * 0.96, 40 * u, (px) => font(900, px, INTER)));
  const np = fit(ctx, who.toUpperCase(), cw * 0.7, story ? 110 * u : wide ? 70 * u : 84 * u, (px) => font(800, px, NEWS));
  const title = `“BINGE TAPE ${s.s.year}”`;
  const tpx = fit(ctx, title, cw * 0.9, story ? 120 * u : wide ? 74 * u : 92 * u, (px) => font(800, px, NEWS));
  const copyH = tp * 2.3 + 30 * u + np * 0.85 + tpx * 1.02;
  const by = fy + fh - p; // credits baseline
  const creditsTop = by - (wide ? 64 * u : 0) - 52 * u - (wide ? 0 : 58 * u); // labels + rating box
  const gapI = 30 * u;
  const imgH = wide ? fh - (y - fy) - p : Math.max(fh * 0.24, Math.min(fh * 0.46, creditsTop - y - gapI * 2 - copyH));

  // halftone still of the #1 title
  await halftone(ctx, one, s, fx + p, y, imgW, imgH, ink, '#F4F1E8');

  // copy block, centred in the space between the still and the credits
  const spaceTop = wide ? y : y + imgH;
  const spaceBot = wide ? creditsTop : creditsTop;
  let cy = wide ? y + 4 * u : spaceTop + Math.max(gapI, (spaceBot - spaceTop - copyH) / 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = font(900, tp, INTER);
  tag.forEach((l) => {
    cy += tp * 1.15;
    ctx.fillText(l, centre, cy);
  });
  cy += 30 * u;

  // star billing
  ctx.fillStyle = P.head;
  ctx.font = font(800, np, NEWS);
  cy += np * 0.85;
  const nameW = ctx.measureText(who.toUpperCase()).width;
  ctx.fillText(who.toUpperCase(), centre - 18 * u, cy);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = font(500, 22 * u, INTER);
  ctx.textAlign = 'left';
  ctx.fillText('in', centre - 18 * u + nameW / 2 + 10 * u, cy);
  ctx.textAlign = 'center';
  ctx.fillStyle = P.head;
  cy += tpx * 1.02;
  ctx.font = font(800, tpx, NEWS);
  ctx.fillText(title, centre, cy);
  ctx.textAlign = 'left';

  // credits block, pinned to the bottom of the frame
  const cols = [
    { k: 'also starring', v: top.slice(1, 3).map((t) => label(t, s.privacy)).join(' and ') || '—' },
    { k: 'Directed by', v: who },
    { k: 'Produced by', v: 'The sofa' },
    { k: 'Running time', v: `${fmtInt(fmtHours(s.s.totals.seconds).h)} hours` },
  ];
  const colW = cw / (wide ? 2 : 4);
  const lab = 15 * u;
  cols.forEach((c, i) => {
    const col = wide ? i % 2 : i;
    const row = wide ? Math.floor(i / 2) : 0;
    const x = cx + col * colW;
    const yy = by - (wide ? (1 - row) * 64 * u : 0);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = font(500, lab, INTER);
    ctx.fillText(c.k, x, yy - 30 * u);
    ctx.fillStyle = '#FFFFFF';
    track(ctx, -0.5 * u);
    const vp = fit(ctx, c.v.toUpperCase(), colW - 12 * u, 26 * u, (px) => font(600, px, INTER));
    ctx.font = font(600, vp, INTER);
    ctx.fillText(c.v.toUpperCase(), x, yy);
    track(ctx, 0);
  });
  // rating box
  if (!wide && cy + 16 * u < by - 118 * u) {
    const rx = cx;
    const ry = by - 92 * u;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1, 1.5 * u);
    ctx.strokeRect(rx, ry - 26 * u, 150 * u, 30 * u);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = font(800, 20 * u, NEWS);
    ctx.fillText('B', rx + 8 * u, ry - 4 * u);
    ctx.font = font(600, 10 * u, INTER);
    ctx.fillText('BINGE ADVISED', rx + 34 * u, ry - 14 * u);
    ctx.font = font(400, 9 * u, INTER);
    ctx.fillText('Snacks strongly suggested', rx + 34 * u, ry - 3 * u);
  }

  // under the frame: rule + small print, like the bottom of a one-sheet
  ctx.fillStyle = P.frame;
  ctx.fillRect(fx, fy + fh + 44 * u, fw, 6 * u);
  ctx.fillStyle = '#5A5247';
  ctx.font = font(500, 14 * u, INTER);
  ctx.fillText(`COPYRIGHT © ${s.s.year} BINGE TAPE · GET YOURS AT ${host().toUpperCase()} · NOT AFFILIATED WITH NETFLIX`, fx, fy + fh + 80 * u);
  ctx.textAlign = 'right';
  ctx.font = font(500, 18 * u, INTER);
  ctx.fillText(`${String(s.s.year).slice(2)}/${s.s.totals.plays}`, fx + fw, fy + fh + 80 * u);
  ctx.textAlign = 'left';
  // fold creases
  const crease = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.07)';
    ctx.lineWidth = 1.2 * u;
    ctx.beginPath();
    ctx.moveTo(x1 + 2 * u, y1 + 2 * u);
    ctx.lineTo(x2 + 2 * u, y2 + 2 * u);
    ctx.stroke();
  };
  crease(W / 2, 0, W / 2, H);
  crease(0, H / 3, W, H / 3);
  crease(0, (H * 2) / 3, W, (H * 2) / 3);
  // corner trim marks
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5 * u;
  const tm = 18 * u;
  for (const [ax, ay, dx, dy] of [[tm, tm, 1, 1], [W - tm, tm, -1, 1], [tm, H - tm, 1, -1], [W - tm, H - tm, -1, -1]] as const) {
    ctx.beginPath();
    ctx.moveTo(ax, ay + dy * 16 * u);
    ctx.lineTo(ax, ay);
    ctx.lineTo(ax + dx * 16 * u, ay);
    ctx.stroke();
  }
}
