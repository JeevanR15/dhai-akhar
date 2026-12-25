# Dhai Akhar: rules for every session

**Never push to GitHub. I push myself.** Commit locally only, and tell me when there are commits to push. This came after the brief and overrides it.

The full brief is `docs/brief.md` (section numbers here match it). Progress is in `ROADMAP.md`. Deadline: 12 AM IST on the night of 29 December 2026; aim for 8 PM.

Commands: `npm run dev`, `npm test`, `npm run typecheck`, `npm run build`, `npm run progress`.

## 2. The idea

Many people in India speak their mother tongue but can't read it. They know every word; only the letters are strange. Alphabet charts treat them like beginners.

Dhai Akhar takes a page in their language and shows it in letters they can already read. Then it swaps in the real letters, a few at a time:

| Letters learned | What the person sees |
|---|---|
| none | maa amma intiki raa |
| మ, ా | మా amma intiki raa |
| ర | మా amma intiki రా |
| క, ి | మా amma intiకి రా |
| all | మా అమ్మ ఇంటికి రా |

They never stop to memorise a chart. The words around each new letter tell them its sound.

- **Who it's for:** someone who understands and speaks the language but can't read its script. It is not for someone who doesn't know the language.
- **Track:** Read More Books ("help people read more and remember it"). It must feel like reading a real page, not like an alphabet course.
- **Ten languages:** Hindi, Marathi, Bengali, Gujarati, Punjabi, Odia, Tamil, Telugu, Kannada, Malayalam.
- **Leave out:** Urdu, Kashmiri and Sindhi. Their usual script often leaves out short vowels, so this method doesn't work for them as it is.
- **The name** comes from Kabir's line about the two and a half letters of "prem".

**What I measured:** how many letter shapes cover half and three quarters of the syllables in a text.

| Language | Half | Three quarters |
|---|---|---|
| Tamil | 13 | 21 |
| Bengali | 13 | 25 |
| Gujarati | 14 | 25 |
| Punjabi | 14 | 24 |
| Telugu | 15 | 25 |
| Hindi | 16 | 26 |
| Marathi | 16 | 24 |
| Malayalam | 16 | 29 |
| Kannada | 17 | 27 |

These are syllables, not whole words. Telugu used about 1,050 sentences from the UD Telugu-MTG treebank. The others used the Universal Declaration of Human Rights from NLTK's `udhr2`. Odia wasn't measured. If you quote these numbers, say this too.

## 5. Sarvam facts, checked on 25 December 2026

I read these from SDK version 1.1.25 and Sarvam's docs. I had no key, so **no live call has been made yet**. If a call fails, trust the types in `node_modules/sarvamai` and the docs over this list.

```ts
import { SarvamAIClient } from "sarvamai";
const client = new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY! });

// Hear a word. audios[0] is base64 audio
await client.textToSpeech.convert({ text, language_code: "te-IN", model: "bulbul:v4-flash", speaker: "kavitha_te_narration", output_audio_codec: "mp3" });

// Read aloud. REST takes at most 30 seconds of audio. WebM and MP4 are accepted
await client.speechToText.transcribe({ file, model: "saaras:v4", mode: "verbatim", language_code: "te-IN" });

// Photo to text. This is a job: start it, check it every few seconds, then get the result
const job = await client.docAi.parse({ file: [photo], language: "te-IN", output_format: "md", content_type: "printed" });
await client.docAi.getStatus(job.job_id);      // ends as completed, partially_completed, failed or rejected
await client.docAi.getResults(job.job_id, { format: "json" });  // try this first
await client.docAi.getDownloadUrl(job.job_id); // otherwise: a link to a ZIP with the Markdown file

// Text
await client.text.translate({ input, source_language_code: "te-IN", target_language_code: "en-IN" });
await client.chat.completionsV2({ model: "sarvam-105b", messages, reasoning_effort: "low" });
```

- **Odia is `od-IN` for Sarvam but `or` in our engine.** Keep one map from our codes to Sarvam's and use it everywhere.
- **Voices found in the SDK:** `kavitha_te_narration`, `simran_hi_narration`, `gokul_ta_narration`, `suchitra_kn_narration`, `neha_mr_narration`, `harpreet_pa_narration`, `roopa_bn_conversational`, `pooja_gu_conversational`. It lists none for Malayalam or Odia, so check the voices page. If there is no v4 voice, use `bulbul:v3` for those two.
- **Don't send `keyterms` when checking reading.** Telling the model the expected words makes it hear them even when they weren't said.
- **Prices:** Bulbul v4 Flash and Translate ₹2 per 1,000 characters, Saaras ₹0.49 a minute, Document AI ₹0.50 a page, Sarvam 105B ₹10 per million tokens in and ₹25 out.
- **Limits a minute:** speech 150, translate and 105B 60 each. On a 429, wait as long as `Retry-After` says.
- **Docs for AI tools:** `https://docs.sarvam.ai/llms.txt`. Voices: `https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices`. Sarvam's own skills for coding agents: `npx skills add sarvamai/skills`. Tell me before you install them.

## 6. Rules for the build

**Secrets**
- The Sarvam key lives only in `.env.local` and in Vercel's settings. Never print it, commit it, send it to the browser, or ask me to paste it into the chat.
- Keep `.env.example` in the repo with an empty value.

**Credits: we have 1,000 in total**
- Never pay twice for the same thing. Cache audio by language, voice and text.
- Save the audio for the sample lines into `public/audio`, so the samples work with no credits.
- Tell me the estimated cost before any batch that would use more than 20 credits.
- Keep about half the credits for the live link and the judges.
- The live link is public. Limit photo size, text length and calls per day, and add a switch that turns paid calls off. A counter in memory resets on Vercel, so tell me if we need a small free store such as Upstash.
- Shrink photos in the browser first. Vercel refuses request bodies over about 4.5 MB.

**Honesty**
- Never invent test results, accuracy numbers, quotes or users. An empty table is better.
- Never backdate a commit or make an empty one to fill a day.
- The README says that the swap engine began as a prototype made with Claude just before kickoff, and that the app was built with Claude Code.
- Spellings in English letters are approximate. The sample lines need a native speaker's check. Say so until that is done.

**Privacy**
- Photos and voice recordings go to Sarvam. Say so next to those buttons, and don't store them ourselves.
- Sample pages must be our own lines or old enough to be out of copyright.

**Quality**
- Every waiting, empty, failed and "no microphone" state has a plain message and a way forward.
- Buttons are at least 44 px tall. It works at 360 px wide and with a keyboard.
- Keep the engine free of any framework, and add a test for every engine bug you fix.

## 7. The roadmap and checklist

`ROADMAP.md` is the one place that shows how far we are. It works like the checklists from my robot dog project: days, then parts, then small steps I can tick, each with a check, and a "done when" line at the end.

- Tick a step **only after its check has passed**, and in the same commit as the work.
- Run `npm run progress` after ticking. It counts the ticks and updates the block at the top. Never type those numbers by hand.
- Break a step into smaller ones when it turns out to be big. Add steps we discover. Don't quietly delete any: strike it through and say why.
- Steps marked **You** are mine. Never tick them for me. Ask me, and tick after I confirm.
- Fill in the points tracker only when the leaderboard shows the points.
- Each evening, add an entry to `LOG.md`: what works now, what broke and how it was fixed, credits used, and what is first tomorrow.

## 8. How to work with me

- Finish a whole Part before you stop, unless a **You** step blocks you. If one does, carry on with something else and list what you need from me.
- Explain things in simple words. I want to understand what we are building.
- When you need me to do something, give exact steps: where to click, what to type, and what I should see.
- You may commit to this repo without asking, but **never push**: I do that myself. Use small commits with clear messages. Ask before anything else that is public or costs money.
- If something doesn't work, say so plainly and show the error. Don't hide it behind a fake result.

End every reply with this:

```
Done:      what works now
Checked:   how you know
Progress:  the line from npm run progress
You:       what I need to do, or "nothing"
Next:      what you'll do next
```

**Every day before 11:30 PM:** the live link works, today's commit is on GitHub, and `docs/checkpoints/day-N.md` has a draft I can paste into Discord. The draft has a screenshot or clip, what we built, one thing that went wrong, and what is next. Also draft one short social post that tags @SarvamAI and @SarvamForDevs with #SarvamYearEndHackathon. I will post them myself. Approvals take about three hours and stop from midnight to 8 AM.

The hackathon will announce a new checkpoint each day. When I paste its questions, answer exactly those.
