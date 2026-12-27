// Compares what the speech model heard with the words on the page. No framework in here.
import { parse } from './engine.mjs';
import { sentences, spoken, wordsIn } from './reading.mjs';

// Speech models mix up long and short vowels, breathy letters and doubled letters, so we ignore those.
const fold = sound => sound
  .replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u')
  .replace(/([kgcjtdpbsz])h+/g, '$1').replace(/(.)\1+/g, '$1');

// Lines two strings up and says which letters of the first were matched. Starting a gap costs more
// than carrying one on, and most in the middle of a word. So a skipped sentence stays one gap
// and doesn't borrow letters from the words around it.
const START = 1.5, INSIDE = 0.5, MORE = 1;
function lineUp(a, b, wordStarts) {
  const wide = b.length + 1, size = (a.length + 1) * wide, low = -1e9;
  // Best score so far when the last step was: 0 a pair, 1 a letter only in a, 2 a letter only in b.
  const best = [0, 1, 2].map(() => new Float64Array(size).fill(low));
  const from = [0, 1, 2].map(() => new Uint8Array(size));
  best[0][0] = 0;
  const step = (kind, cell, back, cost) => {
    for (let k = 0; k < 3; k++) {
      const score = best[k][back] + cost(k);
      if (score > best[kind][cell]) { best[kind][cell] = score; from[kind][cell] = k; }
    }
  };
  for (let i = 0; i <= a.length; i++) for (let j = 0; j <= b.length; j++) {
    const cell = i * wide + j;
    if (i && j) step(0, cell, cell - wide - 1, () => (a[i - 1] === b[j - 1] ? 2 : -1));
    if (i) step(1, cell, cell - wide, k => (k === 1 ? -MORE : -START - (wordStarts.has(i - 1) ? 0 : INSIDE)));
    if (j) step(2, cell, cell - 1, k => (k === 2 ? -MORE : -START));
  }
  const hit = new Uint8Array(a.length);
  let i = a.length, j = b.length, kind = 0;
  for (let k = 1; k < 3; k++) if (best[k][size - 1] > best[kind][size - 1]) kind = k;
  while (i || j) {
    const before = from[kind][i * wide + j];
    if (kind === 0) { hit[i - 1] = +(a[i - 1] === b[j - 1]); i--; j--; }
    else if (kind === 1) i--;
    else j--;
    kind = before;
  }
  return hit;
}

// For each word on the page: true if it was heard, false if it's worth another try.
// Letters are lined up across the whole line, so it doesn't matter if the model joins or splits words.
const ENOUGH = 0.75;
export function heardWords(words, heard, lang) {
  const want = words.map(w => fold(spoken(w)));
  const a = want.join(''), b = wordsIn(parse(heard, lang)).map(w => fold(spoken(w))).join('');
  let at = 0;
  const starts = new Set(want.map(w => (at += w.length) - w.length));
  const hit = lineUp(a, b, starts);
  at = 0;
  return want.map(w => {
    const got = hit.subarray(at, at += w.length).reduce((n, x) => n + x, 0);
    return got >= w.length * ENOUGH;
  });
}

// The page in parts short enough to read in one recording: whole sentences, about a dozen words.
export function readingParts(doc, most = 12) {
  const parts = [];
  for (const { from, to } of sentences(doc)) {
    const last = parts.at(-1);
    if (last && to - last.from <= most) last.to = to;
    else parts.push({ from, to });
  }
  return parts.flatMap(p => {
    const cut = [];
    for (let from = p.from; from < p.to; from += most) cut.push({ from, to: Math.min(from + most, p.to) });
    return cut;
  });
}
