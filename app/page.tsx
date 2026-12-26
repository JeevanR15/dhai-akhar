"use client";

import { useMemo, useRef, useState } from "react";
import { shrink } from "@/lib/shrink";
import { BASE, LANG, carry } from "@/lib/engine.mjs";
import { LANGUAGES } from "@/lib/languages.mjs";
import { MAX_TEXT, lesson, native, sentences, spoken, wordsIn } from "@/lib/reading.mjs";
import { VOICES, voiceLabel } from "@/lib/voices.mjs";
import { Arrow, Book, Camera, Dhai, Face, Next, Play, Smile, Stop, Tick } from "./art";

type Code = keyof typeof LANGUAGES;
type Script = keyof typeof BASE;
type Syllable = { t: string; r: string; parts: string[] };
type Token = { w?: Syllable[]; p?: string };
type Lesson = { doc: Token[]; total: number; half: number };
type Sentence = { from: number; to: number; text: string };
type Photo = { state: "busy" | "slow" | "failed" | "done"; text: string; id?: string };
type Quiz = { list: Syllable[]; at: number; right: number; options: string[]; picked?: string };

const CODES = Object.keys(LANGUAGES) as Code[];
const SCRIPTS: Record<Script, string> = {
  deva: "Hindi", beng: "Bengali", guru: "Punjabi", gujr: "Gujarati", orya: "Odia",
  taml: "Tamil", telu: "Telugu", knda: "Kannada", mlym: "Malayalam",
};
const scriptOf = (lang: Code) => LANG[lang].s as Script;
// An empty sound. Playing it inside the first tap lets phones play the real sounds that load later.
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
const study = (text: string, lang: Code) => lesson(text, lang) as Lesson;
const shuffle = <T,>(list: T[]) =>
  list.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

export default function Home() {
  const [lang, setLang] = useState<Code>("te");
  const [from, setFrom] = useState<Script | "en">("en");
  const [own, setOwn] = useState("");
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const [step, setStep] = useState(() => study(LANGUAGES.te.sample, "te").half);
  const [heard, setHeard] = useState<number | null>(null);
  const [aloud, setAloud] = useState<Sentence | null>(null);
  const [voices, setVoices] = useState<Partial<Record<Code, string>>>({});
  const [status, setStatus] = useState("");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [score, setScore] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const sounds = useRef(new Map<string, Promise<string>>());
  const player = useRef<HTMLAudioElement | null>(null);
  const latest = useRef(0);
  const reading = useRef(0);
  const box = useRef<HTMLTextAreaElement>(null);

  const { name, sample } = LANGUAGES[lang];
  const voice = voices[lang] ?? LANGUAGES[lang].voice;
  const { doc, total } = useMemo(() => study(own || sample, lang), [own, sample, lang]);
  const words = wordsIn(doc) as Syllable[][];
  const all = words.flat();
  const real = all.slice(0, step); // letters turn real from left to right
  const newest = all[step - 1];
  const seen = (y: Syllable): string => (from === "en" ? y.r : carry(y, scriptOf(lang), from));

  function hush() {
    latest.current++;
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
    go(study(LANGUAGES[next].sample, next).half);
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
    go(0);
    scrollTo(0, 0);
  }

  function forgetPhoto() {
    reading.current++;
    setPhoto(null);
  }

  async function sendPhoto(file: File) {
    const turn = ++reading.current;
    const show = (p: Photo) => turn === reading.current && setPhoto(p);
    show({ state: "busy", text: "Getting the photo ready…" });
    try {
      const form = new FormData();
      form.set("photo", await shrink(file), "page.jpg");
      form.set("lang", lang);
      if (turn !== reading.current) return;
      show({ state: "busy", text: "Sending the photo…" });
      const res = await fetch("/api/page", { method: "POST", body: form }).catch(() => {
        throw new Error("You seem to be offline. Choose the photo again when you're back.");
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
        setDraft(data.text);
        setNote("");
        setPhoto({ state: "done", text: "Compare this with your page and fix any wrong words. Then press “Read this page”." });
        box.current?.focus();
        return;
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

  function start() {
    if (!player.current) {
      player.current = new Audio(SILENCE);
      player.current.play().catch(() => {});
    } else player.current.pause();
    return player.current;
  }

  async function hear(index: number) {
    const turn = ++latest.current;
    const say = (text: string) => turn === latest.current && setStatus(text);
    const audio = start();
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

  // Read the whole page aloud, one sentence after another. The next one loads while this one plays.
  async function playAll() {
    if (aloud) return hush();
    const turn = ++latest.current;
    const audio = start();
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

  const choices = [...new Map(real.map((y) => [y.r, y])).values()];
  const question = (list: Syllable[], at: number, right: number): Quiz => {
    const answer = list[at].r;
    const others = shuffle(choices.map((y) => y.r).filter((r) => r !== answer)).slice(0, 3);
    return { list, at, right, options: shuffle([answer, ...others]) };
  };

  function startQuiz() {
    if (choices.length < 4) return setScore("Swap in a few more letters first. The check needs at least four.");
    setScore("");
    setQuiz(question(shuffle(choices).slice(0, 5), 0, 0));
  }

  function nextQuestion(q: Quiz) {
    if (q.at + 1 < q.list.length) return setQuiz(question(q.list, q.at + 1, q.right));
    setQuiz(null);
    setScore(`${q.right} of ${q.list.length} right.${q.right < q.list.length ? " Go back over the page and try again." : ""}`);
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
  const long = words.length > 25;
  const others = (Object.keys(VOICES) as (keyof typeof VOICES)[]).filter((l) => l !== lang);
  const group = (label: string, ids: string[]) => ids.length > 0 && (
    <optgroup key={label} label={label}>
      {ids.map((id) => <option key={id} value={id}>{voiceLabel(id)}</option>)}
    </optgroup>
  );

  return (
    <main>
      <section className="sheet read" id="read">
        <nav aria-label="On this page">
          <Smile />
          <a className="on" href="#read"><Book />Read</a>
          <a href="#own"><Camera />Your page</a>
          <a href="#check"><Tick />Check</a>
          <a className="cta" href="#own"><Camera />Use a photo of your page</a>
        </nav>

        <header>
          <h1><Dhai /><span className="sr" lang="hi">ढाई</span> AKHAR</h1>
          <p className="mono">Read the language you already speak</p>
          <div className="note speak">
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
          </div>
        </header>

        <div className="desk">
          <div className={aloud ? "listen on" : "listen"}>
            <button className="play" onClick={playAll}>
              <span>{aloud ? <Stop /> : <Play />}</span>{aloud ? "Stop" : "Play all"}
            </button>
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
            </div>
          </div>

          <div className="text">
            <p className={long ? "line long" : "line"}>
              {line.map(({ word, first, tail, end }, i) => (
                <span key={i}>
                  <span className={word !== undefined && aloud && word >= aloud.from && word < aloud.to ? "keep aloud" : "keep"}>
                    {word !== undefined && (
                      <button aria-pressed={heard === word} aria-label={`Hear ${spoken(words[word])}`} onClick={() => hear(word)}>
                        {words[word].map((y, k) =>
                          first + k < step
                            ? <b key={k} lang={lang} className={first + k === step - 1 ? "new" : ""}>{y.t}</b>
                            : <i key={k} className={from === "en" ? "" : "script"}>{seen(y)}</i>,
                        )}
                      </button>
                    )}
                    {tail}
                  </span>{" "}
                  {end && <br />}
                </span>
              ))}
            </p>
            <p className="hint" aria-live="polite">
              {heard !== null ? (
                <><strong>{spoken(words[heard])}</strong> <b lang={lang}>{native(words[heard])}</b> {status}</>
              ) : status || <><i>Blue</i> is how it sounds. Black is the real letter. Tap any word to hear it.</>}
            </p>
          </div>

          <div className="snap" aria-live="polite">
            {quiz ? <p>Can you read it now?</p> : !newest ? <p>No real letters yet. Read the page aloud first.</p> : (
              <><b lang={lang}>{newest.t}</b><i>{newest.r}</i>{from !== "en" && <small>{seen(newest)}</small>}</>
            )}
          </div>
        </div>

        <div className="bar">
          <span className="mini" aria-hidden="true">
            {newest && !quiz ? <><b lang={lang}>{newest.t}</b><i>{newest.r}</i></> : "No letter yet"}
          </span>
          <button className="next" disabled={step === total} onClick={() => go(step + 1, true)}><span><Next /></span>Swap next letter</button>
          <button className="back" disabled={step === 0} onClick={() => go(step - 1, true)}>Back</button>
          <input type="range" min={0} max={total} value={step} aria-label="Real letters, from left to right" onChange={(e) => go(+e.target.value)} />
          <p className="mono">{step === total ? "All letters are real" : `${step} of ${total} letters`}</p>
        </div>
      </section>

      <section className="sheet own" id="own">
        <h2>Your own page</h2>
        <div className="card">
          <p>Take a photo of a printed {name} page.</p>
          <label className="act photo" aria-disabled={photo?.state === "busy"}>
            <Camera />Photo of a page
            <input type="file" accept="image/*" disabled={photo?.state === "busy"} onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) sendPhoto(file);
            }} />
          </label>
          {photo?.state === "busy" && <button className="plain" onClick={forgetPhoto}>Cancel</button>}
          {photo?.state === "slow" && <button className="plain" onClick={() => waitForPage(photo.id!)}>Keep waiting</button>}
          <p className="small" aria-live="polite">
            {photo?.text ?? "Your photo goes to Sarvam to be read. We don't keep a copy. Words you play are sent too, so they can be spoken."}
          </p>
        </div>
        <label htmlFor="text">Or paste {name} text here</label>
        <textarea ref={box} id="text" lang={lang} maxLength={MAX_TEXT} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className="act" onClick={readOwn}>Read this page</button>
        {own && (
          <button className="plain" onClick={() => { hush(); setOwn(""); setDraft(""); setNote(""); go(study(sample, lang).half); }}>
            Use the sample again
          </button>
        )}
        <p className="small" aria-live="polite">
          {note || (own ? "Spellings in English letters are approximate." : "The sample means “Mother is calling. Come home. The rice is hot. Eat.” A native speaker hasn't checked the samples yet, and spellings in English letters are approximate.")}
        </p>
      </section>

      <section className="sheet check" id="check">
        <h2>Can you read it now?</h2>
        {quiz ? (
          <>
            <p>{quiz.at + 1} of {quiz.list.length}. How does this sound?</p>
            <div className="ask" lang={lang}>{quiz.list[quiz.at].t}</div>
            <div className="options">
              {quiz.options.map((r) => {
                const answer = quiz.list[quiz.at].r;
                const mark = !quiz.picked ? "" : r === answer ? "ok" : r === quiz.picked ? "no" : "";
                return (
                  <button key={r} className={mark} disabled={!!quiz.picked}
                    onClick={() => setQuiz({ ...quiz, picked: r, right: quiz.right + (r === answer ? 1 : 0) })}>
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
              <button className="act" onClick={() => nextQuestion(quiz)}>
                {quiz.at + 1 < quiz.list.length ? "Next one" : "See my score"}
              </button>
            )}
          </>
        ) : (
          <>
            <Face />
            <p aria-live="polite">{score || "You'll see up to five letters from the page, one at a time. Pick how each one sounds."}</p>
            <button className="act" onClick={startQuiz}><Tick />Check me</button>
          </>
        )}
      </section>
    </main>
  );
}
