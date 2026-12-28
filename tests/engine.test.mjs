import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, carry, canRead, LANG } from '../lib/engine.mjs';
import { LANGUAGES } from '../lib/languages.mjs';
import { MAX_TEXT, isPassage, isSpeech, isWord, lesson, pageText, passage, sentences, wordsIn } from '../lib/reading.mjs';
import { VOICES, isVoice, voiceLabel } from '../lib/voices.mjs';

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
  test(`${lang}: a syllable is known only when all its letters are`, () => {
    for (const y of wordsIn(parse(LANGUAGES[lang].sample, lang)).flat()) {
      assert.ok(canRead(y, new Set(y.parts)));
      assert.ok(!canRead(y, new Set(y.parts.slice(1).filter(p => p !== y.parts[0]))));
    }
  });
}
test('Telugu can be shown in Hindi letters', () => {
  const hindi = parse('ఇంటికి రా', 'te').map(d => d.p ?? d.w.map(y => carry(y, LANG.te.s, 'deva')).join('')).join('');
  assert.equal(hindi, 'इंटिकि रा');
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
for (const lang of Object.keys(LANG)) test(`${lang}: the sample is read aloud as four whole sentences`, () => {
  const { doc } = lesson(LANGUAGES[lang].sample, lang), said = sentences(doc);
  assert.equal(said.length, 4);
  assert.equal(said.at(-1).to, wordsIn(doc).length);
  said.forEach((s, i) => { assert.equal(s.from, i ? said[i - 1].to : 0); assert.ok(isSpeech(s.text, lang)); });
});
test('a sentence keeps its numbers and drops other scripts', () => {
  const said = sentences(parse('3. అమ్మ hello వచ్చింది\n"రా!"', 'te')).map(s => s.text);
  assert.deepEqual(said, ['3. అమ్మ వచ్చింది', '"రా!']);
  said.forEach(t => assert.ok(isSpeech(t, 'te')));
});
test('a page with no full stops is cut between words', () => {
  const said = sentences(parse('అమ్మ '.repeat(200), 'te'));
  assert.ok(said.length > 3 && said.every(s => isSpeech(s.text, 'te')));
  assert.equal(said.at(-1).to, 200);
});
test('only one short sentence can be spoken at a time', () => {
  assert.ok(isSpeech('అమ్మ', 'te'));
  for (const bad of ['hello', '', '123', 'అమ్మ. రా.', 'అ'.repeat(400)]) assert.ok(!isSpeech(bad, 'te'), bad);
});
test('every voice is listed once, and each language starts with one of its own', () => {
  const all = Object.values(VOICES).flatMap(v => [...v.narration, ...v.conversation]);
  assert.equal(new Set(all).size, all.length);
  assert.equal(all.length, 115);
  for (const [lang, l] of Object.entries(LANGUAGES)) assert.ok(isVoice(l.voice) && l.voice.split('_')[1] === lang);
  assert.equal(voiceLabel('harika_te_stories_dramatic'), 'Harika, stories dramatic');
});
test('a word is one word, and a sentence is not', () => {
  assert.ok(isWord('అమ్మ', 'te'));
  for (const bad of ['అమ్మ రా', 'అమ్మ.', 'hello', '']) assert.ok(!isWord(bad, 'te'), bad);
});
test('only the start of a long page is translated, in whole sentences', () => {
  const text = passage(parse('అమ్మ పిలుస్తోంది. ఇంటికి రా.\n'.repeat(60), 'te'));
  assert.ok(text.length <= 500 && text.endsWith('.') && isPassage(text, 'te'));
  assert.equal(passage(parse(LANGUAGES.te.sample, 'te')), LANGUAGES.te.sample);
  for (const bad of ['', 'hello', 'అమ్మ '.repeat(400)]) assert.ok(!isPassage(bad, 'te'));
});
