import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Enrichment, EpisodeId, ParseResult, Stats } from '../engine/types';
import { computeStats } from '../engine/stats';
import { enrich as runEnrich } from './enrich';
import { idbClear, idbGet, idbSet } from './idb';

export type Screen = 'landing' | 'guide' | 'upload' | 'who' | 'seasons' | 'intro' | 'billboard' | 'story' | 'browse' | 'share';
export type Theme = 'red' | 'white';

export interface Settings {
  manual: boolean;
  calm: boolean;
  cc: boolean;
}

interface Saved {
  data: ParseResult;
  name: string;
  color: string;
  profile: string | null;
  year: number;
}

interface Store {
  screen: Screen;
  go: (s: Screen, opts?: { storyAt?: EpisodeId }) => void;
  storyAt: EpisodeId | null;
  data: ParseResult | null;
  setData: (d: ParseResult | null) => void;
  profile: string | null;
  setProfile: (p: string | null) => void;
  name: string;
  setName: (n: string) => void;
  color: string;
  setColor: (c: string) => void;
  year: number;
  setYear: (y: number) => void;
  stats: Stats | null;
  enrich: Record<string, Enrichment>;
  enrichOn: boolean;
  setEnrichOn: (b: boolean) => void;
  enriching: boolean;
  remember: boolean;
  setRemember: (b: boolean) => void;
  forget: () => Promise<void>;
  theme: Theme;
  setTheme: (t: Theme) => void;
  settings: Settings;
  setSettings: (s: Partial<Settings>) => void;
  menuOpen: boolean;
  setMenuOpen: (b: boolean) => void;
  isSample: boolean;
  setIsSample: (b: boolean) => void;
  /** Display name for the current recap (profile name, typed name, or household). */
  who: string;
}

const Ctx = createContext<Store | null>(null);

export const AVATAR_COLORS = ['#D10A11', '#E08A12', '#0F7A52', '#2456D6', '#6A1BFF', '#FF3D7F', '#C9A227', '#F5F2EB'];

const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<Screen>('landing');
  const [storyAt, setStoryAt] = useState<EpisodeId | null>(null);
  const [data, setData] = useState<ParseResult | null>(null);
  const [profile, setProfile] = useState<string | null>(null);
  // The name is never pre-filled from earlier sessions: it comes from the file's profile names,
  // what the viewer types, or a recap they chose to remember.
  const [name, setName] = useState('');
  useEffect(() => localStorage.removeItem('binged:name'), []);
  const [color, setColor] = useState(() => localStorage.getItem('binged:color') ?? AVATAR_COLORS[0]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [enrichMap, setEnrich] = useState<Record<string, Enrichment>>({});
  const [enrichOn, setEnrichOn] = useState(() => localStorage.getItem('binged:enrich') !== '0');
  const [enriching, setEnriching] = useState(false);
  const [remember, setRememberState] = useState(() => localStorage.getItem('binged:remember') === '1');
  const [theme, setThemeState] = useState<Theme>(() => (localStorage.getItem('binged:theme') as Theme) || 'red');
  const [settings, setSettingsState] = useState<Settings>(() => ({
    manual: reduced || localStorage.getItem('binged:manual') === '1',
    calm: reduced || localStorage.getItem('binged:calm') === '1',
    cc: localStorage.getItem('binged:cc') === '1',
  }));
  const [menuOpen, setMenuOpen] = useState(false);
  const [isSample, setIsSample] = useState(false);

  const go = useCallback((s: Screen, opts?: { storyAt?: EpisodeId }) => {
    setStoryAt(opts?.storyAt ?? null);
    setMenuOpen(false);
    const apply = () => {
      setScreen(s);
      window.scrollTo(0, 0);
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => void };
    if (doc.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) doc.startViewTransition(apply);
    else apply();
  }, []);

  const setTheme = (t: Theme) => {
    setThemeState(t);
    localStorage.setItem('binged:theme', t);
  };
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.calm = settings.calm ? '1' : '0';
  }, [settings.calm]);

  const setSettings = (s: Partial<Settings>) =>
    setSettingsState((prev) => {
      const next = { ...prev, ...s };
      localStorage.setItem('binged:manual', next.manual ? '1' : '0');
      localStorage.setItem('binged:calm', next.calm ? '1' : '0');
      localStorage.setItem('binged:cc', next.cc ? '1' : '0');
      return next;
    });

  // Restore a remembered recap (opt-in only)
  useEffect(() => {
    if (!remember) return;
    idbGet<Saved>('saved').then((s) => {
      if (!s) return;
      setData(s.data);
      setName(s.name);
      setColor(s.color);
      setProfile(s.profile);
      setYear(s.year);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    localStorage.setItem('binged:color', color);
  }, [color]);

  useEffect(() => {
    if (remember && data && !isSample) idbSet('saved', { data, name, color, profile, year } satisfies Saved);
  }, [remember, data, name, color, profile, year, isSample]);

  const setRemember = (b: boolean) => {
    setRememberState(b);
    localStorage.setItem('binged:remember', b ? '1' : '0');
    if (!b) idbClear();
  };
  const forget = async () => {
    await idbClear();
    localStorage.removeItem('binged:name');
    setRemember(false);
    setData(null);
    setEnrich({});
    setScreen('landing');
  };

  // Background enrichment (titles only)
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => {
    abortRef.current?.abort();
    setEnrich({});
    if (!data || !enrichOn) return;
    const ac = new AbortController();
    abortRef.current = ac;
    setEnriching(true);
    runEnrich(data, (m) => !ac.signal.aborted && setEnrich(m), ac.signal).finally(() => !ac.signal.aborted && setEnriching(false));
    return () => ac.abort();
  }, [data, enrichOn]);

  const stats = useMemo(() => (data ? computeStats(data, { year, profile, enrich: enrichMap }) : null), [data, year, profile, enrichMap]);

  const who = profile ?? (data && data.profiles.length > 1 ? 'The Household' : name || 'You');

  const value: Store = {
    screen, go, storyAt, data, setData, profile, setProfile, name, setName, color, setColor, year, setYear, stats,
    enrich: enrichMap, enrichOn,
    setEnrichOn: (b) => {
      setEnrichOn(b);
      localStorage.setItem('binged:enrich', b ? '1' : '0');
    },
    enriching, remember, setRemember, forget, theme, setTheme, settings, setSettings, menuOpen, setMenuOpen, isSample, setIsSample, who,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}

/** Possessive form for titles: "TOLU'S 2026", "THE HOUSEHOLD'S 2026" */
export const possessive = (n: string) => (/s$/i.test(n) ? `${n}’` : `${n}’s`);
