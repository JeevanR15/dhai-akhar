// Small helpers between the engine and the screen. No framework in here.
import { parse, order, canRead, LANG, BASE } from './engine.mjs';

export const native = word => word.map(y => y.t).join('');
export const spoken = word => word.map(y => y.r).join('');
export const wordsIn = doc => doc.filter(d => d.w).map(d => d.w);

// First step at which at least half the syllables are in the real script.
export function halfway(doc, steps) {
  const all = wordsIn(doc).flat(), known = new Set();
  for (let i = 0; i < steps.length; i++) {
    steps[i].forEach(p => known.add(p));
    if (all.filter(y => canRead(y, known)).length * 2 >= all.length) return i + 1;
  }
  return steps.length;
}

// How to show one letter and say its sound. `part` is a letter as the engine names it:
// "^x" is x joined under or onto another letter.
export function letter(part, lang, doc) {
  const base = BASE[LANG[lang].s], word = wordsIn(doc).find(w => w.some(y => y.parts.includes(part)));
  const at = word && word.findIndex(y => y.parts.includes(part));
  const example = word && {
    before: word.slice(0, at).map(y => y.r).join(''),
    here: word[at].r,
    after: word.slice(at + 1).map(y => y.r).join(''),
  };
  if (part[0] === '^') return { show: word ? word[at].t : part.slice(1), sound: say(part.slice(1), lang), note: 'joined to another letter', example };
  const o = part.codePointAt(0) - base;
  if (o === 0x4d) return { show: '◌' + part, sound: '', note: 'no vowel after this letter', example };
  if (o === 0x71) return { show: '◌' + part, sound: '', note: 'doubles the next letter', example };
  if (o === 1 || o === 2 || o === 0x70) return { show: '◌' + part, sound: 'n', note: o === 1 ? 'said through the nose' : 'n or m', example };
  if (o === 3) return { show: '◌' + part, sound: 'h', note: '', example };
  if (/\p{M}/u.test(part[0])) { // a vowel sign: say it on "k", then drop the "k"
    return { show: '◌' + part, sound: say(String.fromCodePoint(base + 0x15) + part, lang).slice(1), note: 'joins the letter before it', example };
  }
  return { show: part, sound: say(part, lang), note: '', example };
}
const say = (text, lang) => spoken(parse(text, lang)[0].w);

export function lesson(text, lang) {
  const doc = parse(text, lang), steps = order(doc);
  return { doc, steps, half: halfway(doc, steps) };
}
