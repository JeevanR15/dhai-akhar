"use client";

import { useMemo, useRef, useState } from "react";
import { canRead } from "@/lib/engine.mjs";
import { LANGUAGES } from "@/lib/languages.mjs";
import { lesson, letter, native, spoken } from "@/lib/reading.mjs";
import { SAMPLES } from "@/lib/samples.mjs";

type Code = keyof typeof LANGUAGES;
type Syllable = { t: string; r: string; parts: string[] };
type Token = { w?: Syllable[]; p?: string };
type Letter = {
  show: string;
  sound: string;
  note: string;
  example?: { before: string; here: string; after: string };
};

const LESSONS = Object.fromEntries(
  Object.keys(LANGUAGES).map((l) => [l, lesson(SAMPLES[l as Code][0], l)]),
) as Record<Code, { doc: Token[]; steps: string[][]; half: number }>;

// Keep a word and the full stop after it together, so a line never starts with a full stop.
function group(doc: Token[]) {
  const out: { word?: Syllable[]; tail: string }[] = [];
  for (const d of doc) {
    if (d.w) out.push({ word: d.w, tail: "" });
    else if (out.length && d.p!.trim()) out[out.length - 1].tail += d.p;
  }
  return out;
}

export default function Reader() {
  const [lang, setLang] = useState<Code>("te");
  const [step, setStep] = useState(LESSONS.te.half);
  const [heard, setHeard] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const sounds = useRef(new Map<string, Promise<string>>());
  const player = useRef<HTMLAudioElement | null>(null);
  const latest = useRef(0);

  const { doc, steps } = LESSONS[lang];
  const words = useMemo(() => group(doc), [doc]);
  const known = new Set(steps.slice(0, step).flat());
  const fresh = step ? steps[step - 1] : [];
  const total = steps.flat().length;
  const { name } = LANGUAGES[lang];
  const picked = heard === null ? null : words[heard].word!;

  function quiet() {
    latest.current++;
    player.current?.pause();
    setHeard(null);
    setStatus("");
  }

  function choose(next: Code) {
    quiet();
    setLang(next);
    setStep(LESSONS[next].half);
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
    const audio = (player.current ??= new Audio());
    audio.pause();
    setHeard(index);
    setStatus("Loading the sound…");
    let url: string;
    try {
      url = await load(native(words[index].word!));
    } catch (e) {
      if (turn === latest.current) setStatus((e as Error).message);
      return;
    }
    if (turn !== latest.current) return;
    try {
      audio.src = url;
      await audio.play();
      if (turn === latest.current) setStatus("");
    } catch {
      if (turn === latest.current) setStatus("Tap the word once more to hear it.");
    }
  }

  return (
    <main>
      <header>
        <h1>Dhai Akhar</h1>
        <label>
          <span className="sr">Language</span>
          <select value={lang} onChange={(e) => choose(e.target.value as Code)}>
            {(Object.keys(LANGUAGES) as Code[]).map((l) => (
              <option key={l} value={l}>
                {LANGUAGES[l].own} · {LANGUAGES[l].name}
              </option>
            ))}
          </select>
        </label>
      </header>

      <p className="idea">
        You speak {name}. Now read it. The real letters come in a few at a time.
      </p>

      <section className="board" aria-label={`${name} page`}>
        <p className="line">
          {words.map(({ word, tail }, i) => (
            <span key={i}>
              <span className="keep">
                <button
                  className="word"
                  aria-pressed={heard === i}
                  aria-label={`Hear ${spoken(word)}`}
                  onClick={() => hear(i)}
                >
                  {word!.map((y, k) => {
                    if (!canRead(y, known)) return <span key={k} className="latin">{y.r}</span>;
                    const isNew = y.parts.some((p) => fresh.includes(p));
                    return <span key={k} lang={lang} className={isNew ? "real new" : "real"}>{y.t}</span>;
                  })}
                </button>
                {tail}
              </span>{" "}
            </span>
          ))}
        </p>
        <p className="heard" aria-live="polite">
          {picked ? (
            <>
              <strong>{spoken(picked)}</strong> <span lang={lang}>{native(picked)}</span>
              {status && <span className="status">{status}</span>}
            </>
          ) : (
            "Tap a word to hear it."
          )}
        </p>
      </section>

      <section className="letters" aria-live="polite" aria-label="New letters">
        {fresh.length === 0 && <p>No real letters yet. Swap in the first one.</p>}
        {fresh.map((p) => {
          const l = letter(p, lang, doc) as Letter;
          return (
            <div key={p} className="letter">
              <span className="big" lang={lang}>{l.show}</span>
              <span>
                {l.sound && <strong className="sound">{l.sound}</strong>}
                {l.note && <span className="note">{l.note}</span>}
                {l.example && (
                  <span className="note">
                    as in {l.example.before}
                    <b>{l.example.here}</b>
                    {l.example.after}
                  </span>
                )}
              </span>
            </div>
          );
        })}
      </section>

      <div className="controls">
        <button className="back" disabled={step === 0} onClick={() => { quiet(); setStep(step - 1); }}>
          Back
        </button>
        <button className="next" disabled={step === steps.length} onClick={() => { quiet(); setStep(step + 1); }}>
          {step === steps.length ? "You can read it all" : "Swap next letter"}
        </button>
      </div>

      <p className="count">
        You know <strong>{known.size}</strong> of {total} letters on this page.
      </p>
      <p className="small">
        Spellings in English letters are approximate, and a native speaker has not checked these lines yet.
      </p>
    </main>
  );
}
