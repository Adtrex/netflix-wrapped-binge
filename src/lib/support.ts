/**
 * "Fund my next binge": a tip link (Flutterwave donation link, or any payment URL).
 * Set VITE_TIP_URL at build time; every tip button stays hidden until it is set.
 */
import { track } from './analytics';

export const TIP_URL = ((import.meta.env.VITE_TIP_URL as string | undefined) ?? '').trim();
export const tipsOn = /^https:\/\//.test(TIP_URL);

export function openTip(where: 'finale' | 'share' | 'footer' | 'browse') {
  if (!tipsOn) return;
  track('tip_clicked', { where });
  window.open(TIP_URL, '_blank', 'noopener,noreferrer');
}
