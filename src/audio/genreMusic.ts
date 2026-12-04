/**
 * Genre-scored chapters: each chapter's music bed comes from one of the viewer's top genres
 * (Chapter One = #1 genre, Two = #2, Three = #3). TMDB genre names are folded into a handful of
 * "score families", each with one track in /public/sounds (see manifest.json → "genre").
 */
import type { Enrichment, Stats } from '../engine/types';
import { genreShares } from '../engine/stats';

export type Family = 'thriller' | 'horror' | 'comedy' | 'drama' | 'scifi' | 'action' | 'docs' | 'reality';

const MAP: Record<string, Family> = {
  crime: 'thriller', thriller: 'thriller', mystery: 'thriller',
  horror: 'horror',
  comedy: 'comedy', animation: 'comedy', family: 'comedy', kids: 'comedy',
  drama: 'drama', romance: 'drama', soap: 'drama', history: 'drama', music: 'drama', 'tv movie': 'drama',
  'sci-fi & fantasy': 'scifi', 'science fiction': 'scifi', fantasy: 'scifi',
  'action & adventure': 'action', action: 'action', adventure: 'action', war: 'action', 'war & politics': 'action', western: 'action',
  documentary: 'docs', news: 'docs',
  reality: 'reality', talk: 'reality',
};

export const FAMILY_LABEL: Record<Family, string> = {
  thriller: 'crime & thriller', horror: 'horror', comedy: 'comedy', drama: 'drama', scifi: 'sci-fi',
  action: 'action', docs: 'documentary', reality: 'reality TV',
};

/** Score families ranked by share of watch time, distinct, best first. */
export function genreFamilies(s: Stats, enrich: Record<string, Enrichment>): Family[] {
  const score = new Map<Family, number>();
  for (const { name, share } of genreShares(s, enrich)) {
    const f = MAP[name.toLowerCase()];
    if (f) score.set(f, (score.get(f) ?? 0) + share);
  }
  return [...score].sort((a, b) => b[1] - a[1]).map(([f]) => f);
}
