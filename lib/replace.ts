import { findLines, onlyLetters, paperOf, shareWords } from "./layout.mjs";
import { BASE, LANG } from "./engine.mjs";

export type Block = { text: string; tag: string; box: number[] };
// Sizes and places are parts of the page's width and height, from 0 to 1.
export type Row = { text: string; x: number; y: number; w: number; h: number; size: number; room: number; middle: boolean; color: string };
export type Look = { rows: Row[]; rest: string[]; ratio: number };

const INK = 110; // how far from the paper's colour a pixel must be to count as print
const PICTURE = /image|figure|chart|logo|photo/i; // Sarvam describes these in its own words, which are not on the page
const POSTER = /advert/i; // real words, but spread over a picture
type Box = { x: number; y: number; w: number; h: number };
type Paper = (x: number, y: number) => number[];
const far = (px: Uint8ClampedArray, p: number, c: number[]) => Math.abs(px[p] - c[0]) + Math.abs(px[p + 1] - c[1]) + Math.abs(px[p + 2] - c[2]);
const tidy = (text: string) =>
  text.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, " ").split("\n")
    .map((l) => l.replace(/^\s*(#+|[-+>])\s+/, "").replace(/[*_`~|\\]+/g, "").replace(/\s+/g, " ").trim()).filter(Boolean);

// Takes the printed words off a page picture and says where each line was, so other letters can go in the same place.
// Pictures, rules, page numbers and words in other languages stay exactly as they are.
export async function cleanPage(picture: Blob, blocks: Block[], lang: keyof typeof LANG): Promise<{ look: Look; clean: Blob }> {
  const image = await createImageBitmap(picture), W = image.width, H = image.height;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  pen.drawImage(image, 0, 0);
  image.close();
  const base = BASE[LANG[lang].s as keyof typeof BASE];
  const ours = (s: string) => [...s].some((c) => c.codePointAt(0)! >= base && c.codePointAt(0)! < base + 0x80);
  const rows: (Row & { before: number; after: number })[] = [], rest: string[] = [];
  const whole = pen.getImageData(0, 0, W, H).data; // the page as printed

  // How far the paper is empty on both sides of a line, before a picture or other print begins.
  const space = (l: Box, left: number, top: number, paper: Paper) => {
    const y0 = Math.round(l.y + l.h * 0.1), y1 = Math.round(l.y + l.h * 0.9);
    const empty = (x: number) => {
      for (let y = y0; y < y1; y++) if (far(whole, ((top + y) * W + left + x) * 4, paper(x, y)) > INK) return false;
      return true;
    };
    const gap = Math.round(l.h * 0.3);
    let a = l.x - 3, b = l.x + l.w + 3;
    while (left + a > 0 && empty(a)) a--;
    while (left + b < W - 1 && empty(b)) b++;
    return { before: Math.max(0, l.x - a - gap) / W, after: Math.max(0, b - l.x - l.w - gap) / W };
  };

  for (const block of blocks) {
    const texts = tidy(block.text);
    if (PICTURE.test(block.tag) || !texts.some(ours)) continue;
    const pad = 3, left = Math.max(0, Math.floor(block.box[0] * W) - pad), top = Math.max(0, Math.floor(block.box[1] * H) - pad);
    const w = Math.min(W, Math.ceil(block.box[2] * W) + pad) - left, h = Math.min(H, Math.ceil(block.box[3] * H) + pad) - top;
    if (POSTER.test(block.tag) || w < 8 || h < 8) { rest.push(...texts.filter(ours)); continue; }
    const area = pen.getImageData(left, top, w, h), px = area.data;

    const paper = paperOf(px, w, h) as Paper, dark = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (far(px, (y * w + x) * 4, paper(x, y)) > INK) dark[y * w + x] = 1;
    const ink = onlyLetters(dark, w, h) as Uint8Array;
    const lines = findLines(ink, w, h, texts.length) as Box[], shared = shareWords(texts, lines) as string[] | null;
    // Too much ink means there is a picture behind the words. Leave those alone.
    if (!shared || ink.reduce((n, x) => n + x, 0) > ink.length * 0.45) { rest.push(...texts.filter(ours)); continue; }

    const heights = lines.map((l) => l.h).sort((a, b) => a - b), usual = heights[heights.length >> 1];
    const centres = lines.map((l) => l.x + l.w / 2), spread = (v: number[]) => Math.max(...v) - Math.min(...v);
    const middle = lines.length > 1 ? spread(centres) < spread(lines.map((l) => l.x)) * 0.5
      : Math.abs(left + centres[0] - W / 2) < W * 0.02 && lines[0].w < W * 0.6;
    lines.forEach((l, i) => {
      if (!ours(shared[i])) return;
      const color = inkOf(px, ink, w, l, paper), clear = space(l, left, top, paper);
      rows.push({
        text: shared[i], x: (left + l.x) / W, y: (top + l.y) / H, w: l.w / W, h: l.h / H, size: (l.h > usual * 0.5 && l.h < usual * 1.5 ? usual : l.h) / W, // lines of one paragraph share a size
        room: 0, middle, color, ...clear,
      });
    });
    // When every line here is replaced, all of the block's ink goes. Otherwise only the lines that are.
    if (shared.every(ours)) wipe(px, ink, w, h, { x: 0, y: 0, w, h });
    else lines.forEach((l, i) => ours(shared[i]) && wipe(px, ink, w, h, l));
    pen.putImageData(area, left, top);
  }
  // Words in other letters may be longer. They can use the space up to the edge of the text on this page.
  const edge = Math.max(0, ...rows.map((r) => r.x + r.w)), start = Math.min(1, ...rows.map((r) => r.x));
  for (const r of rows) {
    const after = Math.min(r.after, Math.max(0, edge - r.x - r.w)), before = Math.min(r.before, Math.max(0, r.x - start));
    r.room = r.w + (r.middle ? 2 * Math.min(before, after) : after);
  }
  const clean = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.88));
  if (!clean) throw new Error("This page couldn't be drawn. Try again.");
  return { look: { rows: rows.map(({ before: _, after: __, ...r }) => r), rest, ratio: H / W }, clean };
}

// The colour a line is printed in: that of its strongest pixels, not of its soft edges.
function inkOf(px: Uint8ClampedArray, ink: Uint8Array, w: number, l: Box, paper: Paper) {
  const all: [number, number][] = [];
  for (let y = l.y; y < l.y + l.h; y++) for (let x = l.x; x < l.x + l.w; x++) if (ink[y * w + x]) {
    const p = (y * w + x) * 4;
    all.push([far(px, p, paper(x, y)), p]);
  }
  if (!all.length) return "inherit";
  const best = all.sort((a, b) => b[0] - a[0]).slice(0, Math.max(1, all.length >> 2));
  return `rgb(${[0, 1, 2].map((c) => Math.round(best.reduce((n, [, p]) => n + px[p + c], 0) / best.length)).join(" ")})`;
}

// Paints the ink over with the paper right around it.
function wipe(px: Uint8ClampedArray, ink: Uint8Array, w: number, h: number, l: Box) {
  const T = 24, R = 3;
  const near = (x: number, y: number) => { // the ink and its soft edge
    for (let b = Math.max(0, y - R); b <= Math.min(h - 1, y + R); b++) for (let a = Math.max(0, x - R); a <= Math.min(w - 1, x + R); a++) if (ink[b * w + a]) return true;
    return false;
  };
  for (let ty = Math.max(0, l.y - 3); ty < Math.min(h, l.y + l.h + 3); ty += T) for (let tx = Math.max(0, l.x - 3); tx < Math.min(w, l.x + l.w + 3); tx += T) {
    const paper = [0, 0, 0, 0], todo: number[] = [];
    for (let y = ty; y < Math.min(h, ty + T, l.y + l.h + 3); y++) for (let x = tx; x < Math.min(w, tx + T, l.x + l.w + 3); x++) {
      const p = (y * w + x) * 4;
      if (near(x, y)) todo.push(p);
      else { paper[0] += px[p]; paper[1] += px[p + 1]; paper[2] += px[p + 2]; paper[3]++; }
    }
    if (paper[3]) for (const p of todo) for (let c = 0; c < 3; c++) px[p + c] = paper[c] / paper[3];
  }
}
