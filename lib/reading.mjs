// Small helpers between the engine and the screen. No framework in here.
import { parse, order, canRead, BASE, LANG } from './engine.mjs';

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

// Document AI's blocks -> plain text. Keeps lines in the right script, drops page furniture and marks.
const SKIP = /^(header|footer|page-?(header|footer|number)|footnote|image|figure|table|formula)$/i;
export const MAX_TEXT = 1500;
export function pageText(blocks, lang) {
  const base = BASE[LANG[lang].s];
  const mine = c => { const o = c.codePointAt(0) - base; return o >= 0 && o < 0x80; };
  const lines = [...blocks]
    .filter(b => b.text && !SKIP.test(b.layout_tag ?? ''))
    .sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0))
    .flatMap(b => b.text.replace(/<br\s*\/?>/gi, '\n').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/<[^>]*>/g, ' ').split('\n'))
    .map(l => l.replace(/^\s*(#+|[-+>])\s+/, '').replace(/[*_`~#|\\]+/g, '').replace(/\s+/g, ' ').trim())
    .filter(l => {
      const letters = [...l].filter(c => /[\p{L}\p{M}]/u.test(c));
      return letters.length > 1 && letters.filter(mine).length * 2 > letters.length;
    });
  let text = lines.join('\n');
  if (text.length > MAX_TEXT) text = text.slice(0, text.slice(0, MAX_TEXT).search(/\s\S*$/));
  return text;
}
