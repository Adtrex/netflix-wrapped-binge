/**
 * Binge Tape sound engine (spec §16).
 * Real recorded audio is loaded from /public/sounds (listed in /sounds/manifest.json, credits in
 * SOUND_CREDITS.md). Any sound without a file falls back to a Web Audio synth version, so the
 * app never goes silent if a file is missing. Nothing plays until unlock() is called from a tap.
 */

export type Sfx =
  | 'click' | 'drop' | 'confirm' | 'sting' | 'logo' | 'tapestop' | 'whoosh' | 'tick' | 'ding' | 'tom' | 'impact'
  | 'pop' | 'rimshot' | 'stamp' | 'blip' | 'arp' | 'buzz' | 'riser' | 'shutter' | 'mystery' | 'sparkle' | 'crickets';
export type Act = 'setup' | 'binge' | 'reveal' | 'credits' | null;

const CAPTIONS: Partial<Record<Sfx, string>> = {
  sting: '[projector clatters on, orchestra swells]',
  tapestop: '[tape rewinds in shame]',
  impact: '[orchestra hits something, hard]',
  rimshot: '[ba dum tss]',
  stamp: '[ka-chunk]',
  riser: '[ominous drumroll]',
  mystery: '[mysterious sting]',
  pop: '[gentle notification pop]',
  crickets: '[a single cricket chirps]',
  logo: '[a tape clicks in, then a low hum]',
  sparkle: '[sparkles, for no reason]',
  shutter: '[camera shutter]',
};

/** /sounds/manifest.json: { sfx: { click: "click.ogg" | ["a.ogg","b.ogg"] }, music: { setup: "x.mp3" }, gain?: { name: 0.8 } } */
type Manifest = { sfx?: Record<string, string | string[]>; music?: Record<string, string>; genre?: Record<string, string>; genreSting?: Record<string, string>; gain?: Record<string, number> };

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31]; // major pentatonic, always pleasant
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class SoundEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxBus!: GainNode;
  musicBus!: GainNode;
  reverb!: ConvolverNode;
  noise!: AudioBuffer;
  muted = localStorage.getItem('binged:muted') === '1';
  calm = false;
  musicVol = Number(localStorage.getItem('binged:music') ?? 0.55);
  sfxVol = Number(localStorage.getItem('binged:sfx') ?? 0.8);
  private act: Act = null;
  private actGain: GainNode | null = null;
  private timer: number | null = null;
  private captionCbs = new Set<(t: string) => void>();
  private muteCbs = new Set<(m: boolean) => void>();
  private samples = new Map<string, AudioBuffer[]>();
  private tracks = new Map<string, AudioBuffer>();
  /** Genre score per chapter act (binge = Chapter Two, reveal = Three; Chapter One keeps its own track). */
  private genreFiles: Record<string, string> = {};
  private genreByAct: Partial<Record<Exclude<Act, null>, string>> = {};
  private genreLoading = new Set<string>();
  private manifestReady = false;
  private gains: Record<string, number> = {};
  private trackSrc: AudioBufferSourceNode | null = null;
  ready: Promise<void> = Promise.resolve();

  get unlocked() {
    return !!this.ctx;
  }

  unlock() {
    if (this.ctx) {
      this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.sfxVol;
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = this.musicVol * 0.65;
    this.sfxBus.connect(this.master);
    this.musicBus.connect(this.master);
    // generated impulse response for a soft hall
    const len = ctx.sampleRate * 2.6;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    this.reverb.connect(wet).connect(this.master);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.ready = this.loadSamples();
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend();
      else this.ctx.resume();
    });
  }

  setMuted(m: boolean) {
    this.muted = m;
    localStorage.setItem('binged:muted', m ? '1' : '0');
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05);
    this.muteCbs.forEach((cb) => cb(m));
  }
  onMute(cb: (m: boolean) => void) {
    this.muteCbs.add(cb);
    return () => void this.muteCbs.delete(cb);
  }
  setVolumes(music: number, sfx: number) {
    this.musicVol = music;
    this.sfxVol = sfx;
    localStorage.setItem('binged:music', String(music));
    localStorage.setItem('binged:sfx', String(sfx));
    if (this.ctx) {
      this.musicBus.gain.setTargetAtTime(music * 0.65, this.ctx.currentTime, 0.1);
      this.sfxBus.gain.setTargetAtTime(sfx, this.ctx.currentTime, 0.1);
    }
  }
  onCaption(cb: (t: string) => void) {
    this.captionCbs.add(cb);
    return () => void this.captionCbs.delete(cb);
  }
  caption(text: string) {
    this.captionCbs.forEach((cb) => cb(text));
  }

  private async loadSamples() {
    const ctx = this.ctx!;
    let m: Manifest;
    try {
      const res = await fetch('/sounds/manifest.json', { cache: 'no-cache' });
      if (!res.ok) return;
      m = await res.json();
    } catch {
      return;
    }
    this.gains = m.gain ?? {};
    this.genreFiles = m.genre ?? {};
    this.manifestReady = true;
    this.loadGenres();
    const load = async (file: string) => {
      try {
        const r = await fetch('/sounds/' + file, { cache: 'no-cache' });
        return r.ok ? await ctx.decodeAudioData(await r.arrayBuffer()) : null;
      } catch {
        return null;
      }
    };
    // Sting + short SFX first (they're needed immediately), music after.
    const sfx = Object.entries(m.sfx ?? {}).sort(([a]) => (a === 'sting' ? -1 : 0));
    await Promise.all(sfx.map(async ([name, f]) => {
      const bufs = (await Promise.all((Array.isArray(f) ? f : [f]).map(load))).filter(Boolean) as AudioBuffer[];
      if (bufs.length) this.samples.set(name, bufs);
    }));
    for (const [act, f] of Object.entries(m.music ?? {})) {
      const b = await load(f);
      if (!b) continue;
      this.tracks.set(act, b);
      // If this act is already playing on the synth fallback, swap to the real track.
      if (this.act === act) {
        this.act = null;
        this.music(act as Act);
      }
    }
  }

  /** Chapter One always plays its own track ("Drill Strings"); Chapters Two and Three are scored with the viewer's top two genre families. */
  setGenres(families: string[]) {
    const acts = ['binge', 'reveal'] as const;
    const next: Partial<Record<Exclude<Act, null>, string>> = {};
    acts.forEach((a, i) => { if (families[i]) next[a] = families[i]; });
    if (JSON.stringify(next) === JSON.stringify(this.genreByAct)) return;
    this.genreByAct = next;
    this.loadGenres();
  }

  private loadGenres() {
    if (!this.ctx || !this.manifestReady) return;
    for (const [act, fam] of Object.entries(this.genreByAct)) {
      const file = this.genreFiles[fam!];
      const key = 'genre:' + fam;
      if (!file || this.tracks.has(key) || this.genreLoading.has(key)) continue;
      this.genreLoading.add(key);
      fetch('/sounds/' + file, { cache: 'no-cache' })
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
        .then((b) => this.ctx!.decodeAudioData(b))
        .then((buf) => {
          this.tracks.set(key, buf);
          // swap in if this chapter is already playing its default bed
          for (const [a, f] of Object.entries(this.genreByAct)) {
            if (f === fam && this.act === a) {
              this.act = null;
              this.music(a as Act);
            }
          }
        })
        .catch(() => undefined)
        .finally(() => this.genreLoading.delete(key));
      void act;
    }
  }

  /** Play a recorded sample. Pitch is in semitones (used for data-as-sound steps). */
  private playSample(name: string, t: number, v: number, semis = 0) {
    const bufs = this.samples.get(name)!;
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = bufs[Math.floor(Math.random() * bufs.length)];
    src.playbackRate.value = Math.pow(2, semis / 12);
    const g = ctx.createGain();
    g.gain.value = v * (this.gains[name] ?? 1);
    src.connect(g).connect(this.sfxBus);
    src.start(t);
  }

  // ── primitives ─────────────────────────────────────────
  private env(g: GainNode, t: number, a: number, peak: number, d: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  private osc(type: OscillatorType, freq: number, t: number, a: number, peak: number, d: number, dest: AudioNode, rev = 0) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    this.env(g, t, a, peak, d);
    o.connect(g).connect(dest);
    if (rev) {
      const s = ctx.createGain();
      s.gain.value = rev;
      g.connect(s).connect(this.reverb);
    }
    o.start(t);
    o.stop(t + a + d + 0.05);
    return o;
  }
  private noiseBurst(t: number, dur: number, peak: number, filter: BiquadFilterType, f0: number, f1: number, q = 1, dest: AudioNode = this.sfxBus, attack = 0.005) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const bq = ctx.createBiquadFilter();
    bq.type = filter;
    bq.Q.value = q;
    bq.frequency.setValueAtTime(f0, t);
    bq.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    this.env(g, t, attack, peak, dur);
    src.connect(bq).connect(g).connect(dest);
    const s = ctx.createGain();
    s.gain.value = 0.3;
    g.connect(s).connect(this.reverb);
    src.start(t);
    src.stop(t + attack + dur + 0.05);
  }

  /** Play a sound effect. `step`/`pitch` drive data-as-sound bits (streak arpeggio, month blips). */
  play(name: Sfx, opts: { step?: number; pitch?: number; vol?: number } = {}) {
    const ctx = this.ctx;
    if (!ctx || this.muted) {
      if (CAPTIONS[name]) this.caption(CAPTIONS[name]!);
      return;
    }
    if (this.calm && (name === 'impact' || name === 'riser' || name === 'sting' || name === 'stamp')) {
      if (name === 'sting') this.osc('sine', 392, ctx.currentTime, 0.4, 0.15, 2, this.sfxBus, 0.5);
      return;
    }
    if (CAPTIONS[name]) this.caption(CAPTIONS[name]!);
    const t = ctx.currentTime + 0.01;
    const v = opts.vol ?? 1;
    const out = this.sfxBus;
    if (this.samples.has(name)) {
      // Keep pitch shifts of real recordings small (<= a fifth) so they still sound natural.
      const semis = name === 'arp' ? [0, 2, 4, 5, 7][(opts.step ?? 0) % 5]
        : name === 'blip' ? [-5, -3, 0, 2, 4][Math.max(0, Math.min(4, Math.round((opts.pitch ?? 0) / 3)))]
        : name === 'tom' ? Math.max(-5, Math.min(5, opts.pitch ?? 0))
        : 0;
      this.playSample(name, t, v, semis);
      if (name === 'impact') this.duck(1.6);
      if (name === 'riser') this.duck(2.4, 0);
      if (name === 'sting') this.duck(4, 0);
      return;
    }
    switch (name) {
      case 'click':
        this.osc('triangle', 1800, t, 0.002, 0.05 * v, 0.04, out);
        break;
      case 'tick':
        this.noiseBurst(t, 0.025, 0.08 * v, 'highpass', 4000, 6000, 1);
        break;
      case 'drop':
        this.osc('sine', 180, t, 0.005, 0.3 * v, 0.18, out).frequency.exponentialRampToValueAtTime(70, t + 0.18);
        break;
      case 'confirm':
        this.osc('sine', 880, t, 0.005, 0.12 * v, 0.25, out, 0.3);
        this.osc('sine', 1318.5, t + 0.08, 0.005, 0.1 * v, 0.35, out, 0.3);
        break;
      case 'ding':
        this.osc('sine', 1568, t, 0.003, 0.14 * v, 0.6, out, 0.5);
        this.osc('sine', 3136, t, 0.003, 0.04 * v, 0.3, out);
        break;
      case 'pop':
        this.osc('sine', 600, t, 0.003, 0.2 * v, 0.12, out).frequency.exponentialRampToValueAtTime(1200, t + 0.08);
        break;
      case 'whoosh':
        this.noiseBurst(t, 0.4, 0.12 * v, 'bandpass', 400, 3500, 2, out, 0.12);
        break;
      case 'logo': {
        // the intro: a cassette clicking shut, then one warm low bloom. Deliberately a single hit,
        // nothing like Netflix's two-note "ta-dum" (a registered sound mark)
        this.noiseBurst(t, 0.03, 0.2 * v, 'bandpass', 2600, 1800, 4, out);
        this.osc('square', 900, t + 0.035, 0.001, 0.03 * v, 0.03, out);
        this.noiseBurst(t + 0.06, 0.04, 0.14 * v, 'bandpass', 1400, 900, 3, out);
        const o = this.osc('sine', 98, t + 0.16, 0.01, 0.55 * v, 1.6, out, 0.35);
        o.frequency.exponentialRampToValueAtTime(49, t + 0.5);
        [49, 73.4, 98, 146.8].forEach((f, i) => this.osc('sine', f, t + 0.2, 0.5, (0.1 - i * 0.02) * v, 2.8, out, 0.6));
        this.duck(3, 0);
        break;
      }
      case 'tom': {
        const p = opts.pitch ?? 0;
        const o = this.osc('sine', 110 * Math.pow(2, p / 12), t, 0.003, 0.5 * v, 0.35, out, 0.3);
        o.frequency.exponentialRampToValueAtTime(55 * Math.pow(2, p / 12), t + 0.3);
        this.noiseBurst(t, 0.05, 0.1 * v, 'lowpass', 2000, 600, 1);
        break;
      }
      case 'impact': {
        const o = this.osc('sine', 90, t, 0.005, 0.9 * v, 1.4, out, 0.6);
        o.frequency.exponentialRampToValueAtTime(32, t + 1.2);
        this.noiseBurst(t, 0.6, 0.35 * v, 'lowpass', 5000, 200, 0.7);
        [0, 7, 12].forEach((s) => this.osc('sawtooth', mtof(50 + s), t, 0.01, 0.05 * v, 1.5, out, 0.8));
        this.duck(1.6);
        break;
      }
      case 'sparkle':
        for (let i = 0; i < 8; i++) this.osc('sine', mtof(84 + SCALE[(i * 3) % 8]), t + i * 0.045, 0.002, 0.05 * v, 0.4, out, 0.7);
        break;
      case 'rimshot':
        this.osc('triangle', 220, t, 0.002, 0.25 * v, 0.1, out);
        this.noiseBurst(t, 0.08, 0.15 * v, 'bandpass', 1800, 1800, 3);
        this.noiseBurst(t + 0.32, 0.5, 0.22 * v, 'highpass', 7000, 9000, 0.7);
        this.osc('sine', 90, t + 0.32, 0.003, 0.4 * v, 0.2, out);
        break;
      case 'stamp':
        this.osc('sine', 120, t, 0.002, 0.7 * v, 0.2, out).frequency.exponentialRampToValueAtTime(45, t + 0.2);
        this.noiseBurst(t, 0.12, 0.3 * v, 'lowpass', 1800, 300, 1);
        break;
      case 'blip':
        this.osc('triangle', mtof(64 + SCALE[Math.max(0, Math.min(SCALE.length - 1, opts.pitch ?? 0))]), t, 0.004, 0.09 * v, 0.14, out, 0.2);
        break;
      case 'arp':
        this.osc('sine', mtof(60 + SCALE[(opts.step ?? 0) % SCALE.length] + 12 * Math.floor((opts.step ?? 0) / SCALE.length)), t, 0.004, 0.1 * v, 0.25, out, 0.4);
        break;
      case 'buzz':
        this.osc('sawtooth', 70, t, 0.01, 0.06 * v, 0.35, out);
        break;
      case 'shutter':
        this.noiseBurst(t, 0.04, 0.3 * v, 'highpass', 2500, 2500, 1);
        this.noiseBurst(t + 0.09, 0.05, 0.25 * v, 'highpass', 2000, 2000, 1);
        break;
      case 'riser':
        this.noiseBurst(t, 2.2, 0.18 * v, 'bandpass', 200, 6000, 4, out, 2);
        this.osc('sawtooth', 110, t, 2, 0.04 * v, 0.2, out).frequency.exponentialRampToValueAtTime(440, t + 2.1);
        this.duck(2.4, 0);
        break;
      case 'mystery':
        [0, 3, 6].forEach((s, i) => this.osc('sine', mtof(57 + s), t + i * 0.12, 0.05, 0.12 * v, 2, out, 1));
        break;
      case 'crickets':
        for (let i = 0; i < 6; i++) this.osc('sine', 4200, t + i * 0.09 + (i > 2 ? 0.6 : 0), 0.004, 0.025 * v, 0.04, out);
        break;
      case 'tapestop': {
        const o = this.osc('sawtooth', 440, t, 0.01, 0.12 * v, 0.6, out);
        o.frequency.exponentialRampToValueAtTime(40, t + 0.55);
        this.noiseBurst(t, 0.5, 0.1 * v, 'bandpass', 3000, 200, 2);
        break;
      }
      case 'sting':
        this.sting(t, v);
        break;
    }
  }

  /** The signature intro (spec §17.5 timeline): reverse swell → silence → sub boom + our own chord. */
  private sting(t: number, v: number) {
    // 0–1.3s: reverse-cymbal style noise swell + rising tone
    this.noiseBurst(t, 1.25, 0.28 * v, 'highpass', 800, 9000, 0.8, this.sfxBus, 1.2);
    const rise = this.osc('sawtooth', 55, t, 1.25, 0.05 * v, 0.05, this.sfxBus);
    rise.frequency.exponentialRampToValueAtTime(220, t + 1.3);
    // 1.4s: boom
    const b = t + 1.4;
    const sub = this.osc('sine', 72, b, 0.005, 1.0 * v, 2.2, this.sfxBus, 0.5);
    sub.frequency.exponentialRampToValueAtTime(36, b + 1.8);
    this.noiseBurst(b, 0.5, 0.3 * v, 'lowpass', 3000, 150, 0.7);
    // shimmer: a bright open chord (E major add9, spread wide), not a two-note hit
    [64, 71, 76, 78, 83, 88].forEach((m, i) => this.osc(i < 2 ? 'sawtooth' : 'sine', mtof(m), b + 0.02 + i * 0.03, 0.08, (i < 2 ? 0.03 : 0.06) * v, 2.4, this.sfxBus, 0.9));
  }

  duck(seconds: number, to = 0.35) {
    if (!this.ctx) return;
    const g = this.musicBus.gain;
    const t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(this.musicVol * 0.65 * to, t, 0.05);
    g.setTargetAtTime(this.musicVol * 0.65, t + seconds, 0.4);
  }

  /** Bring the music straight back (ends any duck or hush early). */
  unduck(fade = 0.12) {
    if (!this.ctx) return;
    const g = this.musicBus.gain;
    const t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(this.musicVol * 0.65, t, fade);
  }

  /** Silence before a big reveal. */
  hush(seconds = 1.2) {
    this.duck(seconds, 0);
  }

  // ── music beds: one per act, synthesized, crossfaded ──
  music(act: Act) {
    if (act === this.act || !this.ctx) return;
    this.act = act;
    const ctx = this.ctx;
    const prev = this.actGain;
    if (prev) {
      prev.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
      setTimeout(() => prev.disconnect(), 3000);
    }
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    if (this.trackSrc) {
      const old = this.trackSrc;
      setTimeout(() => { try { old.stop(); } catch { /* already stopped */ } }, 3000);
      this.trackSrc = null;
    }
    if (!act) {
      this.actGain = null;
      return;
    }
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(1, ctx.currentTime, 0.5);
    g.connect(this.musicBus);
    this.actGain = g;

    const fam = this.genreByAct[act];
    const gkey = fam ? 'genre:' + fam : '';
    const useGenre = !!gkey && this.tracks.has(gkey);
    const track = useGenre ? this.tracks.get(gkey) : this.tracks.get(act);
    if (track) {
      const src = ctx.createBufferSource();
      src.buffer = track;
      src.loop = true;
      const tg = ctx.createGain();
      tg.gain.value = useGenre ? (this.gains['genre-' + fam] ?? 0.8) : (this.gains['music-' + act] ?? 1);
      src.connect(tg).connect(g);
      src.start();
      this.trackSrc = src;
      return;
    }

    const P: Record<Exclude<Act, null>, { bpm: number; chords: number[][]; style: 'pulse' | 'groove' | 'epic' | 'piano' }> = {
      setup: { bpm: 92, chords: [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]], style: 'pulse' },
      binge: { bpm: 104, chords: [[50, 57, 60, 65], [55, 59, 62, 65], [48, 55, 60, 64], [57, 60, 64, 67]], style: 'groove' },
      reveal: { bpm: 76, chords: [[50, 57, 62, 65], [46, 53, 58, 62], [53, 57, 60, 65], [48, 55, 60, 64]], style: 'epic' },
      credits: { bpm: 70, chords: [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59]], style: 'piano' },
    };
    const cfg = P[act];
    const beat = 60 / cfg.bpm;
    let next = ctx.currentTime + 0.1;
    let step = 0;
    const schedule = () => {
      while (next < ctx.currentTime + 0.4) {
        const bar = Math.floor(step / 8);
        const chord = cfg.chords[bar % cfg.chords.length];
        const s8 = step % 8;
        const t = next;
        if (cfg.style === 'pulse') {
          if (s8 === 0) chord.forEach((m) => this.pad(m, t, beat * 4, 0.035, g));
          this.osc('triangle', mtof(chord[0] - 12), t, 0.01, 0.07, beat * 0.4, g);
          if (s8 % 2 === 0) this.noiseBurst(t, 0.03, 0.015, 'highpass', 8000, 8000, 1, g);
        } else if (cfg.style === 'groove') {
          if (s8 === 0) chord.forEach((m) => this.pad(m, t, beat * 4, 0.02, g));
          if ([0, 3, 5].includes(s8)) this.osc('sawtooth', mtof(chord[0] - 12 + (s8 === 5 ? 7 : 0)), t, 0.005, 0.05, beat * 0.35, g);
          if (s8 % 2 === 1) this.noiseBurst(t, 0.04, 0.03, 'highpass', 7000, 7000, 1, g);
          if (s8 === 0 || s8 === 4) this.osc('sine', 60, t, 0.003, 0.25, 0.18, g).frequency.exponentialRampToValueAtTime(40, t + 0.15);
          if (s8 === 2 || s8 === 6) this.noiseBurst(t, 0.09, 0.05, 'bandpass', 1800, 1500, 1.5, g);
          if (s8 === 6 || s8 === 7) this.osc('triangle', mtof(chord[3] + 12), t, 0.005, 0.03, beat * 0.25, g);
        } else if (cfg.style === 'epic') {
          if (s8 === 0) {
            chord.forEach((m) => this.pad(m, t, beat * 4.2, 0.04, g));
            this.pad(chord[0] - 12, t, beat * 4.2, 0.05, g);
            this.osc('sine', 55, t, 0.005, 0.25, 0.8, g).frequency.exponentialRampToValueAtTime(35, t + 0.6);
          }
          if (s8 % 2 === 0) this.osc('sine', mtof(chord[(s8 / 2) % chord.length] + 12), t, 0.01, 0.025, beat, g, 0.6);
        } else {
          const m = chord[[0, 1, 2, 3, 2, 1, 2, 3][s8]] + 12;
          this.osc('sine', mtof(m), t, 0.005, 0.06, beat * 1.6, g, 0.7);
          this.osc('triangle', mtof(m), t, 0.005, 0.015, beat * 0.6, g);
          if (s8 === 0) this.osc('sine', mtof(chord[0] - 12), t, 0.02, 0.07, beat * 4, g, 0.5);
        }
        next += beat / 2;
        step++;
      }
    };
    schedule();
    this.timer = window.setInterval(schedule, 120);
  }

  private pad(m: number, t: number, dur: number, peak: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + dur * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    f.connect(g).connect(dest);
    const s = ctx.createGain();
    s.gain.value = 0.5;
    g.connect(s).connect(this.reverb);
    for (const det of [-7, 7]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = mtof(m);
      o.detune.value = det;
      o.connect(f);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  vibrate(pattern: number | number[]) {
    if (!this.muted && 'vibrate' in navigator) navigator.vibrate(pattern);
  }
}

export const sound = new SoundEngine();
