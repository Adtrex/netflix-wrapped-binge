/**
 * A file dropped anywhere on the pre-upload screens (landing, guide, upload) is parked here,
 * then the Upload screen picks it up and starts reading it straight away.
 */
let pending: File | null = null;
const EVENT = 'binged:file';

export function handOff(file: File) {
  pending = file;
  window.dispatchEvent(new Event(EVENT));
}

/** Take the parked file (if any). Each file is handed over once. */
export function takePending(): File | null {
  const f = pending;
  pending = null;
  return f;
}

export function onHandOff(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export const VIEWING_ACTIVITY_URL = 'https://www.netflix.com/viewingactivity';

/** Phones and tablets: the Netflix app can't export, so these people need the browser hint. */
export const isTouch = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
