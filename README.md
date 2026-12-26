<a href="https://dhai-akhar.vercel.app/"><img src="docs/banner.png" alt="Dhai Akhar. The line maa amma intiki raa turns into Telugu script a few letters at a time." width="100%"></a>

# Dhai Akhar

**Read the language you already speak.** &nbsp;[**Open the app →**](https://dhai-akhar.vercel.app/)

Many people in India speak their mother tongue but can't read it. They know every word; only the letters are strange. Dhai Akhar shows a line in letters you can already read, then swaps in the real ones a few at a time. The words you know tell you how each new letter sounds.

| Letters learned | What you see |
|---|---|
| none | maa amma intiki raa |
| మ, ా | **మా** amma intiki raa |
| ర | **మా** amma intiki **రా** |
| క, ి | **మా** amma inti**కి రా** |
| all | **మా అమ్మ ఇంటికి రా** |

It is for people who speak the language, not for people learning it from zero.

<img src="docs/screen.png" alt="The app: a half-swapped Telugu line on a white page, with the newest letter on a label over patterned blue endpaper" width="100%">

## What works today

- **Ten languages:** Hindi, Marathi, Bengali, Gujarati, Punjabi, Odia, Tamil, Telugu, Kannada, Malayalam
- **Swap letters** one step at a time, or drag the slider
- **Photo of a page:** take a picture of a printed page and read it the same way
- **Tap any word** to hear it
- **Start from letters you know:** English, or any of the other scripts
- **Paste your own text**, and **check yourself** on the letters you have met

**Coming next:** reading aloud, and remembering your letters.

## Where Sarvam is used

| Product | What it does here |
|---|---|
| Document AI | Reads the text from a photo of a page. We keep the lines in the right script and drop headers and page numbers |
| Bulbul v4 Flash | Says a word when you tap it |
| Bulbul v3 | The same, for Odia and Malayalam |

The swapping itself uses no AI. It is plain JavaScript, so it is instant and free.

## Run it yourself

You need Node 22 or newer and a [Sarvam API key](https://dashboard.sarvam.ai).

```bash
git clone https://github.com/JeevanR15/dhai-akhar.git
cd dhai-akhar
npm install
cp .env.example .env.local    # then put your key in .env.local
npm run dev                   # open http://localhost:3000
```

Without a key, everything works except photos and the sound of words outside the samples. `npm test` checks the engine in all ten languages.

## What is where

```
app/page.tsx              the screen
app/globals.css           the look: patterned endpaper and book types
app/api/page/             sends a photo to Sarvam, then checks if it has been read
app/api/speak/route.ts    asks Sarvam to say a word, and keeps the answer
lib/engine.mjs            splits words into letters and decides what to swap next
lib/languages.mjs         names, voices and sample lines
lib/reading.mjs           small helpers, and cleaning up a photographed page
lib/limits.ts             daily limits on paid Sarvam calls
lib/shrink.ts             makes photos smaller before they are sent
public/audio/             saved sounds for the sample lines
tests/                    engine tests
```

## Good to know

- Spellings in English letters are approximate, and a native speaker has not checked the sample lines yet.
- Photos go to Sarvam to be read, and so do the words you tap on your own text. We don't keep a copy of the photo or the page.
- Photos and new words have a daily limit, to protect our Sarvam credits. The samples always work.
- Urdu, Kashmiri and Sindhi are left out. Their usual script often drops short vowels, so this method doesn't work for them as it is.

## About

Made for the Sarvam Year-End Hackathon 2026, in the Read More Books track. The name comes from Kabir's line about the two and a half letters of "prem". The swap engine began as a prototype made with Claude just before kickoff, and the app was built with Claude Code.
