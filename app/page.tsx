"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { shrink } from "@/lib/shrink";
import { record, type Recording } from "@/lib/record";
import { forgetBook, keep, kept, pagesIn, pictureOf } from "@/lib/book";
import { cleanPage, type Block, type Look } from "@/lib/replace";
import { BASE, LANG, canRead, carry } from "@/lib/engine.mjs";
import { LANGUAGES } from "@/lib/languages.mjs";
import { heardWords, readingParts } from "@/lib/listen.mjs";
import { knownLetters, learn } from "@/lib/memory.mjs";
import { MAX_TEXT, lesson, native, passage, sentences, spoken, wordsIn } from "@/lib/reading.mjs";
import { VOICES, voiceLabel } from "@/lib/voices.mjs";
import { Arrow, Book, Camera, Dhai, Face, Mic, Next, Play, Smile, Stop, Tick } from "./art";

type Code = keyof typeof LANGUAGES;
type Script = keyof typeof BASE;
type Syllable = { t: string; r: string; parts: string[] };
type Token = { w?: Syllable[]; p?: string };
type Lesson = { doc: Token[]; total: number };
// A first visit: "ask" is the one question about language, "try" is the line and the Swap button, null is everything.
type Guide = "ask" | "try" | null;
type Sentence = { from: number; to: number; text: string };
type Photo = { state: "busy" | "slow" | "failed" | "done"; text: string; id?: string };
type Book = { name: string; pages: number; at: number };
type Quiz = { words: boolean; list: Syllable[]; at: number; right: number; options: string[]; picked?: string };
type Reading = { state: "asking" | "recording" | "checking" | "done" | "failed"; text: string };
type Memory = Partial<Record<Code, Record<string, number>>>;
type Saved = { lang: Code; from: Script | "en"; own: string; at: number; voices: Partial<Record<Code, string>>; memory: Memory; guided?: boolean; given?: string[]; made?: boolean; head?: boolean; book?: Book | null };

const CODES = Object.keys(LANGUAGES) as Code[];
const SCRIPTS: Record<Script, string> = {
  deva: "Hindi", beng: "Bengali", guru: "Punjabi", gujr: "Gujarati", orya: "Odia",
  taml: "Tamil", telu: "Telugu", knda: "Kannada", mlym: "Malayalam",
};
const scriptOf = (lang: Code) => LANG[lang].s as Script;
// An empty sound. Playing it inside the first tap lets phones play the real sounds that load later.
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
const SAVED = "dhai-akhar"; // the name of our note in the browser's own storage
const SECONDS = 25;
const SAMPLE_MEANS = "Mother is calling. Come home. The rice is hot. Eat.";
const TRIES = 4; // swaps before a new visitor sees the other options
const study = (text: string, lang: Code) => lesson(text, lang) as Lesson;
const shuffle = <T,>(list: T[]) =>
  list.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

const plain = (text: string, lang: Code) => wordsIn(study(text, lang).doc).map(native).join(" ");
const queueOf = (all: Syllable[], known: Set<string>) => all.flatMap((y, i) => (canRead(y, known) ? [] : [i]));

export default function Home() {
  const [lang, setLang] = useState<Code>("te");
  const [from, setFrom] = useState<Script | "en">("en");
  const [own, setOwn] = useState("");
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const [step, setStep] = useState(0);
  const [guide, setGuide] = useState<Guide>("ask");
  const [heard, setHeard] = useState<number | null>(null);
  const [aloud, setAloud] = useState<Sentence | null>(null);
  const [voices, setVoices] = useState<Partial<Record<Code, string>>>({});
  const [status, setStatus] = useState("");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [score, setScore] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [spoke, setSpoke] = useState<Reading | null>(null);
  const [marks, setMarks] = useState<Record<number, boolean>>({});
  const [partAt, setPartAt] = useState(0);
  const [memory, setMemory] = useState<Memory>({});
  const [start, setStart] = useState<Set<string>>(() => new Set()); // letters that are real before the first swap. Normally none
  const [given, setGiven] = useState<string[]>([]); // letters met on earlier pages
  const [head, setHead] = useState(false); // did the person ask to start with the letters they know?
  const [made, setMade] = useState(false); // this line was written for the person, it isn't from their page
  const [book, setBook] = useState<Book | null>(null);
  const [look, setLook] = useState<Look | null>(null); // where the words go on the book page's picture
  const [picture, setPicture] = useState(""); // the book page itself
  const [plainText, setPlainText] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  const [meaning, setMeaning] = useState("");
  const [loaded, setLoaded] = useState(false);
  const mic = useRef<Recording | null>(null);
  const read = useRef(new Set<string>()); // sentences already shown on this visit, as plain words
  const wordLists = useRef(new Map<string, Promise<Syllable[][]>>());
  const sounds = useRef(new Map<string, Promise<string>>());
  const player = useRef<HTMLAudioElement | null>(null);
  const latest = useRef(0);
  const reading = useRef(0);
  const bookFile = useRef<Blob | null>(null);
  const forBook = useRef(false); // is the picture being read a page of the book, or a photo?
  const onRead = useRef<(text: string, blocks: Block[]) => void>(() => {}); // what to do with the text when a picture has been read
  const opened = useRef(0); // goes up each time a page is opened
  const box = useRef<HTMLTextAreaElement>(null);

  const { name, sample } = LANGUAGES[lang];
  const voice = voices[lang] ?? LANGUAGES[lang].voice;
  const { doc } = useMemo(() => study(own || sample, lang), [own, sample, lang]);
  const words = wordsIn(doc) as Syllable[][];
  const all = words.flat();
  // Letters the person knows are real from the start. The rest turn real one at a time, from left to right.
  const queue = queueOf(all, start);
  const waiting = new Set(queue.slice(step));
  const real = all.filter((_, i) => !waiting.has(i));
  // A line written for the person starts fully real, so its last letter isn't a new one.
  const newestAt = made && step === queue.length ? -1 : queue[step - 1] ?? -1;
  const newest: Syllable | undefined = all[newestAt];
  const parts = useMemo(() => readingParts(doc), [doc]) as { from: number; to: number }[];
  const part = parts[Math.min(partAt, parts.length - 1)];
  const known = knownLetters(memory[lang]) as Set<string>;
  const seen = (y: Syllable): string => (from === "en" ? y.r : carry(y, scriptOf(lang), from));

  // Carry on from the last visit. The note stays in this browser and is never sent anywhere.
  useEffect(() => {
    try {
      const last: Saved | null = JSON.parse(localStorage.getItem(SAVED) ?? "null");
      if (last && Object.hasOwn(LANGUAGES, last.lang)) {
        setLang(last.lang);
        setFrom(last.from);
        setOwn(last.own);
        setDraft(last.own);
        setVoices(last.voices);
        setMemory(last.memory);
        setGuide(last.guided ? "try" : null);
        open(last.own || LANGUAGES[last.lang].sample, last.lang, last.at, last.memory, last.given, !!last.head);
        setHead(!!last.head);
        setMade(!!last.made);
        setBook(last.book ?? null);
        if (last.book && !last.made) {
          const { at } = last.book;
          Promise.all([kept<{ text: string; look: Look }>(`look ${at}`), kept<Blob>(`sheet ${at}`)]).then(([saved, sheet]) => {
            if (saved?.text !== last.own || !sheet) return setPhoto({ state: "failed", text: `Page ${at} hasn't been read yet.` });
            showPicture(sheet);
            setLook(saved.look);
          });
        }
      }
    } catch {} // blocked or damaged: start fresh
    delete document.documentElement.dataset.back;
    setLoaded(true);
  }, []);
  const at = step ? queue[step - 1] + 1 : 0;
  useEffect(() => {
    if (!loaded || guide === "ask") return;
    try {
      localStorage.setItem(SAVED, JSON.stringify({ lang, from, own, at, voices, memory, guided: guide === "try", given, made, head, book } satisfies Saved));
    } catch {}
  }, [loaded, guide, lang, from, own, at, voices, memory, given, made, head, book]);

  // Show a page with its first `at` letters real. Every page starts in letters the person can already read,
  // unless they asked to begin with the ones they know.
  function open(text: string, language: Code, at: number, mind = memory, given: string[] = [], withKnown = head) {
    const letters = withKnown ? new Set([...(knownLetters(mind[language]) as Set<string>), ...given]) : new Set<string>();
    opened.current++;
    for (const s of sentences(study(text, language).doc) as Sentence[]) read.current.add(plain(s.text, language));
    setGiven(given);
    setMade(false);
    setMeaning("");
    const page = (wordsIn(study(text, language).doc) as Syllable[][]).flat();
    setStart(letters);
    setMarks({});
    setPartAt(0);
    go(queueOf(page, letters).filter((i) => i < at).length);
  }

  function remember(letters: string[], right: boolean) {
    setMemory((m) => ({ ...m, [lang]: learn(m[lang] ?? {}, letters, right) }));
  }

  function startAgain() {
    if (!confirm(`Forget the ${known.size} ${name} letters you know?`)) return;
    const next = { ...memory, [lang]: {} };
    hush();
    setMemory(next);
    open(own || sample, lang, 0, next);
  }

  function hush() {
    latest.current++;
    mic.current?.cancel();
    setSpoke(null);
    player.current?.pause();
    setHeard(null);
    setAloud(null);
    setStatus("");
  }

  // Move to a letter. A sound that is playing carries on.
  function go(to: number, follow = false) {
    setQuiz(null);
    setScore("");
    setStep(to);
    if (to >= TRIES) setGuide((g) => (g === "try" ? null : g));
    setSpoke((s) => (s?.state === "done" || s?.state === "failed" ? null : s)); // the result has been read
    if (follow) requestAnimationFrame(() => document.querySelector(".line .new")?.scrollIntoView({ block: "nearest" }));
  }

  function speakLanguage(next: Code) {
    hush();
    setLang(next);
    if (from === scriptOf(next)) setFrom("en");
    setOwn("");
    setDraft("");
    setNote("");
    forgetPhoto();
    closeBook();
    open(LANGUAGES[next].sample, next, 0);
  }

  function readOwn() {
    const text = draft.trim();
    if (!wordsIn(study(text, lang).doc).length) {
      setNote(`There are no ${name} letters in that. Paste text in ${name} script, or change the language at the top.`);
      return;
    }
    setNote("");
    setPhoto(null);
    hush();
    setOwn(text);
    if (book && look) { // a corrected page stays corrected, and in place if it still has the same lines
      const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
      const fits = lines.length === look.rows.length + look.rest.length;
      const next = fits ? { ...look, rows: look.rows.map((r, i) => ({ ...r, text: lines[i] })), rest: lines.slice(look.rows.length) } : null;
      setLook(next);
      if (next) keep(`look ${book.at}`, { text: lines.join("\n"), look: next });
    }
    open(text, lang, 0, memory, book ? given : []);
    scrollTo(0, 0);
  }

  function forgetPhoto() {
    reading.current++;
    setPhoto(null);
  }

  function choose(file: File) {
    if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) return openBook(file);
    onRead.current = (text) => {
      closeBook();
      setDraft(text);
      setNote("");
      setPhoto({ state: "done", text: "Compare this with your page and fix any wrong words. Then press “Read this page”." });
      box.current?.focus();
    };
    forBook.current = false;
    readPicture(() => shrink(file));
  }

  async function openBook(file: File) {
    const turn = ++reading.current;
    setPhoto({ state: "busy", text: "Opening the book…" });
    try {
      const pages = await pagesIn(file);
      if (turn !== reading.current) return;
      await forgetBook();
      bookFile.current = file;
      keep("file", file);
      const next = { name: file.name.replace(/\.pdf$/i, ""), pages, at: 1 };
      turnTo(1, next);
      scrollTo(0, 0);
    } catch (e) {
      if (turn === reading.current) setPhoto({ state: "failed", text: (e as Error).message });
    }
  }

  // Go to a page of the book. Only then is it read, and only once. Letters met on earlier pages are remembered.
  async function turnTo(page: number, which = book) {
    if (!which || !(page >= 1 && page <= which.pages)) return;
    hush();
    const turn = ++reading.current, letters = [...met];
    setBook({ ...which, at: page });
    setLook(null);
    const show = (text: string, look: Look | null, sheet?: Blob) => {
      setPhoto(null);
      setOwn(text);
      setDraft(text);
      setNote("");
      if (sheet) showPicture(sheet);
      setLook(look);
      open(text, lang, 0, memory, letters);
    };
    const [saved, sheet] = await Promise.all([kept<{ text: string; look: Look }>(`look ${page}`), kept<Blob>(`sheet ${page}`)]);
    if (turn !== reading.current) return;
    if (saved && sheet) return show(saved.text, saved.look, sheet);
    showPicture(null);
    let original: Blob;
    onRead.current = async (_, blocks) => {
      const now = reading.current;
      try {
        const { look, clean } = await cleanPage(original, blocks, lang);
        if (now !== reading.current) return;
        const text = [...look.rows.map((r) => r.text), ...look.rest].join("\n");
        keep(`look ${page}`, { text, look });
        keep(`sheet ${page}`, clean);
        show(text, look, clean);
      } catch (e) {
        if (now === reading.current) setPhoto({ state: "failed", text: (e as Error).message });
      }
    };
    forBook.current = true;
    readPicture(async () => {
      bookFile.current ??= (await kept<Blob>("file")) ?? null;
      if (!bookFile.current) throw new Error("The book is no longer in this browser. Open the PDF again.");
      original = await pictureOf(bookFile.current, page);
      showPicture(original); // the real page is there at once, and its words change when they have been read
      return original;
    });
  }

  function showPicture(sheet: Blob | null) {
    setPicture((old) => {
      if (old) URL.revokeObjectURL(old);
      return sheet ? URL.createObjectURL(sheet) : "";
    });
  }

  function closeBook() {
    if (!book) return;
    setLook(null);
    showPicture(null);
    bookFile.current = null;
    setBook(null);
    forgetBook();
  }

  // Send a picture of a page to be read. onRead gets the text.
  async function readPicture(picture: () => Promise<Blob>) {
    const turn = ++reading.current;
    const show = (p: Photo) => turn === reading.current && setPhoto(p);
    show({ state: "busy", text: "Getting the page ready…" });
    try {
      const form = new FormData();
      form.set("photo", await picture(), "page.jpg");
      form.set("lang", lang);
      if (turn !== reading.current) return;
      show({ state: "busy", text: "Sending the page…" });
      const res = await fetch("/api/page", { method: "POST", body: form }).catch(() => {
        throw new Error("You seem to be offline. Try again when you're back.");
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.id) throw new Error(data?.error ?? "The photo couldn't be sent. Try again.");
      await waitForPage(data.id, turn);
    } catch (e) {
      show({ state: "failed", text: (e as Error).message });
    }
  }

  // Ask every few seconds. A dropped connection is retried, because the page is already being read.
  async function waitForPage(id: string, turn = ++reading.current) {
    const started = Date.now();
    while (turn === reading.current) {
      const seconds = Math.round((Date.now() - started) / 1000);
      if (seconds > 90) return setPhoto({ state: "slow", id, text: "This page is taking longer than usual." });
      setPhoto({ state: "busy", text: `Reading the page… ${seconds} seconds` });
      await new Promise((done) => setTimeout(done, 2500));
      const res = await fetch(`/api/page/${id}?lang=${lang}`).catch(() => null);
      const data = await res?.json().catch(() => null);
      if (turn !== reading.current) return;
      if (data?.state === "failed") return setPhoto({ state: "failed", text: data.error });
      if (data?.state === "done") {
        return onRead.current(data.text, data.blocks);
      }
      if (data?.state === "empty") {
        if (!forBook.current) return setPhoto({ state: "failed", text: data.error });
        return setPhoto({ state: "done", text: `There is no ${name} to read on this page.` });
      }
    }
  }

  // The sample's sounds in the first voice are saved with the site, so they need no Sarvam call.
  async function saved(text: string) {
    if (own || voice !== LANGUAGES[lang].voice) return null;
    const key = `saved:${lang}`;
    let file = sounds.current.get(key);
    if (!file) {
      file = fetch(`/audio/${lang}.json`).then((r) => (r.ok ? r.text() : "{}"), () => "{}");
      sounds.current.set(key, file);
    }
    const audio = JSON.parse(await file)[text];
    return audio ? `data:audio/mpeg;base64,${audio}` : null;
  }

  // Each word or sentence is fetched once per visit. A failed one is forgotten, so trying again works.
  function load(text: string) {
    const key = `${voice}:${lang}:${text}`;
    let sound = sounds.current.get(key);
    if (!sound) {
      sound = (async () => {
        const ready = await saved(text);
        if (ready) return ready;
        const res = await fetch("/api/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang, text, voice }),
        }).catch(() => {
          throw new Error("You seem to be offline. Try again when you're back.");
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error ?? "The sound didn't load. Try again.");
        }
        return URL.createObjectURL(await res.blob());
      })();
      sounds.current.set(key, sound);
      sound.catch(() => sounds.current.delete(key));
    }
    return sound;
  }

  // Get the player ready inside the tap. A recording can't go on while we make a sound.
  function begin() {
    mic.current?.cancel();
    setSpoke((s) => (s?.state === "done" || s?.state === "failed" ? s : null));
    if (!player.current) {
      player.current = new Audio(SILENCE);
      player.current.play().catch(() => {});
    } else player.current.pause();
    return player.current;
  }

  async function hear(index: number) {
    const turn = ++latest.current;
    const say = (text: string) => turn === latest.current && setStatus(text);
    const audio = begin();
    setAloud(null);
    setHeard(index);
    say("Loading the sound…");
    try {
      const url = await load(native(words[index]));
      if (turn !== latest.current) return;
      audio.src = url;
    } catch (e) {
      return say((e as Error).message);
    }
    await audio.play().then(() => say(""), () => say("Tap the word once more to hear it."));
  }

  // Say something that is not on the page, such as a word from the check.
  async function say(text: string) {
    const turn = ++latest.current;
    const audio = begin();
    setHeard(null);
    setAloud(null);
    setStatus("");
    try {
      audio.src = await load(text);
      if (turn === latest.current) await audio.play();
    } catch (e) {
      if (turn === latest.current) setStatus((e as Error).message);
    }
  }

  // Read the whole page aloud, one sentence after another. The next one loads while this one plays.
  async function playAll() {
    if (aloud) return hush();
    const turn = ++latest.current;
    const audio = begin();
    const parts = sentences(doc) as Sentence[];
    setHeard(null);
    setStatus("Loading the sound…");
    for (const [i, part] of parts.entries()) {
      setAloud(part);
      requestAnimationFrame(() => document.querySelector(".aloud")?.scrollIntoView({ block: "nearest" }));
      try {
        const url = await load(part.text);
        if (turn !== latest.current) return;
        if (parts[i + 1]) load(parts[i + 1].text).catch(() => {});
        audio.src = url;
        const over = new Promise<boolean>((done) => {
          audio.onended = () => done(true);
          audio.onerror = () => done(false);
          audio.onpause = () => audio.ended || done(false);
        });
        await audio.play().catch(() => {
          throw new Error("Press Play all once more to hear it.");
        });
        if (turn !== latest.current) return;
        setStatus("");
        if (!(await over)) break;
      } catch (e) {
        if (turn !== latest.current) return;
        setAloud(null);
        return setStatus((e as Error).message);
      }
      if (turn !== latest.current) return;
    }
    if (turn === latest.current) hush();
  }

  const busy = spoke?.state === "asking" || spoke?.state === "recording" || spoke?.state === "checking";
  const again = spoke?.state === "done" && words.slice(part.from, part.to).some((_, i) => !marks[part.from + i]);
  const more = partAt + 1 < parts.length;

  // The person reads one part of the page, and we mark the words the speech model heard.
  async function readAloud(which = partAt) {
    if (mic.current) return mic.current.stop();
    if (busy) return;
    hush();
    const turn = latest.current, { from: first, to: last } = parts[which];
    const show = (state: Reading["state"], text: string) => turn === latest.current && setSpoke({ state, text });
    setPartAt(which);
    setMarks((m) => Object.fromEntries(Object.entries(m).filter(([i]) => which && (+i < first || +i >= last))));
    show("asking", "Allow the microphone if your browser asks. Your voice goes to Sarvam to be checked. We don't keep it.");
    requestAnimationFrame(() => document.querySelector(".aloud")?.scrollIntoView({ block: "nearest" }));
    try {
      const recording = await record(SECONDS, (left) => show("recording", `${left}`));
      if (turn !== latest.current) return recording.cancel();
      mic.current = recording;
      const sound = await recording.sound;
      mic.current = null;
      if (!sound || turn !== latest.current) return;
      if (sound.silent) throw new Error("We couldn't hear anything. Hold the phone closer and try again.");
      show("checking", "Checking your reading…");
      const form = new FormData();
      form.set("sound", new File([sound.file], "reading", { type: sound.file.type }));
      form.set("lang", lang);
      const res = await fetch("/api/listen", { method: "POST", body: form }).catch(() => {
        throw new Error("You seem to be offline. Try again when you're back.");
      });
      const data = await res.json().catch(() => null);
      if (turn !== latest.current) return;
      if (!res.ok || !data) throw new Error(data?.error ?? "Your reading couldn't be checked. Try again.");
      if (!data.heard.trim()) throw new Error("We couldn't make out any words. Find a quieter place and try again.");
      const ok = heardWords(words.slice(first, last), data.heard, lang) as boolean[];
      setMarks((m) => ({ ...m, ...Object.fromEntries(ok.map((x, i) => [first + i, x])) }));
      // Letters that were real, in words that were read, are letters this person knows.
      let count = words.slice(0, first).flat().length;
      const learned = words.slice(first, last).flatMap((w, i) => w.flatMap((y) => (!waiting.has(count++) && ok[i] ? y.parts : [])));
      if (learned.length) remember(learned, true);
      const right = ok.filter(Boolean).length;
      show("done", right === ok.length ? `You read all ${right} words.`
        : `You read ${right} of ${ok.length} words. Tap one with a wavy line to hear it, then try again.`);
    } catch (e) {
      mic.current = null;
      show("failed", (e as Error).message);
    }
  }

  const choices = [...new Map(real.map((y) => [y.r, y])).values()];
  const ask = (words: boolean, list: Syllable[], at: number, right: number, sounds: string[]): Quiz => {
    const answer = list[at].r;
    // For words, the other answers are the ones that sound closest.
    const unlike = (r: string) => Math.abs(r.length - answer.length) * 2 + [...r].filter((c, i) => c !== answer[i]).length;
    const others = [...new Set(sounds)].filter((r) => r !== answer).sort((x, y) => (words ? unlike(x) - unlike(y) : 0));
    return { words, list, at, right, options: shuffle([answer, ...shuffle(words ? others.slice(0, 6) : others).slice(0, 3)]) };
  };
  const pool = useRef<string[]>([]); // the sounds that wrong answers are picked from

  function startQuiz() {
    hush();
    if (choices.length < 4) return setScore("Swap in a few more letters first. The check needs at least four.");
    setScore("");
    pool.current = choices.map((y) => y.r);
    setQuiz(ask(false, shuffle(choices).slice(0, 5), 0, 0, pool.current));
  }

  const met = new Set([...known, ...given, ...real.flatMap((y) => y.parts)]); // every letter the person has seen for real

  // Common words, and the ones among them that use only letters the person has met and are not on this page.
  async function readable() {
    let list = wordLists.current.get(lang);
    if (!list) {
      list = fetch(`/words/${lang}.json`).then((r) => r.json()).then((all: string[]) => all.flatMap((w) => wordsIn(study(w, lang).doc) as Syllable[][]));
      wordLists.current.set(lang, list);
      list.catch(() => wordLists.current.delete(lang));
    }
    const all = (await list).map((w) => ({ t: native(w), r: spoken(w), parts: w.flatMap((y) => y.parts) }));
    const here = new Set(words.map(native));
    return { all, ready: all.filter((w) => canRead(w, met) && !here.has(w.t)) };
  }

  // Common words that are not on this page, made only of letters the person has met.
  async function startWords() {
    hush();
    setScore("Finding words…");
    try {
      const { all, ready } = await readable();
      if (ready.length < 3) return setScore("There aren't enough letters for new words yet. Swap in more of the page first.");
      setScore("");
      pool.current = all.map((w) => w.r);
      setQuiz(ask(true, shuffle(ready).slice(0, 5), 0, 0, pool.current));
    } catch {
      setScore("The words didn't load. Check your connection and try again.");
    }
  }

  // A line nobody has seen before, made only of letters the person has met. Every letter is checked here.
  async function newLine() {
    hush();
    const turn = latest.current;
    setQuiz(null);
    setScore("Writing a line…");
    try {
      const { ready } = await readable();
      const readableWords = [...new Set([...ready.map((w) => w.t), ...words.filter((w) => w.every((y) => canRead(y, met))).map(native)])];
      if (readableWords.length < 6) return setScore("There aren't enough letters for a new line yet. Swap in more of the page first.");
      let text: string | undefined;
      // Now and then every good line is one the person has already read, so ask up to three times.
      for (let tries = 0; !text && tries < 3; tries++) {
        const res = await fetch("/api/line", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang, words: shuffle(readableWords).slice(0, 60) }),
        });
        const data = await res.json().catch(() => null);
        if (turn !== latest.current) return;
        if (!res.ok || !data) throw new Error(data?.error);
        text = (data.lines as string[]).find((l) => !read.current.has(plain(l, lang)) && (wordsIn(study(l, lang).doc) as Syllable[][]).flat().every((y) => canRead(y, met)));
      }
      if (!text) return setScore("No good line came out this time. Try once more.");
      setOwn(text);
      open(text, lang, Infinity, memory, [...met], false); // every letter real, and Back brings the sounds in
      setMade(true);
      setLook(null);
      scrollTo(0, 0);
    } catch (e) {
      if (turn === latest.current) setScore((e as Error).message || "A new line couldn't be written. Check your connection and try again.");
    }
  }

  async function explain() {
    if (!own) return setMeaning(SAMPLE_MEANS);
    const text = passage(doc), page = opened.current;
    setMeaning("Finding the meaning…");
    const res = await fetch("/api/meaning", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lang, text }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (page !== opened.current) return; // another page was opened while we waited
    setMeaning(data?.meaning ?? data?.error ?? "The meaning didn't load. Check your connection and try again.");
  }

  function pick(q: Quiz, picked: string) {
    const { r, parts } = q.list[q.at], right = picked === r;
    setQuiz({ ...q, picked, right: q.right + +right });
    // One wrong word doesn't say which letter was hard, so only single letters count as a miss.
    if (right || !q.words) remember(parts, right);
  }

  function nextQuestion(q: Quiz) {
    if (q.at + 1 < q.list.length) return setQuiz(ask(q.words, q.list, q.at + 1, q.right, pool.current));
    setQuiz(null);
    setScore(q.words
      ? `You read ${q.right} of ${q.list.length} words that weren't on the page.`
      : `${q.right} of ${q.list.length} right.${q.right < q.list.length ? " Go back over the page and try again." : ""}`);
  }

  let index = 0, count = 0;
  const line: { word?: number; first: number; tail: string; end?: boolean }[] = [];
  for (const d of doc) {
    if (d.w) {
      line.push({ word: index++, first: count, tail: "" });
      count += d.w.length;
    } else if (d.p === "\n" && line.length) line[line.length - 1].end = true;
    else if (!d.p!.trim()) continue;
    else if (line.length) line[line.length - 1].tail += d.p;
    else line.push({ first: 0, tail: d.p! });
  }
  // The same words again, but line by line as printed, for the picture of a book page.
  type Bit = { word?: number; first: number; p?: string };
  const printed: Bit[][] = [[]];
  let nth = 0, before = 0;
  for (const d of doc) {
    if (d.w) {
      printed.at(-1)!.push({ word: nth++, first: before });
      before += d.w.length;
    } else if (d.p === "\n") printed.push([]);
    else printed.at(-1)!.push({ first: 0, p: d.p });
  }
  const onPage = !!book && !!look && !!picture && !made && !photo && printed.length >= look.rows.length;
  const inPlace = onPage && !plainText;
  const wordsPlaced = onPage ? printed.slice(0, look.rows.length).flat().filter((b) => b.word !== undefined).length : 0;
  // Squeeze a line that is wider than the space it had.
  useLayoutEffect(() => {
    if (!inPlace) return;
    const fit = () => page.current?.querySelectorAll<HTMLElement>(".row").forEach((el) => {
      const inner = el.firstElementChild as HTMLElement, room = el.clientWidth;
      inner.style.transform = "none";
      const ratio = Math.min(1, room / inner.offsetWidth);
      inner.style.transform = ratio < 1 ? `scaleX(${ratio})` : "none";
    });
    fit();
    document.fonts.ready.then(fit);
  }, [inPlace, look, step, from, start]);

  const wordButton = (word: number, first: number) => (
    <button aria-pressed={heard === word} className={marks[word] === undefined ? "" : marks[word] ? "got" : "again"}
      aria-label={`Hear ${spoken(words[word])}${marks[word] === undefined ? "" : marks[word] ? ", read" : ", try again"}`} onClick={() => hear(word)}>
      {words[word].map((y, k) =>
        !waiting.has(first + k)
          ? <b key={k} lang={lang} className={first + k === newestAt ? "new" : ""}>{y.t}</b>
          : <i key={k} className={from === "en" ? "" : "script"}>{seen(y)}</i>,
      )}
    </button>
  );

  // Letters from earlier pages, and how many of them are on this one.
  const learned = new Set([...known, ...given]), familiar = all.filter((y) => canRead(y, learned)).length;
  function toggleHead() {
    setHead(!head);
    setStart(head ? new Set() : learned);
    go(0);
  }

  const long = words.length > 25;
  const marked = aloud ?? (busy && parts.length > 1 ? part : null); // the words being played or read right now
  const inside = (word: number) => !!marked && word >= marked.from && word < marked.to;
  const others = (Object.keys(VOICES) as (keyof typeof VOICES)[]).filter((l) => l !== lang);
  const group = (label: string, ids: string[]) => ids.length > 0 && (
    <optgroup key={label} label={label}>
      {ids.map((id) => <option key={id} value={id}>{voiceLabel(id)}</option>)}
    </optgroup>
  );

  const title = (
    <>
      <h1><Dhai /><span className="sr" lang="hi">ढाई</span> AKHAR</h1>
      <p className="tag">Read the language you already speak</p>
    </>
  );

  if (guide === "ask") {
    return (
      <main>
        <section className="sheet welcome">
          <header>{title}</header>
          <h2>Which language do you speak?</h2>
          <p>Pick one you understand, even if you can't read its letters.</p>
          <div className="langs">
            {CODES.map((l) => <button key={l} className="act" onClick={() => { setGuide("try"); speakLanguage(l); scrollTo(0, 0); }}>{LANGUAGES[l].name}</button>)}
          </div>
        </section>
      </main>
    );
  }

  return (
    <main>
      <section className={book ? "sheet read reading" : "sheet read"} id="read">
        <nav aria-label="On this page">
          <Smile />
          {guide ? <button className="link cta" onClick={() => setGuide(null)}>Show everything</button> : (
            <>
              <a className="on" href="#read"><Book />Read</a>
              <a href="#own"><Camera />Your page</a>
              <a href="#check"><Tick />Check</a>
              <a className="cta" href="#own"><Camera />Use your own page or book</a>
            </>
          )}
        </nav>

        <header>
          {title}
          {!guide && <><div className="note speak">
            <label htmlFor="lang">I speak</label>
            <select id="lang" value={lang} onChange={(e) => speakLanguage(e.target.value as Code)}>
              {CODES.map((l) => <option key={l} value={l}>{LANGUAGES[l].name}</option>)}
            </select>
            <Arrow />
          </div>
          <div className="note know">
            <label htmlFor="from">I can read</label>
            <select id="from" value={from} onChange={(e) => setFrom(e.target.value as Script | "en")}>
              <option value="en">English letters</option>
              {(Object.keys(SCRIPTS) as Script[]).filter((s) => s !== scriptOf(lang)).map((s) => (
                <option key={s} value={s}>{SCRIPTS[s]} letters</option>
              ))}
            </select>
            <Arrow />
          </div></>}
        </header>

        {book && (
          <div className="book">
            <p><Book /> {book.name}</p>
            <button className="link" onClick={() => { hush(); forgetPhoto(); closeBook(); setOwn(""); setDraft(""); open(sample, lang, 0); }}>Close book</button>
            <div>
              <button className="plain before" aria-label="Page before" disabled={book.at === 1} onClick={() => turnTo(book.at - 1)}><Next /></button>
              <label>Page <input type="number" key={book.at} inputMode="numeric" min={1} max={book.pages} defaultValue={book.at}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                onBlur={(e) => { if (+e.target.value !== book.at) turnTo(Math.min(book.pages, Math.max(1, Math.round(+e.target.value) || 1))); }} /> of {book.pages}</label>
              <button className="act" aria-label="Next page" disabled={book.at === book.pages} onClick={() => turnTo(book.at + 1)}><Next /></button>
            </div>
          </div>
        )}

        {book && photo ? (
          <div className="turning" aria-live="polite">
            <p>{photo.text}</p>
            {photo.state === "failed" && <button className="act" onClick={() => turnTo(book.at)}>Read this page</button>}
            {photo.state === "slow" && <button className="act" onClick={() => waitForPage(photo.id!)}>Keep waiting</button>}
            {picture && <img src={picture} alt={`Page ${book.at} of ${book.name}`} />}
          </div>
        ) : <><div className="desk">
          <div className={aloud || spoke ? "listen on" : "listen"}>
            <div className="buttons">
            <button className="play" onClick={playAll}>
              <span>{aloud ? <Stop /> : <Play />}</span>{aloud ? "Stop" : "Play all"}
            </button>
            {!guide && <button className={spoke?.state === "recording" ? "play live" : "play"} disabled={spoke?.state === "asking" || spoke?.state === "checking"}
              onClick={() => readAloud(spoke?.state === "done" && !again ? (more ? partAt + 1 : 0) : partAt)}>
              <span>{spoke?.state === "recording" ? <Stop /> : <Mic />}</span>
              {spoke?.state === "recording" ? "Done" : spoke?.state === "checking" ? "Checking" : again ? "Try again" : spoke?.state === "done" && more ? "Next part" : "Read aloud"}
            </button>}
            </div>
            {!guide && <><div className="said" aria-live="polite">
              {spoke?.state === "recording" ? <p>Read {parts.length > 1 ? "the marked part" : "the page"} out loud, then press Done. {spoke.text} seconds left.</p>
                : <p>{spoke?.text ?? "Your voice goes to Sarvam to be checked. We don't keep it."}</p>}
              {again && more && <button className="plain" onClick={() => readAloud(partAt + 1)}>Skip to the next part</button>}
            </div>
            <div className="voice">
              <label htmlFor="voice">Voice</label>
              <select id="voice" value={voice} onChange={(e) => { hush(); setVoices({ ...voices, [lang]: e.target.value }); }}>
                {group(`${name}, narration`, VOICES[lang].narration)}
                {group(`${name}, conversation`, VOICES[lang].conversation)}
                {others.map((l) => group(
                  `${l === "en" ? "English" : l === "enhi" ? "Hindi and English" : LANGUAGES[l].name} voices, may have an accent`,
                  [...VOICES[l].narration, ...VOICES[l].conversation],
                ))}
              </select>
            </div></>}
          </div>

          <div className="text">
            {onPage && (
              <p className="views">
                <button className="link" onClick={() => setPlainText(!plainText)}>{plainText ? "Show the page" : "Show only the words, bigger"}</button>
              </p>
            )}
            {inPlace && (
              <div className="paper line" ref={page} style={{ aspectRatio: `1 / ${look.ratio}` }}>
                <img src={picture} alt={`Page ${book.at} of ${book.name}`} />
                {look.rows.map((r, i) => (
                  <div key={i} className={r.middle ? "row middle" : "row"} style={{
                    left: `${(r.middle ? r.x + r.w / 2 - r.room / 2 : r.x) * 100}%`, width: `${r.room * 100}%`, top: `${r.y * 100}%`, height: `${r.h * 100}%`,
                    fontSize: `${r.size * 92}cqw`, color: r.color,
                  }}>
                    <span>{printed[i].map((bit, k) => bit.word === undefined ? <span key={k}>{bit.p}</span>
                      : <span key={k} className={inside(bit.word) ? "aloud" : ""}>{wordButton(bit.word, bit.first)}</span>)}</span>
                  </div>
                ))}
              </div>
            )}
            {inPlace && look.rest.length > 0 && <p className="views">{look.rows.length ? "Some words sit on a picture, so they are listed here:" : "These words are spread over a picture, so they are listed here:"}</p>}
            {(!inPlace || look.rest.length > 0) && <p className={long || inPlace ? "line long" : "line"}>
              {line.filter((l) => !inPlace || (l.word ?? 0) >= wordsPlaced).map(({ word, first, tail, end }, i) => (
                <span key={i}>
                  <span className={word !== undefined && inside(word) ? "keep aloud" : "keep"}>
                    {word !== undefined && wordButton(word, first)}
                    {tail}
                  </span>{" "}
                  {end && <br />}
                </span>
              ))}
            </p>}
            <p className="hint" aria-live="polite">
              {heard !== null ? (
                <><strong>{spoken(words[heard])}</strong> <b lang={lang}>{native(words[heard])}</b> {status}</>
              ) : status || (!guide ? <>{inPlace ? <>Thin letters show how it sounds. <b>Bold</b> ones are real.</> : <><i>Thin red</i> is how it sounds. <b>Bold blue</b> is the real letter.</>} Tap any word to hear it.</>
                : !newest ? <>This is {name}, in letters you can already read. Say it out loud, then press <b>Swap next letter</b>.</>
                : <><b lang={lang}>{newest.t}</b> is the real letter for “{newest.r}”. The words haven't changed. Swap another.</>)}
            </p>
            {!guide && !made && step === 0 && familiar > 0 && (
              <p className="means"><button className="link" onClick={toggleHead}>{head ? `Start in all ${from === "en" ? "English" : SCRIPTS[from]} letters` : "Start with the letters I already know"}</button></p>
            )}
            {!guide && (meaning
              ? <p className="means" aria-live="polite">{meaning}</p>
              : <p className="means"><button className="link" onClick={explain}>What does it mean?</button></p>)}
            {!waiting.size && (
              <div className="done" aria-live="polite">
                <p>{made ? "A new line, using only letters you have met. Can you read it aloud? If you get stuck, press Back." : `That's the whole ${own ? "page" : "line"} in real ${name} letters.`}</p>
                {book && made && <button className="act" onClick={() => turnTo(book.at)}><Book />Back to page {book.at}</button>}
                {book && !made && book.at < book.pages && <button className="act" onClick={() => turnTo(book.at + 1)}><Book />Next page</button>}
                <button className="act" onClick={newLine}><Book />{made ? "Another new line" : "Give me a new line"}</button>
                {!book && <a className="act" href="#own"><Camera />Try a page of your own</a>}
                <p className="small">{score && !quiz ? score : made ? "Sarvam 105B wrote this line, so it may sound a little odd." : ""}</p>
              </div>
            )}
          </div>

          {(!guide || newest) && <div className="snap" aria-live="polite">
            {quiz ? <p>Can you read it now?</p> : !newest ? <p>{!waiting.size ? "You have met every letter on this page." : real.length ? "The bold letters are ones you know. Swap in the next one." : "No real letters yet. Read the page aloud first."}</p> : (
              <><b lang={lang}>{newest.t}</b><i>{newest.r}</i>{from !== "en" && <small>{seen(newest)}</small>}</>
            )}
          </div>}
        </div>

        <div className={guide ? "bar only" : "bar"}>
          {(!guide || newest) && <span className="mini" aria-hidden="true">
            {newest && !quiz ? <><b lang={lang}>{newest.t}</b><i>{newest.r}</i></> : "No new letter"}
          </span>}
          <button className="next" disabled={step === queue.length} onClick={() => go(step + 1, true)}><span><Next /></span>Swap next letter</button>
          {!guide && <><button className="back" disabled={step === 0} onClick={() => go(step - 1, true)}>Back</button>
          <input type="range" min={0} max={queue.length} value={step} aria-label="Real letters, from left to right" onChange={(e) => go(+e.target.value)} />
          <p className="tag">{!waiting.size ? "All real" : `${real.length} of ${all.length} letters`}</p></>}
        </div></>}
      </section>

      {!guide && <><section className="sheet own" id="own">
        <h2>Your own page</h2>
        <div className="card">
          <p>Read a printed {name} page, or a whole book saved as a PDF.</p>
          <label className="act photo snapit" aria-disabled={photo?.state === "busy"}>
            <Camera />Take a photo
            <input type="file" accept="image/*" capture="environment" disabled={photo?.state === "busy"} onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) choose(file);
            }} />
          </label>
          <label className="act photo" aria-disabled={photo?.state === "busy"}>
            <Book />Choose a photo or PDF
            <input type="file" accept="image/*,application/pdf" disabled={photo?.state === "busy"} onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) choose(file);
            }} />
          </label>
          {!book && photo?.state === "busy" && <button className="plain" onClick={forgetPhoto}>Cancel</button>}
          {!book && photo?.state === "slow" && <button className="plain" onClick={() => waitForPage(photo.id!)}>Keep waiting</button>}
          <p className="small" aria-live="polite">
            {(!book && photo?.text) || "Your photo, or the book page you turn to, goes to Sarvam to be read. We don't keep a copy, and the book itself stays on your device. Words you play or ask the meaning of are sent too."}
          </p>
        </div>
        <label htmlFor="text">Or paste {name} text here</label>
        <textarea ref={box} id="text" lang={lang} maxLength={MAX_TEXT} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className="act" onClick={readOwn}>Read this page</button>
        {own && (
          <button className="plain" onClick={() => { hush(); closeBook(); setOwn(""); setDraft(""); setNote(""); open(sample, lang, 0); }}>
            Use the sample again
          </button>
        )}
        <p className="small" aria-live="polite">
          {note || (own ? "Spellings in English letters are approximate." : "A native speaker hasn't checked the samples yet, and spellings in English letters are approximate.")}
        </p>
      </section>

      <section className="sheet check" id="check">
        <h2>Can you read it now?</h2>
        {quiz ? (
          <>
            <p>{quiz.at + 1} of {quiz.list.length}. How does this sound?</p>
            <div className={quiz.words ? "ask word" : "ask"} lang={lang}>{quiz.list[quiz.at].t}</div>
            <div className="options">
              {quiz.options.map((r) => {
                const answer = quiz.list[quiz.at].r;
                const mark = !quiz.picked ? "" : r === answer ? "ok" : r === quiz.picked ? "no" : "";
                return (
                  <button key={r} className={mark} disabled={!!quiz.picked}
                    onClick={() => pick(quiz, r)}>
                    {r}
                  </button>
                );
              })}
            </div>
            <p aria-live="polite" className="answer">
              {quiz.picked && <Face sad={quiz.picked !== quiz.list[quiz.at].r} />}
              {quiz.picked && (quiz.picked === quiz.list[quiz.at].r ? "Yes." : `This one is “${quiz.list[quiz.at].r}”.`)}
            </p>
            {quiz.picked && (
              <div>
                <button className="act" onClick={() => nextQuestion(quiz)}>
                  {quiz.at + 1 < quiz.list.length ? "Next one" : "See my score"}
                </button>
                {quiz.words && <button className="plain" onClick={() => say(quiz.list[quiz.at].t)}>Hear it</button>}
              </div>
            )}
          </>
        ) : (
          <>
            <Face />
            <p aria-live="polite">{score || "Check the letters on this page, or try some new words."}</p>
            <div>
              <button className="act" onClick={startQuiz}><Tick />Check letters</button>
              <button className="act" onClick={startWords}><Book />Try new words</button>
              <button className="act" onClick={newLine}><Book />Give me a new line</button>
            </div>
            {known.size > 0 && (
              <p className="small">
                You know {known.size} {name} letters and signs. You can start any page with them. This is saved only in this browser.{" "}
                <button className="link" onClick={startAgain}>Start again</button>
              </p>
            )}
          </>
        )}
      </section></>}
    </main>
  );
}
