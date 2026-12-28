// Small helpers between the engine and the screen. No framework in here.
import { parse, BASE, LANG } from './engine.mjs';

export const native = word => word.map(y => y.t).join('');
export const spoken = word => word.map(y => y.r).join('');
export const wordsIn = doc => doc.filter(d => d.w).map(d => d.w);

// A page and how many letters it has. They turn real one at a time, from left to right.
export function lesson(text, lang) {
  const doc = parse(text, lang);
  return { doc, total: wordsIn(doc).flat().length };
}

// The page cut into sentences, so it can be read aloud and followed. `from` and `to` are word numbers.
// Only words, spaces, digits and punctuation are spoken.
const MAX_SENTENCE = 220;
export function sentences(doc) {
  const out = [];
  let from = 0, at = 0, text = '';
  const end = () => {
    if (at > from) out.push({ from, to: at, text: text.replace(/\s+/g, ' ').trim() });
    else if (/\p{N}/u.test(text)) return; // "3." belongs to the words after it
    from = at;
    text = '';
  };
  for (const d of doc) {
    if (text.length > MAX_SENTENCE) end();
    if (d.w) { text += native(d.w); at++; }
    else if (d.p === '\n') end();
    else if (/[\s\p{P}\p{N}]/u.test(d.p)) { text += d.p; if (/[.!?।॥]/.test(d.p)) end(); }
  }
  end();
  return out;
}
// One word or one sentence in the language's own script, and nothing else.
export function isSpeech(text, lang) {
  if (text.length > MAX_SENTENCE + 80) return false;
  const found = sentences(parse(text, lang));
  return found.length === 1 && found[0].text === text;
}

export const lettersIn = (text, lang) => wordsIn(parse(text, lang)).flat().flatMap(y => y.parts);

// One word by itself.
export const isWord = (text, lang) => isSpeech(text, lang) && parse(text, lang).length === 1;

// The start of a page, in whole sentences, short enough to translate in one go.
const MAX_PASSAGE = 500;
export function passage(doc) {
  let text = '';
  for (const s of sentences(doc)) {
    if (text && text.length + s.text.length > MAX_PASSAGE) break;
    text += (text ? ' ' : '') + s.text;
  }
  return text;
}
export const isPassage = (text, lang) => !!text && text.length <= MAX_PASSAGE + 300 && passage(parse(text, lang)) === text;

// Document AI's blocks -> plain text. Keeps lines in the right script, drops page furniture and marks.
const SKIP = /^(header|footer|page-?(header|footer|number)|footnote|image|figure|table|formula)$/i;
export const MAX_TEXT = 4000; // a full page of a book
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
