import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useStore } from '../lib/store';
import { sound } from '../audio/sound';
import { track } from '../lib/analytics';
import { useWakeLock } from '../lib/wakeLock';
import { Icon } from '../components/ui';
import { SampleTag } from '../components/chrome';
import { track as trackEv } from '../lib/analytics';
import { META, CHAPTER_OF } from './meta';
import { EPISODES, type SlideApi } from './episodes';
import type { EpisodeId } from '../engine/types';

export function Player() {
  const store = useStore();
  const { stats, go, storyAt, settings, setSettings, who, isSample } = store;
  const list = stats?.episodes ?? [];
  const [idx, setIdx] = useState(() => Math.max(0, storyAt ? list.indexOf(storyAt) : 0));
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [muted, setMuted] = useState(sound.muted);
  const [caption, setCaption] = useState<string | null>(null);
  const [ripple, setRipple] = useState<{ side: 'l' | 'r'; k: number } | null>(null);
  const [drag, setDrag] = useState(0);
  const fill = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const extra = useRef(0);
  const pressT = useRef(0);
  const holdTimer = useRef<number | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const id = list[idx] as EpisodeId | undefined;
  const meta = id ? META[id] : null;
  const segs = useMemo(() => list.map((e, i) => ({ e, i })).filter(({ e }) => !META[e].structural), [list]);
  const epNum = id ? segs.findIndex((s) => s.e === id) + 1 : 0;

  const next = useCallback(() => {
    if (idx >= list.length - 1) return;
    sound.play('whoosh', { vol: 0.6 });
    setIdx((i) => Math.min(list.length - 1, i + 1));
  }, [idx, list.length]);
  // Back skips chapter / next-episode cards: they auto-play forward after a few seconds,
  // which would land you right back on the slide you just left
  const prev = useCallback(() => {
    sound.play('whoosh', { vol: 0.4 });
    setIdx((i) => {
      let j = i - 1;
      while (j > 0 && META[list[j] as EpisodeId]?.structural) j--;
      return Math.max(0, j);
    });
  }, [list]);
  const exit = useCallback(() => {
    sound.music(null);
    go('browse');
  }, [go]);

  const metaRef = useRef(meta);
  metaRef.current = meta;

  // Reset timing on slide change; set music act
  useEffect(() => {
    elapsed.current = 0;
    extra.current = 0;
    setWaiting(Boolean(meta?.interactive));
    if (meta) sound.music(meta.act);
  }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => sound.music(null), []);

  // anonymous usage counts: started, and reached the finale
  const finished = useRef(false);
  useEffect(() => track('story_started', { sample: isSample }), []); // eslint-disable-line react-hooks/exhaustive-deps
  // keep the screen on while the story plays; pausing lets the phone sleep again
  useWakeLock(!paused);
  useEffect(() => {
    if (id === 'finale' && !finished.current) {
      finished.current = true;
      track('story_finished', { sample: isSample });
    }
  }, [id]);

  // Auto-advance clock (rAF, written straight to the DOM so React doesn't re-render per frame)
  useEffect(() => {
    if (!meta) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      const stopped = paused || held || waiting || settings.manual || document.hidden;
      if (!stopped) elapsed.current += dt;
      const total = meta.ms + extra.current;
      if (fill.current) fill.current.style.transform = `scaleX(${Math.min(1, elapsed.current / total)})`;
      if (!stopped && elapsed.current >= total && id !== 'finale') {
        next();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [meta, paused, held, waiting, settings.manual, next, id]);

  // Keyboard: ← → Space M F C Esc (spec §8)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === ' ' || e.key === 'Enter' && (e.target as HTMLElement) === document.body) {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'Escape') exit();
      else if (e.key.toLowerCase() === 'm') toggleMute();
      else if (e.key.toLowerCase() === 'f') toggleFull();
      else if (e.key.toLowerCase() === 'c') setSettings({ cc: !settings.cc });
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });

  useEffect(() => sound.onMute(setMuted), []);
  useEffect(() => {
    if (!settings.cc) return;
    let t: number;
    const off = sound.onCaption((c) => {
      setCaption(c);
      clearTimeout(t);
      t = window.setTimeout(() => setCaption(null), 2200);
    });
    return () => {
      off();
      clearTimeout(t);
    };
  }, [settings.cc]);

  const toggleMute = () => {
    sound.unlock();
    sound.setMuted(!sound.muted);
  };
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  // Tap zones + hold to pause + swipe down to exit
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, a, input, .no-tap')) return;
    pressT.current = performance.now();
    touchStart.current = { x: e.clientX, y: e.clientY };
    holdTimer.current = window.setTimeout(() => setHeld(true), 260);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!touchStart.current || e.pointerType === 'mouse') return;
    const dy = e.clientY - touchStart.current.y;
    if (dy > 10) {
      if (holdTimer.current) clearTimeout(holdTimer.current);
      setDrag(dy);
    }
  };
  const onUp = (e: React.PointerEvent) => {
    if (!touchStart.current) return;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    const wasHeld = held;
    setHeld(false);
    const dy = e.clientY - touchStart.current.y;
    touchStart.current = null;
    if (drag > 0) {
      if (dy > 140) exit();
      setDrag(0);
      return;
    }
    if (wasHeld || performance.now() - pressT.current > 260) return;
    const left = e.clientX < innerWidth * 0.3;
    setRipple({ side: left ? 'l' : 'r', k: Date.now() });
    if (left) prev();
    else if (!waiting) next();
  };

  const api: SlideApi = useMemo(
    () => ({
      /** An interactive slide was answered: advance after exactly `ms` more (not the whole slide again). */
      release: (ms = 0) => {
        const base = metaRef.current?.ms ?? 0;
        extra.current = ms;
        elapsed.current = base;
        setWaiting(false);
      },
      next,
      go: (to: EpisodeId) => {
        const i = list.indexOf(to);
        if (i >= 0) setIdx(i);
      },
      restart: () => setIdx(0),
    }),
    [next, list],
  );

  if (!stats || !id || !meta) return null;
  const Slide = EPISODES[id];
  const nextId = list.slice(idx + 1).find((e) => !META[e].structural);
  const chapter = CHAPTER_OF(id, list);

  return (
    <main
      className={`player ${paused || held ? 'is-paused' : ''} ${drag ? 'dragging' : ''} ${store.isSample ? 'sample' : ''}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={() => setHeld(false)}
      onContextMenu={(e) => e.preventDefault()}
      style={{ '--drag': `${drag}px` } as CSSProperties}
    >
      <div className="stage" style={{ background: meta.world }}>
        <div key={id} className="slide-wrap">
          <Slide s={stats} store={store} api={api} who={who} nextTeaser={nextId ? META[nextId].teaser?.(stats) : undefined} nextTitle={nextId ? META[nextId].title : undefined} nextNum={epNum + 1} />
        </div>
      </div>

      {store.isSample && (
        <div className="sample-bar no-tap">
          <span className="micro">You're watching a sample</span>
          <button
            className="btn light"
            onClick={() => { trackEv('sample_cta', { where: 'story' }); store.go('upload'); }}
          >
            Skip &amp; try yours
          </button>
        </div>
      )}

      <div className="chrome-top">
        <div className="progress" aria-hidden="true">
          {segs.map(({ e, i }) => (
            <div key={e} className="seg">
              {i < idx && <div className="seg-fill full" />}
              {i === idx && <div className="seg-fill" ref={fill} />}
            </div>
          ))}
        </div>
        <div className="chrome-row">
          <p className="micro ep-label">
            {chapter}
            {epNum > 0 && !meta.structural ? ` · E${epNum} “${meta.title}”` : ''}
          </p>
          <SampleTag className="in-player" />
          <span className="spacer" />
          <button className="micro ctl" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
            <span className="hide-phone">{paused ? 'PLAY' : 'PAUSE'}</span>
            <span className="show-phone">{paused ? <Icon.play size={16} /> : <Icon.pause size={16} />}</span>
          </button>
          <button className="micro ctl" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? 'Unmute' : 'Mute'}>
            {muted ? <Icon.mute size={16} /> : <Icon.sound size={16} />}
          </button>
          <button className={`micro ctl cc ${settings.cc ? 'on' : ''}`} onClick={() => setSettings({ cc: !settings.cc })} aria-pressed={settings.cc} aria-label="Sound captions">
            CC
          </button>
          <button className="micro ctl hide-phone" onClick={toggleFull}>FULL</button>
          <button className="micro ctl" onClick={exit} aria-label="Close story">
            <span className="hide-phone">CLOSE</span>
            <span className="show-phone"><Icon.close size={16} /></span>
          </button>
        </div>
      </div>

      {muted && idx < 3 && (
        <button className="sound-chip micro" onClick={toggleMute}>
          <Icon.mute size={14} /> Tap for sound
        </button>
      )}

      <button className="arrow left hide-phone" onClick={prev} aria-label="Previous" disabled={idx === 0}>
        <Icon.left size={28} />
      </button>
      <button className="arrow right hide-phone" onClick={() => !waiting && next()} aria-label="Next" disabled={idx >= list.length - 1}>
        <Icon.right size={28} />
      </button>

      {ripple && <div key={ripple.k} className={`ripple ${ripple.side}`} aria-hidden="true">{ripple.side === 'l' ? '‹' : '›'}</div>}
      {(paused || held) && (
        <div className="paused-badge micro" aria-hidden="true">
          <Icon.pause size={28} />
          <span>{`S${stats.year} : E${epNum || ''}`}</span>
        </div>
      )}
      {settings.cc && caption && <p className="cc-line" role="status">{caption}</p>}
      {settings.manual && id !== 'finale' && <p className="manual-hint micro">Tap or press → to continue</p>}
      <p className="sr-only" aria-live="polite">{meta.summary(stats, who)}</p>
    </main>
  );
}
