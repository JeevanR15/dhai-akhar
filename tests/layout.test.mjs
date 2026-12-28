import test from 'node:test';
import assert from 'node:assert/strict';
import { findLines, onlyLetters, shareWords } from '../lib/layout.mjs';

// A little page: '#' is ink.
const page = rows => ({ ink: Uint8Array.from(rows.join(''), c => +(c === '#')), w: rows[0].length, h: rows.length });
const box = (w, h, marks) => {
  const ink = new Uint8Array(w * h);
  for (const [x, y, a, b] of marks) for (let v = y; v < y + b; v++) for (let u = x; u < x + a; u++) ink[v * w + u] = 1;
  return ink;
};
test('two printed lines are found, each with its own box', () => {
  const { ink, w, h } = page(['..........', '.####.##..', '.####.##..', '..........', '.######...', '.######...', '..........']);
  assert.deepEqual(findLines(ink, w, h), [{ x: 1, y: 1, w: 7, h: 2 }, { x: 1, y: 4, w: 6, h: 2 }]);
});
test('a sign standing a little above its line belongs to that line', () => {
  const ink = box(200, 60, [[10, 10, 60, 20], [30, 5, 10, 3], [10, 45, 60, 14]]);
  assert.deepEqual(findLines(ink, 200, 60).map(l => [l.y, l.h]), [[5, 25], [45, 14]]);
});
test('a drawing beside the words is not writing', () => {
  const letters = Array.from({ length: 12 }, (_, i) => [5 + (i % 6) * 14, 10 + Math.floor(i / 6) * 30, 9, 12]);
  const clean = onlyLetters(box(200, 80, [...letters, [120, 2, 60, 76]]), 200, 80);
  assert.ok(!clean[40 * 200 + 150] && clean[12 * 200 + 7]);
  assert.equal(findLines(clean, 200, 80).length, 2);
});
test('lines joined by specks come apart when we know how many there are', () => {
  const ink = box(300, 100, [[5, 10, 200, 14], [5, 45, 200, 14], [5, 80, 200, 14], [280, 5, 3, 92]]);
  assert.equal(findLines(ink, 300, 100).length, 1);
  const lines = findLines(ink, 300, 100, 3);
  assert.equal(lines.length, 3);
  assert.ok(lines.every(l => l.w < 215));
});
test('words are shared out by the width of each printed line, and none are lost', () => {
  const words = 'one two three four five six seven eight';
  const lines = shareWords([words], [{ w: 300 }, { w: 300 }, { w: 100 }]);
  assert.equal(lines.length, 3);
  assert.equal(lines.join(' '), words);
  assert.ok(lines[2].length < lines[0].length);
  assert.deepEqual(shareWords(['a b', 'c'], [{ w: 9 }, { w: 1 }]), ['a b', 'c']);
  assert.equal(shareWords(['one'], [{ w: 5 }, { w: 5 }]), null);
});
