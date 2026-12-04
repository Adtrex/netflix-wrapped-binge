import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store';
import { sound } from '../audio/sound';

const N = 56;
const ribbons = Array.from({ length: N }, (_, i) => ({
  side: i - N / 2 + 0.5,
  w: 2 + Math.random() * 18,
  hue: [356, 350, 340, 330, 2][i % 5],
  light: 38 + Math.random() * 26,
  phase: Math.random() * Math.PI * 2,
  speed: 0.6 + Math.random() * 0.9,
}));

const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3));

/** Spec §17.5: line → fan of light ribbons → rush back → flash + "A NAME ORIGINAL" → fade. */
export function Intro() {
  const { who, go, settings } = useStore();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [t, setT] = useState(0);
  const [skip, setSkip] = useState(false);
  const rewinding = useRef(false);
  const done = useRef(false);

  useEffect(() => {
    sound.play('sting');
    if (settings.calm) {
      const tm = setTimeout(() => go('story'), 2200);
      return () => clearTimeout(tm);
    }
    const c = canvas.current!;
    const ctx = c.getContext('2d')!;
    let raf = 0;
    let time = 0;
    let last = performance.now();
    const resize = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      c.width = innerWidth * dpr;
      c.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    addEventListener('resize', resize);
    const frame = (now: number) => {
      const dt = now - last;
      last = now;
      time += rewinding.current ? -dt * 4 : dt;
      if (rewinding.current && time <= 0) {
        finish();
        return;
      }
      if (!rewinding.current && time > 2700) {
        finish();
        return;
      }
      setT(time);
      draw(ctx, time);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const s = setTimeout(() => setSkip(true), 1000);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(s);
      removeEventListener('resize', resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function finish() {
    if (done.current) return;
    done.current = true;
    go('story');
  }

  function draw(ctx: CanvasRenderingContext2D, ms: number) {
    const W = innerWidth;
    const H = innerHeight;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    if (ms < 200) return;
    const fan = ease((ms - 400) / 900) * (1 - ease((ms - 1300) / 120));
    const lineA = Math.min(1, (ms - 200) / 200);
    ctx.globalCompositeOperation = 'lighter';
    const cx = W / 2;
    const spread = Math.max(W, H) * 0.95;
    for (const r of ribbons) {
      const off = (r.side / (N / 2)) * spread * 0.5 * fan;
      const wave = Math.sin(ms * 0.004 * r.speed + r.phase) * 40 * fan;
      const tilt = (r.side / (N / 2)) * 0.35 * fan;
      const x = cx + off;
      const w = 1 + r.w * fan;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      const a = (0.25 + 0.55 * fan) * lineA;
      g.addColorStop(0, `hsla(${r.hue},90%,${r.light}%,0)`);
      g.addColorStop(0.5, `hsla(${r.hue},95%,${r.light + 10}%,${a})`);
      g.addColorStop(1, `hsla(${r.hue},90%,${r.light}%,0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - w / 2 + wave - tilt * H * 0.5, 0);
      ctx.bezierCurveTo(x - w + wave, H * 0.33, x + w * 0.5 - wave, H * 0.66, x - w / 2 - wave + tilt * H * 0.5, H);
      ctx.lineTo(x + w / 2 - wave + tilt * H * 0.5, H);
      ctx.bezierCurveTo(x + w - wave, H * 0.66, x + w * 0.5 + wave, H * 0.33, x + w / 2 + wave - tilt * H * 0.5, 0);
      ctx.closePath();
      ctx.fill();
    }
    // core line
    const core = ctx.createLinearGradient(0, 0, 0, H);
    core.addColorStop(0, 'rgba(255,60,60,0)');
    core.addColorStop(0.5, `rgba(255,90,80,${0.9 * lineA})`);
    core.addColorStop(1, 'rgba(255,60,60,0)');
    ctx.fillStyle = core;
    ctx.fillRect(cx - 1, 0, 2, H);
    // flash at 1400ms
    if (ms > 1350 && ms < 1900) {
      const f = 1 - (ms - 1350) / 550;
      const rg = ctx.createRadialGradient(cx, H / 2, 0, cx, H / 2, Math.max(W, H) * 0.7);
      rg.addColorStop(0, `rgba(255,240,230,${0.9 * f})`);
      rg.addColorStop(0.3, `rgba(255,40,40,${0.5 * f})`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    }
    // dust
    if (ms > 1400) {
      const k = Math.min(1, (ms - 1400) / 400) * (1 - Math.max(0, (ms - 2300) / 400));
      ctx.fillStyle = `rgba(255,200,190,${0.5 * k})`;
      for (let i = 0; i < 70; i++) {
        const px = (Math.sin(i * 91.7) * 0.5 + 0.5) * W;
        const py = ((Math.cos(i * 37.3) * 0.5 + 0.5) * H - (ms - 1400) * 0.02 * (1 + (i % 3))) % H;
        ctx.fillRect(px, py < 0 ? py + H : py, 1.5, 1.5);
      }
    }
  }

  const titleOn = t > 1400 && t < 2650;
  const fadeOut = t > 2350;
  return (
    <main className="intro" aria-label={`A ${who} original`}>
      <canvas ref={canvas} className="intro-canvas" aria-hidden="true" />
      {(titleOn || settings.calm) && (
        <div className={`intro-title ${fadeOut ? 'out' : ''} ${settings.calm ? 'calm' : ''}`}>
          <span className="micro">{/^[aeiou]/i.test(who) ? 'AN' : 'A'}</span>
          <span className="display intro-name">{who.toUpperCase()}</span>
          <span className="display intro-original">ORIGINAL</span>
        </div>
      )}
      {skip && !rewinding.current && (
        <button
          className="btn skip-intro"
          onClick={() => {
            rewinding.current = true;
            sound.play('tapestop');
            setSkip(false);
          }}
        >
          Skip intro
        </button>
      )}
    </main>
  );
}
