import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, order, carry, canRead, LANG } from '../lib/engine.mjs';
import { SAMPLES } from '../lib/samples.mjs';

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
  test(`${lang}: sounds right in English letters`, () => assert.equal(say(SAMPLES[lang][0], lang), SOUND[lang]));
  test(`${lang}: splitting loses no characters`, () => {
    const back = parse(SAMPLES[lang][0], lang).map(d => d.p ?? d.w.map(y => y.t).join('')).join('');
    assert.equal(back.normalize('NFC'), SAMPLES[lang][0].normalize('NFC'));
  });
  test(`${lang}: the last step shows everything in the real script`, () => {
    const doc = parse(SAMPLES[lang][0], lang), known = new Set(order(doc).flat());
    assert.ok(doc.every(d => !d.w || d.w.every(y => canRead(y, known))));
  });
}
test('letters already known are not taught again', () => {
  const doc = parse(SAMPLES.te[0], 'te'), first = order(doc).slice(0, 4).flat();
  const rest = order(doc, first).flat();
  assert.ok(first.every(x => !rest.includes(x)));
});
test('Telugu can be shown in Hindi letters', () => {
  const hindi = parse('ఇంటికి రా', 'te').map(d => d.p ?? d.w.map(y => carry(y, LANG.te.s, 'deva')).join('')).join('');
  assert.equal(hindi, 'इंटिकि रा');
});
