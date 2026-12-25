// Small helpers between the engine and the screen. No framework in here.
import { parse, order, canRead } from './engine.mjs';

export const native = word => word.map(y => y.t).join('');
export const spoken = word => word.map(y => y.r).join('');
export const wordsIn = doc => doc.filter(d => d.w).map(d => d.w);

// A line, the order its letters are taught in, and the first step at which
// at least half of its syllables are in the real script.
export function lesson(text, lang) {
  const doc = parse(text, lang), steps = order(doc), all = wordsIn(doc).flat(), known = new Set();
  let half = 0;
  while (half < steps.length && all.filter(y => canRead(y, known)).length * 2 < all.length) {
    steps[half++].forEach(p => known.add(p));
  }
  return { doc, steps, half };
}
