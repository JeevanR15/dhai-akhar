import test from 'node:test';
import assert from 'node:assert/strict';
import { lesson, letter, native, wordsIn } from '../lib/reading.mjs';
import { LANG } from '../lib/engine.mjs';
import { LANGUAGES } from '../lib/languages.mjs';
import { SAMPLES } from '../lib/samples.mjs';

test('every engine language has a sample and a voice', () => {
  assert.deepEqual(Object.keys(LANGUAGES).sort(), Object.keys(LANG).sort());
  assert.deepEqual(Object.keys(SAMPLES).sort(), Object.keys(LANG).sort());
  assert.equal(LANGUAGES.or.sarvam, 'od-IN');
});
for (const lang of Object.keys(LANG)) {
  const { doc, steps, half } = lesson(SAMPLES[lang][0], lang);
  test(`${lang}: opens partly swapped`, () => assert.ok(half > 0 && half < steps.length));
  test(`${lang}: every letter can be shown with a sound or a note`, () => {
    for (const p of steps.flat()) {
      const l = letter(p, lang, doc);
      assert.ok(l.show && !l.show.includes('^') && (l.sound || l.note) && l.example, p);
    }
  });
}
test('Telugu letters say the right thing', () => {
  const { doc } = lesson(SAMPLES.te[0], 'te');
  assert.equal(letter('ర', 'te', doc).sound, 'ra');
  assert.equal(letter('ా', 'te', doc).sound, 'aa');
  assert.equal(letter('^మ', 'te', doc).show, 'మ్మ');
  assert.equal(native(wordsIn(doc)[0]), 'అమ్మ');
});
