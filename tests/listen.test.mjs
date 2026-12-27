import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES } from '../lib/languages.mjs';
import { native, lesson, sentences, wordsIn } from '../lib/reading.mjs';
import { heardWords, readingParts } from '../lib/listen.mjs';
import { knownLetters, learn } from '../lib/memory.mjs';

// What Saaras v4 wrote on 27 December 2026 when Bulbul's voices read each sample: correctly, with the third
// sentence skipped, and with one word changed (hot -> cold). Computer voices, not people.
const HEARD = {
  te: ['అమ్మ పిలుస్తోంది ఇంటికి రా అన్నం వేడిగా ఉంది తిను', 'అమ్మ పిలుస్తోంది ఇంటికి రా తిను', 'అమ్మ పిలుస్తోంది ఇంటికి రా అన్నం చల్లగా ఉంది తిను', 'వేడిగా'],
  hi: ['माँ बुला रही है घर आ जाओ चावल गर्म है खाना खा लो', 'माँ बुला रही है घर आ जाओ खाना खा लो', 'माँ बुला रही है घर आ जाओ चावल ठंडा है खाना खा लो', 'गरम'],
  mr: ['आई बोलावते आहे घरी ये भात गरम आहे जेवून घे', 'आई बोलावते आहे घरी ये जेवून घे', 'आई बोलावते आहे घरी ये भात थंड आहे जेवून घे', 'गरम'],
  bn: ['মা ডাকছে বাড়ি এসো ভাত গরম আছে খেয়ে নাও', 'মা ডাকছে বাড়ি এসো খেয়ে নাও', 'মা ডাকছে বাড়ি এসো ভাত ঠান্ডা আছে খেয়ে নাও', 'গরম'],
  gu: ['મા બોલાવે છે ઘરે આવ ભાત ગરમ છે જમી લે', 'મા બોલાવે છે ઘરે આવ જમી લે', 'મા બોલાવે છે ઘરે આવ ભાત ઠંડો છે જમી લે', 'ગરમ'],
  pa: ['ਮਾਂ ਬੁਲਾ ਰਹੀ ਹੈ ਘਰ ਆਜਾ ਚੌਲ ਗਰਮ ਹਨ ਖਾ ਲੈ', 'ਮਾਂ ਬੁਲਾ ਰਹੀ ਹੈ ਘਰ ਆ ਜਾ ਖਾ ਲੈ', 'ਮਾਂ ਬੁਲਾ ਰਹੀ ਹੈ ਘਰ ਆ ਜਾ ਚੌਲ ਠੰਡੇ ਹਨ ਖਾ ਲੈ', 'ਗਰਮ'],
  or: ['ମା ଡାକୁଛି ଘରକୁ ଆସ ଭାତ ଗରମ ଅଛି ଖାଇଦିଅ', 'ମା ଡାକୁଛି ଘରକୁ ଆସ ଖାଇଦିଅ', 'ମା ଡାକୁଛି ଘରକୁ ଆସ ଭାତ ଥଣ୍ଡା ଅଛି ଖାଇଦିଅ', 'ଗରମ'],
  ta: ['அம்மா கூப்பிடுகிறாள் வீட்டுக்கு வா சோறு சூடாக இருக்கிறது சாப்பிடு', 'அம்மா கூப்பிடுகிறாள் வீட்டுக்கு வா சாப்பிடு', 'அம்மா கூப்பிடுகிறாள் வீட்டுக்கு வா சோறு குளிராக இருக்கிறது சாப்பிடு', 'சூடாக'],
  kn: ['ಅಮ್ಮ ಕರೆಯುತ್ತಿದ್ದಾಳೆ ಮನೆಗೆ ಬಾ ಅನ್ನ ಬಿಸಿಯಾಗಿದೆ ಊಟ ಮಾಡು', 'ಅಮ್ಮ ಕರೆಯುತ್ತಿದ್ದಾಳೆ ಮನೆಗೆ ಬಾ ಊಟ ಮಾಡು', 'ಅಮ್ಮ ಕರೆಯುತ್ತಿದ್ದಾಳೆ ಮನೆಗೆ ಬಾ ಅನ್ನ ತಣ್ಣಗಿದೆ ಊಟ ಮಾಡು', 'ಬಿಸಿಯಾಗಿದೆ'],
  ml: ['അമ്മ വിളിക്കുന്നു വീട്ടിലേക്ക് വാ ചോറ് ചൂടാണ് കഴിച്ചോ', 'അമ്മ വിളിക്കുന്നു വീട്ടിലേക്ക് വാ കഴിച്ചോ', 'അമ്മ വിളിക്കുന്നു വീട്ടിലേക്ക് വാ ചോറ് തണുത്തതാണ് കഴിച്ചോ', 'ചൂടാണ്'],
};
for (const [lang, [correct, skipped, changed, word]] of Object.entries(HEARD)) {
  const { doc } = lesson(LANGUAGES[lang].sample, lang), words = wordsIn(doc), third = sentences(doc)[2];
  const missed = heard => heardWords(words, heard, lang).flatMap((ok, i) => (ok ? [] : [native(words[i])]));
  test(`${lang}: a correct reading has no words to try again`, () => assert.deepEqual(missed(correct), []));
  test(`${lang}: only the skipped sentence is marked`, () =>
    assert.deepEqual(missed(skipped), words.slice(third.from, third.to).map(native)));
  test(`${lang}: only the changed word is marked`, () => assert.deepEqual(missed(changed), [word]));
}
test('silence or another language marks every word to try again', () => {
  const words = wordsIn(lesson(LANGUAGES.te.sample, 'te').doc);
  for (const heard of ['', 'hello there', 'माँ बुला रही है']) assert.ok(heardWords(words, heard, 'te').every(ok => !ok));
});
test('a repeated word still counts as read', () => {
  const words = wordsIn(lesson('అమ్మ పిలుస్తోంది', 'te').doc);
  assert.deepEqual(heardWords(words, 'అమ్మ అమ్మ పిలుస్తోంది', 'te'), [true, true]);
});
test('a long page is read in short parts that cover every word once', () => {
  const { doc } = lesson('అమ్మ పిలుస్తోంది. ఇంటికి రా.\n'.repeat(10) + 'అమ్మ '.repeat(40), 'te');
  const parts = readingParts(doc);
  assert.equal(parts[0].from, 0);
  assert.equal(parts.at(-1).to, wordsIn(doc).length);
  parts.forEach((p, i) => { assert.ok(p.to > p.from && p.to - p.from <= 12); if (i) assert.equal(p.from, parts[i - 1].to); });
});
test('a letter is remembered once right, and forgotten after two misses', () => {
  let me = learn({}, ['అ', 'మ'], true);
  assert.deepEqual([...knownLetters(me)], ['అ', 'మ']);
  me = learn(me, ['మ'], false);
  assert.ok(knownLetters(me).has('మ'));
  me = learn(me, ['మ'], false);
  assert.deepEqual([...knownLetters(me)], ['అ']);
  assert.ok(!knownLetters(learn({}, ['ర'], false)).has('ర'));
});
