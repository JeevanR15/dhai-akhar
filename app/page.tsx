"use client";

import { useMemo, useRef, useState } from "react";
import { BASE, LANG, canRead, carry } from "@/lib/engine.mjs";
import { LANGUAGES } from "@/lib/languages.mjs";
import { lesson, native, spoken, wordsIn } from "@/lib/reading.mjs";

type Code = keyof typeof LANGUAGES;
type Script = keyof typeof BASE;
type Syllable = { t: string; r: string; parts: string[] };
type Token = { w?: Syllable[]; p?: string };
type Lesson = { doc: Token[]; steps: string[][]; half: number };
type Quiz = { list: Syllable[]; at: number; right: number; options: string[]; picked?: string };

const CODES = Object.keys(LANGUAGES) as Code[];
const SCRIPTS: Record<Script, string> = {
  deva: "Hindi", beng: "Bengali", guru: "Punjabi", gujr: "Gujarati", orya: "Odia",
  taml: "Tamil", telu: "Telugu", knda: "Kannada", mlym: "Malayalam",
};
const scriptOf = (lang: Code) => LANG[lang].s as Script;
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
  const [status, setStatus] = useState("");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [score, setScore] = useState("");
  const sounds = useRef(new Map<string, Promise<string>>());
  const player = useRef<HTMLAudioElement | null>(null);
  const latest = useRef(0);

  const { name, sample } = LANGUAGES[lang];
  const { doc, steps } = useMemo(() => study(own || sample, lang), [own, sample, lang]);
  const words = wordsIn(doc) as Syllable[][];
  const all = words.flat();
  const known = new Set(steps.slice(0, step).flat());
  const before = new Set(steps.slice(0, Math.max(0, step - 1)).flat());
  const real = all.filter((y) => canRead(y, known));
  const fresh = [...new Map(real.filter((y) => !canRead(y, before)).map((y) => [y.t, y])).values()];
  const seen = (y: Syllable): string => (from === "en" ? y.r : carry(y, scriptOf(lang), from));

  // Stop any sound and quiz, then move to a step.
  function go(to: number) {
    latest.current++;
    player.current?.pause();
    setHeard(null);
    setStatus("");
    setQuiz(null);
    setScore("");
    setStep(to);
  }

  function speakLanguage(next: Code) {
    setLang(next);
    if (from === scriptOf(next)) setFrom("en");
    setOwn("");
    setDraft("");
    setNote("");
    go(study(LANGUAGES[next].sample, next).half);
  }

  function putOnBoard() {
    const text = draft.trim();
    if (!wordsIn(study(text, lang).doc).length) {
      setNote(`There are no ${name} letters in that. Paste text in ${name} script, or change the language at the top.`);
      return;
    }
    setNote("");
    setOwn(text);
    go(0);
    scrollTo(0, 0);
  }

  // Each word is fetched once per visit. A failed one is forgotten, so tapping again retries.
  function load(text: string) {
    const key = `${lang}:${text}`;
    let sound = sounds.current.get(key);
    if (!sound) {
      sound = (async () => {
        const res = await fetch("/api/speak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang, text }),
        }).catch(() => {
          throw new Error("You seem to be offline. Tap the word to try again.");
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error ?? "The sound didn't load. Tap the word to try again.");
        }
        return URL.createObjectURL(await res.blob());
      })();
      sounds.current.set(key, sound);
      sound.catch(() => sounds.current.delete(key));
    }
    return sound;
  }

  async function hear(index: number) {
    const turn = ++latest.current;
    const say = (text: string) => turn === latest.current && setStatus(text);
    const audio = (player.current ??= new Audio());
    audio.pause();
    setHeard(index);
    if (own) return say("Sound only works on the sample line for now.");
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
    setScore(`${q.right} of ${q.list.length} right.${q.right < q.list.length ? " Go back over the board and try again." : ""}`);
  }

  let index = 0;
  const line: { word?: number; tail: string }[] = [];
  for (const d of doc) {
    if (d.w) line.push({ word: index++, tail: "" });
    else if (!d.p!.trim()) continue;
    else if (line.length) line[line.length - 1].tail += d.p;
    else line.push({ tail: d.p! });
  }

  return (
    <main>
      <section className="band board">
        <header>
          <h1><span lang="hi">ढाई</span> akhar</h1>
          <p className="pick">
            <label htmlFor="lang">I speak</label>
            <select id="lang" value={lang} onChange={(e) => speakLanguage(e.target.value as Code)}>
              {CODES.map((l) => <option key={l} value={l}>{LANGUAGES[l].name}</option>)}
            </select>
            <label htmlFor="from">and I can read</label>
            <select id="from" value={from} onChange={(e) => setFrom(e.target.value as Script | "en")}>
              <option value="en">English letters</option>
              {(Object.keys(SCRIPTS) as Script[]).filter((s) => s !== scriptOf(lang)).map((s) => (
                <option key={s} value={s}>{SCRIPTS[s]} letters</option>
              ))}
            </select>
          </p>
        </header>

        <p className="line">
          {line.map(({ word, tail }, i) => (
            <span key={i}>
              <span className="keep">
                {word !== undefined && (
                  <button aria-pressed={heard === word} aria-label={`Hear ${spoken(words[word])}`} onClick={() => hear(word)}>
                    {words[word].map((y, k) =>
                      canRead(y, known)
                        ? <b key={k} lang={lang} className={canRead(y, before) ? "" : "new"}>{y.t}</b>
                        : <i key={k}>{seen(y)}</i>,
                    )}
                  </button>
                )}
                {tail}
              </span>{" "}
            </span>
          ))}
        </p>
        <p className="hint" aria-live="polite">
          {heard === null ? "Tap any word to hear it." : (
            <><strong>{spoken(words[heard])}</strong> <b lang={lang}>{native(words[heard])}</b> {status}</>
          )}
        </p>
      </section>

      <section className="band learn">
        <div className="fresh" aria-live="polite">
          {step === 0 && <p>No new letters yet. Read the board aloud first.</p>}
          {fresh.slice(0, 3).map((y) => (
            <span key={y.t}><b lang={lang}>{y.t}</b>{y.r}{from !== "en" && ` · ${seen(y)}`}</span>
          ))}
        </div>
        <div>
          <div className="go">
            <button disabled={step === 0} onClick={() => go(step - 1)}>Back</button>
            <button className="next" disabled={step === steps.length} onClick={() => go(step + 1)}>Swap next letter</button>
          </div>
          <input type="range" min={0} max={steps.length} value={step} aria-label="Letters learned" onChange={(e) => go(+e.target.value)} />
          <p>
            {step === steps.length
              ? `You are reading ${name}. Every letter on the board is real.`
              : `You have met ${known.size} letters. ${Math.round((real.length / all.length) * 100)}% of the board is in real ${name} letters.`}
          </p>
        </div>
      </section>

      <section className="band more">
        <div>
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
              <p aria-live="polite">{score || "Up to five letters you have met, on their own, out of the sentence."}</p>
              <button className="act" onClick={startQuiz}>Check me</button>
            </>
          )}
        </div>
        <div>
          <h2>Use your own text</h2>
          <p>Paste a line of {name} in its real script. It stays in your browser.</p>
          <textarea aria-label="Your own text" maxLength={600} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button className="act" onClick={putOnBoard}>Put it on the board</button>
          {own && (
            <button className="act" onClick={() => { setOwn(""); setDraft(""); setNote(""); go(study(sample, lang).half); }}>
              Use the sample again
            </button>
          )}
          <p className="note" aria-live="polite">
            {note || "The sample means “Mother is calling. Come home. The rice is hot. Eat.” A native speaker hasn't checked the samples yet, and spellings in English letters are approximate."}
          </p>
        </div>
      </section>
    </main>
  );
}
