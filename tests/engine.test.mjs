import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, order, carry, canRead, LANG } from '../lib/engine.mjs';
import { LANGUAGES } from '../lib/languages.mjs';
import { MAX_TEXT, lesson, pageText } from '../lib/reading.mjs';

const say = (text, lang) => parse(text, lang).map(d => d.p ?? d.w.map(y => y.r).join('')).join('');
const SOUND = {
  hi: 'maa bulaa rahee hai। ghar aa jaao। chaaval garam hai। khaanaa khaa lo।',
  mr: 'aaee bolaavte aahe. gharee ye. bhaat garam aahe. jevoon ghe.',
  bn: 'maa daakchhe। baari eso। bhaat gorom aachhe। kheye naao।',
  gu: 'maa bolaave chhe. ghare aav. bhaat garam chhe. jamee le.',
  pa: 'maan bulaa rahee hai। ghar aa jaa। chaul garam han। khaa lai।',
  or: 'maa daakuchhi। gharaku aasa। bhaata garama achhi। khaai dia।',
  ta: 'ammaa kooppidugiraal. veettukku vaa. soru soodaaga irukkiradhu. saappidu.',
  te: 'amma pilusthondi. intiki raa. annam vedigaa undi. thinu.',
  kn: 'amma kareyutthiddaale. manege baa. anna bisiyaagide. oota maadu.',
  ml: 'amma vilikkunnu. veettilekku vaa. choru choodaanu. kazhiccho.',
};
for (const lang of Object.keys(SOUND)) {
  test(`${lang}: sounds right in English letters`, () => assert.equal(say(LANGUAGES[lang].sample, lang), SOUND[lang]));
  test(`${lang}: splitting loses no characters`, () => {
    const back = parse(LANGUAGES[lang].sample, lang).map(d => d.p ?? d.w.map(y => y.t).join('')).join('');
    assert.equal(back.normalize('NFC'), LANGUAGES[lang].sample.normalize('NFC'));
  });
  test(`${lang}: the last step shows everything in the real script`, () => {
    const doc = parse(LANGUAGES[lang].sample, lang), known = new Set(order(doc).flat());
    assert.ok(doc.every(d => !d.w || d.w.every(y => canRead(y, known))));
  });
}
test('letters already known are not taught again', () => {
  const doc = parse(LANGUAGES.te.sample, 'te'), first = order(doc).slice(0, 4).flat();
  const rest = order(doc, first).flat();
  assert.ok(first.every(x => !rest.includes(x)));
});
test('Telugu can be shown in Hindi letters', () => {
  const hindi = parse('ఇంటికి రా', 'te').map(d => d.p ?? d.w.map(y => carry(y, LANG.te.s, 'deva')).join('')).join('');
  assert.equal(hindi, 'इंटिकि रा');
});
for (const lang of Object.keys(LANG)) test(`${lang}: the sample opens partly swapped`, () => {
  const { steps, half } = lesson(LANGUAGES[lang].sample, lang);
  assert.ok(half > 0 && half < steps.length);
});
test('every engine language has a sample, a voice and a Sarvam code', () => {
  assert.deepEqual(Object.keys(LANGUAGES).sort(), Object.keys(LANG).sort());
  for (const l of Object.values(LANGUAGES)) assert.ok(l.sample && l.voice && /^[a-z]{2}-IN$/.test(l.sarvam));
  assert.equal(LANGUAGES.or.sarvam, 'od-IN');
});
test('a photographed page becomes clean lines in the right order', () => {
  const blocks = [
    { reading_order: 3, layout_tag: 'paragraph', text: 'ఇంటికి **రా**.<br>Come home.\nఅన్నం వేడిగా ఉంది.' },
    { reading_order: 1, layout_tag: 'header', text: 'తెలుగు వాచకం' },
    { reading_order: 2, layout_tag: 'section-title', text: '## అమ్మ' },
    { reading_order: 4, layout_tag: 'page-number', text: '౧౨' },
    { reading_order: 5, layout_tag: 'paragraph', text: '12' },
  ];
  assert.equal(pageText(blocks, 'te'), 'అమ్మ\nఇంటికి రా.\nఅన్నం వేడిగా ఉంది.');
  assert.equal(pageText(blocks, 'hi'), '');
});
test('a very long page is cut between words', () => {
  const text = pageText([{ text: 'అమ్మ '.repeat(1000) }], 'te');
  assert.ok(text.length <= MAX_TEXT && text.endsWith('అమ్మ'));
});
