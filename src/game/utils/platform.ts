/** Rough touch / coarse-pointer detection for UX tweaks. */
export function isTouchPreferred(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
  const touchPoints = navigator.maxTouchPoints > 0;
  const small = Math.min(window.innerWidth, window.innerHeight) < 900;
  return Boolean(coarse || (touchPoints && small));
}
