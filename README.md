<a href="https://dhai-akhar.vercel.app/"><img src="docs/banner.png" alt="Dhai Akhar. The line maa amma intiki raa turns into Telugu script a few letters at a time." width="100%"></a>

# Dhai Akhar

**Read the language you already speak.** &nbsp;[**Open the app →**](https://dhai-akhar.vercel.app/)

Many people in India speak their mother tongue but can't read it. They know every word; only the letters are strange. Dhai Akhar shows a line in letters you can already read, then swaps in the real ones from left to right. The words you know tell you how each new letter sounds.

| Letters swapped | What you see |
|---|---|
| none | maa amma intiki raa |
| 1 | **మా** amma intiki raa |
| 3 | **మా అమ్మ** intiki raa |
| 5 | **మా అమ్మ ఇంటి**ki raa |
| all | **మా అమ్మ ఇంటికి రా** |

It is for people who speak the language, not for people learning it from zero.

<img src="docs/screen.png" alt="The app: a Telugu line on ruled cream paper. The first half is printed in bold navy Telugu letters, the rest is handwritten in burgundy English letters, and the newest letter is on a taped snapshot" width="100%">

## What works today

- **Ten languages:** Hindi, Marathi, Bengali, Gujarati, Punjabi, Odia, Tamil, Telugu, Kannada, Malayalam
- **Swap letters** one at a time from left to right, or drag the slider
- **Photo of a page:** take a picture of a printed page and read it the same way
- **Play all** reads the whole page aloud and marks the sentence you are hearing. Or **tap any word** to hear only that one
- **Read aloud:** read the page yourself, and the words we heard get a straight line. The rest get a wavy one, to try again
- **It remembers your letters** in your browser, so new pages start with the ones you know
- **New words:** check yourself on common words that were not on the page
- **115 voices** to choose from: every Bulbul v4 Flash voice that Sarvam lists for narration and conversation
- **Start from letters you know:** English, or any of the other scripts
- **Paste your own text**, and **check yourself** on the letters you have met

**Coming next:** practice lines made only from letters you know, and what a line means in English.

## Where Sarvam is used

| Product | What it does here |
|---|---|
| Document AI | Reads the text from a photo of a page. We keep the lines in the right script and drop headers and page numbers |
| Bulbul v4 Flash | Reads the page aloud, or says one word when you tap it, in the voice you choose |
| Saaras v4 | Listens when you read aloud. We compare what it heard with the page, and never tell it what to expect |
| Sarvam 105B | Made the lists of common words for the new-words check. It ran once; the app does not call it |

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

Without a key, everything works except photos, reading aloud, other voices, and sound for your own text. `npm test` checks the engine in all ten languages.

## What is where

```
app/page.tsx              the screen
app/globals.css           the look: a ruled notebook in three colours
app/art.tsx               the pixel name, icons and other small drawings
app/api/page/             sends a photo to Sarvam, then checks if it has been read
app/api/speak/route.ts    asks Sarvam to say a word or a sentence, and keeps the answer
app/api/listen/route.ts   sends your reading to Sarvam and returns the words it heard
lib/engine.mjs            splits words into letters and works out how each one sounds
lib/languages.mjs         names, first voices and sample lines
lib/voices.mjs            the list of voices
lib/reading.mjs           cuts a page into sentences, and cleans up a photographed page
lib/listen.mjs            compares what was heard with the page
lib/memory.mjs            which letters you know
lib/record.ts             records the microphone
lib/limits.ts             daily limits on paid Sarvam calls
lib/shrink.ts             makes photos smaller before they are sent
public/audio/             saved sounds for the sample lines
public/words/             common words for the new-words check
tests/                    engine tests
```

## How well does it hear?

Tested on 27 December 2026 with **computer voices, not people**, reading the sample line in all ten languages: once correctly, once with a sentence skipped, and once with a word changed.

| | Result |
|---|---|
| Words read correctly in the plain reading, and marked as read | 94 of 94 |
| Skipped or changed words that were caught | 38 of 38 |
| Good words wrongly marked in the other two readings | 8 of 150 at first. After a fix, 0 of 150 on the same recordings |

People reading in a noisy room will be harder. We have not measured that yet.

## Good to know

- Spellings in English letters are approximate, and a native speaker has not checked the sample lines or the word lists yet.
- Photos go to Sarvam to be read, and so does your own text when you play it. Your voice goes there too when you read aloud. We don't keep a copy of the photo, the page or the recording. Your letters and your last page are saved only in your own browser.
- Photos, recordings and new sounds have a daily limit, to protect our Sarvam credits. The samples always play in their first voice.
- A voice made for another language can read your page too, but it may have an accent. We have not listened to all of them.
- Urdu, Kashmiri and Sindhi are left out. Their usual script often drops short vowels, so this method doesn't work for them as it is.

## About

Made for the Sarvam Year-End Hackathon 2026, in the Read More Books track. The name comes from Kabir's line about the two and a half letters of "prem". The swap engine began as a prototype made with Claude just before kickoff, and the app was built with Claude Code.
