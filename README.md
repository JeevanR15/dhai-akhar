<div align="center">

<img src="docs/header.svg" width="100%" alt="Dhai Akhar: read the language you already speak. The word prem, love, turns from English letters into Hindi letters. Kabir counted two and a half letters in it.">

<a href="https://dhai-akhar.vercel.app/"><img src="docs/open.svg" height="48" alt="Open the app"></a>

<b><a href="https://youtu.be/aKmJESyPADU">🎬 Watch the demo</a></b> &nbsp;·&nbsp; <b><a href="#-run-it-yourself">🚀 Run it yourself</a></b>

<br/>

<img src="https://img.shields.io/badge/Eyes-Sarvam%20Document%20AI-5C1F2E?style=for-the-badge&labelColor=1B2A3D" alt="Eyes: Sarvam Document AI">
<img src="https://img.shields.io/badge/Voice-Bulbul%20v4%20Flash-5C1F2E?style=for-the-badge&labelColor=1B2A3D" alt="Voice: Bulbul v4 Flash">
<img src="https://img.shields.io/badge/Ears-Saaras%20v4-5C1F2E?style=for-the-badge&labelColor=1B2A3D" alt="Ears: Saaras v4">
<img src="https://img.shields.io/badge/Writer-Sarvam%20105B-5C1F2E?style=for-the-badge&labelColor=1B2A3D" alt="Writer: Sarvam 105B">

<img src="https://img.shields.io/badge/Next.js-16-5C1F2E?style=flat-square&labelColor=1B2A3D&logo=nextdotjs&logoColor=EDE3C8" alt="Next.js 16">
<img src="https://img.shields.io/badge/React-19-5C1F2E?style=flat-square&labelColor=1B2A3D&logo=react&logoColor=EDE3C8" alt="React 19">
<img src="https://img.shields.io/badge/TypeScript-5-5C1F2E?style=flat-square&labelColor=1B2A3D&logo=typescript&logoColor=EDE3C8" alt="TypeScript 5">
<img src="https://img.shields.io/badge/Languages-10-5C1F2E?style=flat-square&labelColor=1B2A3D" alt="10 languages">
<img src="https://img.shields.io/badge/Licence-MIT-5C1F2E?style=flat-square&labelColor=1B2A3D" alt="MIT licence">

</div>

<br/>

Many people in India **speak their mother tongue but can't read it**. They know the words. They just never learned the letters.

Dhai Akhar takes a page in your language and shows it in **letters you can already read**. Then the real letters come in, one at a time. The words never change, so they tell you how each new letter sounds. By the end, the whole page is in its own script.

> **amma pilusthondi** → **అ**mma pilusthondi → **అమ్మ** pilusthondi → **అమ్మ పిలుస్తోంది**
>
> _"Mother is calling."_

<img src="docs/line.svg" width="100%" alt="">

## 📖 See it work

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/app.png">
  <img src="docs/app.webp" width="100%" alt="The app with a Bengali line. Letters are swapped until the whole line is in Bengali script, Play all marks each sentence as it is read, and a letter check asks how one letter sounds.">
</picture>

- 📷 **Bring your own page.** Take a photo, paste text, or open a whole book as a PDF. A book page keeps its look, and only its words change.
- 🔊 **Hear it.** Play the page, or tap one word. There are 115 voices across all the languages.
- 🎙️ **Read it aloud.** Words it heard get a straight underline. The others get a wavy one, to try again.
- ✍️ **Test yourself.** Finish a page and get a new line, written only with letters you have met.
- 🔖 **Carry on later.** Your letters, your last page and your place in the book stay in your browser.

**Ten languages:** Hindi, Marathi, Bengali, Gujarati, Punjabi, Odia, Tamil, Telugu, Kannada and Malayalam. You can start from English letters, or from any of the other scripts.

## 🧠 How it works

```
┌──────────────────────────────────────────────────────────────────────┐
│  YOUR PAGE  -  a photo, a PDF book, or pasted text                   │
└──────────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│ [1]  SARVAM DOCUMENT AI   ──►  the words, and where each block sits  │
│      only for photos and PDF pages                                   │
└──────────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│ [2]  OUR SWAP ENGINE   ──►  every letter, and how it sounds          │
│      then real letters come in from left to right                    │
│                                                                      │
│      THE HEART OF IT: one small file, no AI, costs nothing to run    │
└──────────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│ [3]  WHILE YOU READ                                                  │
│      BULBUL v4 FLASH    reads the page, or the word you tap          │
│      SAARAS v4          listens to you, and marks what it heard      │
│      SARVAM TRANSLATE   tells you what a line means                  │
└──────────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│ [4]  SARVAM 105B   ──►  a new line, using only letters you have met  │
│      our engine checks every letter before you see it                │
└──────────────────────────────────────────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────┐
│  YOU READ IT  -  in its own script                                   │
└──────────────────────────────────────────────────────────────────────┘
```

The heart is step 2, [`lib/engine.mjs`](lib/engine.mjs). Nine Indian scripts share one letter grid in Unicode, so one engine can work out the sounds in all ten languages.

Two things we learned while building it:

- **We read the picture of a PDF page, not the text inside the file.** In Indian languages, that stored text often has missing or shuffled letters.
- **Our first outside tester found the first screen confusing.** So now it asks one question, "Which language do you speak?", and shows one line and one button.

## 👂 How well does it hear?

We tested Read aloud on 27 December 2026 with **computer voices, not people**. They read the sample line in all ten languages three times: correctly, with a sentence skipped, and with a word changed.

| What we checked | Result |
|---|---|
| Correct words marked as read, in the plain reading | **94 of 94** |
| Skipped or changed words caught | **38 of 38** |
| Good words wrongly marked, in the other two readings | 8 of 150 at first, then **0 of 150** on the same recordings after a fix |

People reading in a noisy room will be harder. We have not measured that yet.

## 🛠️ Tech stack

| Layer | Tech |
|---|---|
| App | Next.js 16, React 19, TypeScript, plain CSS |
| Reading a page | Sarvam Document AI, and pdf.js to open books in the browser |
| Voice | Sarvam Bulbul v4 Flash to speak, Saaras v4 to listen |
| Language | Sarvam 105B for new lines and the word lists, Sarvam Translate for meanings |
| Letters and sounds | Our own engine in plain JavaScript |
| Hosting | Vercel |

<details>
<summary><b>What is where</b></summary>

| File | What it does |
|---|---|
| `app/page.tsx` | The screen |
| `app/globals.css`, `app/art.tsx` | The notebook look, the pixel name and the small drawings |
| `app/api/` | One folder for each Sarvam job: `page`, `speak`, `listen`, `line`, `meaning` |
| `lib/engine.mjs` | Splits words into letters and works out how each one sounds |
| `lib/languages.mjs`, `lib/voices.mjs` | Names, sample lines and voices |
| `lib/reading.mjs`, `lib/listen.mjs`, `lib/memory.mjs` | Cuts a page into sentences, compares what was heard, remembers your letters |
| `lib/book.ts`, `lib/layout.mjs`, `lib/replace.ts` | Opens a PDF, finds its printed lines and puts new words in their place |
| `lib/record.ts`, `lib/shrink.ts`, `lib/limits.ts` | The microphone, smaller photos, daily limits |
| `public/` | Saved sounds for the samples, and common words for practice |
| `tests/` | Tests for the engine, the page layout and the reading check |

</details>

## 🚀 Run it yourself

You need Node 22 or newer and a [Sarvam API key](https://dashboard.sarvam.ai).

```bash
git clone https://github.com/JeevanR15/dhai-akhar.git
cd dhai-akhar
npm install
cp .env.example .env.local    # then put your key in .env.local
npm run dev                   # open http://localhost:3000
```

| In `.env.local` | What it is for |
|---|---|
| `SARVAM_API_KEY` | Your key. It stays on the server and is never sent to the browser |
| `SARVAM_PAUSED` | Set it to `1` to stop all paid Sarvam calls |

Without a key you can still swap letters, paste text, hear the samples in their first voice and check yourself. `npm test` checks the engine in all ten languages.

## 📝 Good to know

- **A native speaker has not checked it yet.** AI wrote the sample lines and the word lists, and the spellings in English letters are approximate. New lines use the right letters, but some may sound odd.
- **Some voices may have an accent.** A voice made for another language can read your page. We have not listened to all 115.
- **Posters are harder.** When words are scattered between pictures, they are listed below the page instead.
- **What goes to Sarvam:** photos, the book page you turn to, your recording, your own text when you play it or ask what it means, and some words you can read when you ask for a new line.
- **What we keep:** the sounds and meanings we already made, so the same words are not paid for twice. We don't keep the photo, the page picture or the recording. A PDF stays on your device.
- **There are daily limits** on everything that uses Sarvam credits. The samples always play in their first voice.
- **Urdu, Kashmiri and Sindhi are left out,** because their usual script often drops short vowels and this method needs them.

<img src="docs/line.svg" width="100%" alt="">

<div align="center">

## 👥 Made by

**[Jeevan Rebbalapalli](https://github.com/JeevanR15)** &nbsp;|&nbsp; **[Sannihith Madasu](https://github.com/sannihith-madasu)** &nbsp;|&nbsp; **[Manchikalapati Visishta](https://github.com/mvisishta)**

for the Sarvam Year-End Hackathon 2026, in the Read More Books track

The name comes from Kabir's line about the two and a half letters of "prem".<br/>
The swap engine began as a prototype made with Claude just before kickoff, and the app was built with Claude Code.<br/>
The code is free to use under the [MIT licence](LICENSE).

<img src="docs/footer.svg" width="100%" alt="">

</div>
