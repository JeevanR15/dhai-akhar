// Finds the printed lines inside a block of text on a page picture. No framework and no browser in here.

// The commonest colour in each small square of the block. Paper can fade from one shade to another,
// so each piece of print is compared with the paper right around it. px holds red, green, blue, alpha.
const TILE = 64;
export function paperOf(px, width, height) {
  const across = Math.max(1, Math.round(width / TILE)), down = Math.max(1, Math.round(height / TILE)), tiles = [];
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const counts = new Map();
    let top = 0, common = 0;
    for (let y = Math.floor((j * height) / down); y < Math.floor(((j + 1) * height) / down); y++)
      for (let x = Math.floor((i * width) / across); x < Math.floor(((i + 1) * width) / across); x++) {
        const p = (y * width + x) * 4, key = ((px[p] >> 4) << 8) | ((px[p + 1] >> 4) << 4) | (px[p + 2] >> 4), n = (counts.get(key) ?? 0) + 1;
        counts.set(key, n);
        if (n > top) { top = n; common = key; }
      }
    tiles.push([((common >> 8) << 4) + 8, (((common >> 4) & 15) << 4) + 8, ((common & 15) << 4) + 8]);
  }
  const place = (v, size, n) => Math.min(n - 1, Math.max(0, Math.floor((v * n) / size)));
  return (x, y) => tiles[place(y, height, down) * across + place(x, width, across)];
}

// Keeps only marks about the size of letters. A drawing or a long rule touching the block is not writing.
export function onlyLetters(ink, width, height) {
  const label = new Int32Array(ink.length), marks = [], todo = [];
  for (let s = 0; s < ink.length; s++) {
    if (!ink[s] || label[s]) continue;
    const id = marks.length + 1;
    let x0 = width, x1 = 0, y0 = height, y1 = 0;
    label[s] = id;
    todo.push(s);
    while (todo.length) {
      const p = todo.pop(), x = p % width, y = (p - x) / width;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const u = x + a, v = y + b, q = v * width + u;
        if (u >= 0 && u < width && v >= 0 && v < height && ink[q] && !label[q]) { label[q] = id; todo.push(q); }
      }
    }
    marks.push({ w: x1 - x0 + 1, h: y1 - y0 + 1 });
  }
  const heights = marks.map(m => m.h).filter(h => h >= 5).sort((a, b) => a - b);
  if (!heights.length) return ink;
  const letter = heights[Math.floor(heights.length * 0.75)];
  const good = marks.map(m => m.h <= letter * 3 && !(m.w > letter * 12 && m.h < letter * 0.3));
  return ink.map((v, i) => (v && good[label[i] - 1] ? 1 : 0));
}

// ink: one number for each pixel of the block, 1 where something is printed. Gives each line's box, top to bottom.
// wanted is how many lines Sarvam read. Specks beside a picture can join lines together, so if the count is
// too low we ask for more ink in a row until the lines come apart.
export function findLines(ink, width, height, wanted = 0) {
  const first = linesAt(ink, width, height, 0.004);
  if (first.length >= wanted) return first;
  for (const share of [0.01, 0.02, 0.035, 0.05, 0.075, 0.1]) {
    const lines = linesAt(ink, width, height, share);
    if (lines.length !== wanted) continue;
    return lines.map((l, i) => {
      // Give back the thin tops and tails, up to half the gap to the next line. If there are wide gaps
      // along the line, keep the stretch with the most ink: the rest is specks, or the tail of the line above.
      const above = i ? lines[i - 1].y + lines[i - 1].h : 0, below = i + 1 < lines.length ? lines[i + 1].y : height;
      const y = Math.max(l.y - l.h * 0.3, (above + l.y) / 2) | 0, end = Math.min(l.y + l.h * 1.3, (l.y + l.h + below) / 2) | 0;
      let best = { x: l.x, right: l.x, n: 0 }, now = null, empty = 0;
      for (let x = 0; x < width; x++) {
        let n = 0;
        for (let v = y; v < end; v++) n += ink[v * width + x];
        if (!n) { if (++empty > l.h * 1.5) now = null; continue; }
        empty = 0;
        now ??= { x, right: x, n: 0 };
        now.right = x;
        now.n += n;
        if (now.n > best.n) best = now;
      }
      return { x: best.x, y, w: best.right - best.x + 1, h: end - y };
    });
  }
  return first;
}

function linesAt(ink, width, height, share) {
  const least = Math.max(2, Math.round(width * share)), rows = [];
  for (let y = 0, from = -1; y <= height; y++) {
    let n = 0;
    if (y < height) for (let x = 0; x < width; x++) n += ink[y * width + x];
    if (n >= least && from < 0) from = y;
    if (n < least && from >= 0) { rows.push([from, y]); from = -1; }
  }
  if (!rows.length) return [];
  // Vowel signs and joined letters can stand a little apart from their line. Thin strips belong to the nearest line.
  const tall = Math.max(...rows.map(([a, b]) => b - a));
  for (let i = 0; rows.length > 1 && i < rows.length;) {
    if (rows[i][1] - rows[i][0] >= tall * 0.4) { i++; continue; }
    const up = i ? rows[i][0] - rows[i - 1][1] : Infinity, down = i + 1 < rows.length ? rows[i + 1][0] - rows[i][1] : Infinity;
    if (Math.min(up, down) > tall * 0.6) { i++; continue; }
    const other = up <= down ? i - 1 : i + 1;
    rows[Math.min(i, other)] = [Math.min(rows[i][0], rows[other][0]), Math.max(rows[i][1], rows[other][1])];
    rows.splice(Math.max(i, other), 1);
    i = Math.max(0, i - 1);
  }
  return rows.map(([top, bottom]) => {
    let left = width, right = 0;
    for (let y = top; y < bottom; y++) for (let x = 0; x < width; x++) if (ink[y * width + x]) { if (x < left) left = x; if (x > right) right = x; }
    return { x: left, y: top, w: right - left + 1, h: bottom - top };
  });
}

// Which words go on which printed line. When Sarvam kept the line breaks they are used as they are.
// Otherwise the words are shared out by how wide each printed line is.
export function shareWords(texts, lines) {
  if (texts.length === lines.length) return texts;
  const words = texts.join(' ').split(/\s+/).filter(Boolean);
  if (!lines.length || words.length < lines.length) return null;
  const size = w => [...w].length + 1, all = words.reduce((n, w) => n + size(w), 0), wide = lines.reduce((n, l) => n + l.w, 0);
  const out = lines.map(() => []);
  let used = 0, room = 0, at = 0;
  lines.forEach((line, i) => {
    room += (line.w / wide) * all;
    const later = lines.length - i - 1;
    while (at < words.length - later && (!out[i].length || later === 0 || used + size(words[at]) / 2 <= room)) {
      used += size(words[at]);
      out[i].push(words[at++]);
    }
  });
  return out.map(w => w.join(' '));
}
