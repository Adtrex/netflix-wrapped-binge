export type Kind = 'series' | 'film' | 'unknown';
export type FileFormat = 'quick' | 'full';

/** One normalized viewing event. All times are local to the viewer. */
export interface Play {
  /** Local calendar date, YYYY-MM-DD */
  date: string;
  /** Local hour 0-23 (full export only) */
  hour?: number;
  /** Local minutes since midnight (full export only) */
  minute?: number;
  /** Local epoch ms; for quick exports a synthetic value preserving file order within a day */
  ts: number;
  durationSec?: number;
  device?: string;
  profile?: string;
  raw: string;
  kind: Kind;
  show?: string;
  season?: string | null;
  episode?: string;
  /** Normalized grouping key: lowercased show or film name */
  titleKey: string;
  /** show + season + episode, for rewatch detection */
  epKey: string;
}

export interface ParseResult {
  format: FileFormat;
  plays: Play[];
  profiles: string[];
  years: number[];
  /** rows dropped as trailers/previews/autoplay */
  dropped: number;
  /** rows with missing titles (kept in totals) */
  untitled: number;
  dateOrder?: 'MDY' | 'DMY' | 'YMD';
}

export interface Enrichment {
  id: number;
  type: 'tv' | 'movie';
  name: string;
  poster?: string;
  backdrop?: string;
  logo?: string;
  genres: string[];
  language?: string;
  countries: string[];
  year?: number;
  runtimeMin?: number;
  episodes?: number;
  seasons?: number;
  cast: string[];
  popularity?: number;
  rating?: number;
  confidence: number;
}

export interface TitleStat {
  key: string;
  name: string;
  kind: 'series' | 'film';
  plays: number;
  /** unique episodes (series) */
  episodes: number;
  seasons: string[];
  seconds: number;
  firstSeen: string;
  lastSeen: string;
  /** all plays for this title in the period, oldest first */
  list: Play[];
}

export interface DayStat {
  date: string;
  plays: number;
  topShow?: string;
  topShowPlays: number;
  titles: string[];
}

export type PersonaId =
  | 'binger'
  | 'nightowl'
  | 'comfort'
  | 'explorer'
  | 'loyalist'
  | 'weekend'
  | 'quitter'
  | 'cinephile';

export interface Persona {
  id: PersonaId;
  name: string;
  tagline: string;
  color: string;
  ink: string;
  score: number;
  reason: string;
}

export interface Insight {
  id: string;
  trait: string;
  line: string;
  strength: number;
}

export type EpisodeId =
  | 'chapter1'
  | 'previously'
  | 'numbers'
  | 'quiz'
  | 'top10'
  | 'theone'
  | 'next1'
  | 'chapter2'
  | 'stillwatching'
  | 'afterdark'
  | 'week'
  | 'seasons'
  | 'comfort'
  | 'next2'
  | 'cancelled'
  | 'streak'
  | 'devices'
  | 'moviesvsseries'
  | 'household'
  | 'chapter3'
  | 'genres'
  | 'world'
  | 'persona'
  | 'character'
  | 'sentence'
  | 'credits'
  | 'postcredits'
  | 'finale';

export interface Stats {
  year: number;
  profile: string | null;
  format: FileFormat;
  totals: {
    plays: number;
    titles: number;
    episodes: number;
    films: number;
    days: number;
    seconds: number;
    estimated: boolean;
    untitled: number;
  };
  first?: Play;
  last?: Play;
  titles: TitleStat[];
  top: TitleStat[];
  byMonth: number[];
  byWeekday: number[];
  byHour?: number[];
  biggestDay?: DayStat;
  streak: { length: number; start?: string; end?: string; days: string[] };
  rewatch?: { title: TitleStat; label: string; times: number; isFilm: boolean };
  rewatchShare: number;
  cancelled: TitleStat[];
  continueWatching: TitleStat[];
  weekendBinges: TitleStat[];
  lateNight: TitleStat[];
  devices?: { name: string; seconds: number; share: number }[];
  household?: { profile: string; seconds: number; plays: number; top?: string }[];
  split: { filmSeconds: number; seriesSeconds: number; filmPlays: number; seriesPlays: number };
  nightShare?: number;
  weekendShare: number;
  busiestMonth: number;
  quietestMonth: number;
  persona: Persona;
  secondary: Persona[];
  insights: Insight[];
  episodes: EpisodeId[];
  activeDates: string[];
}
