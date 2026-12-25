# Dhai Akhar: build brief for Claude Code

You are building **Dhai Akhar** with me for the Sarvam Year-End Hackathon. You weren't in the chat where this was planned, so everything you need is in this file. Read all of it before you do anything.

**The deadline is 12 AM IST on the night of 29 December 2026.** We aim to be finished by 8 PM that day. Something must work, be committed and be shown every single day.

## 1. Do this first

1. Run `git status`, `node -v` and `ls`, and tell me in two lines what is already here.
2. Create the files in the appendix exactly as written: the engine, samples, tests, progress script and `ROADMAP.md`.
3. Write a short `CLAUDE.md` that carries sections 2, 5, 6, 7 and 8 of this brief, so a new session knows the rules. Save this whole brief as `docs/brief.md`.
4. Show me the Day 1 checklist and which steps need me. Then start on the first step that doesn't need me. Don't wait for approval to begin.

If today is later than 25 December, look at the date and at what is ticked. Tell me what we have missed and what you suggest cutting.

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

## 3. What the app does

One main screen, built for a phone first:

- **The page**, in large type. Real letters are dark and heavy, letters still in English are lighter, and the letter that just changed is marked.
- **The new letter**, big, with its sound.
- **Hear it:** tap a word to hear it.
- **Read aloud:** read the line, and each word is marked "read" or "try again".
- **Swap next letter**, the main button, with Back beside it.
- **How many letters you know.**
- **Photo of a page**, to bring your own.

Someone opening the link for the first time must see a sample line, half swapped, and understand the idea within ten seconds. No login and no welcome pages.

**Look:** Indian railway station name boards. Yellow `#ffcb05` with near-black `#0d0c08`, in the Anek font family, which has a matching font for every one of our scripts (`next/font/google`). Being able to read the letters clearly matters more than any decoration.

## 4. Tech stack

- Next.js (App Router, TypeScript), one app for the pages and the server, hosted on Vercel
- The swap engine in `lib/engine.mjs`: plain JavaScript, no AI, instant and free
- `sarvamai`, the official SDK, used **only on the server**
- `fflate` to open the Document AI ZIP, if it is needed
- Browser storage for progress. No login and no database for user data

| Route | Sarvam product | What it does |
|---|---|---|
| `POST /api/speak` | Bulbul v4 Flash | Says a word or line. Cached |
| `POST /api/page` | Document AI Parse | Starts reading a photo, returns a job id |
| `GET /api/page/[id]` | Document AI Parse | Returns waiting, failed, or the clean lines |
| `POST /api/listen` | Saaras v4 | Hears the person read, returns the text |
| `POST /api/practice` | Sarvam 105B | Writes lines using only words the person can read |
| `POST /api/meaning` | Sarvam Translate | Meaning of a line in English |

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
- You may commit and push to this repo without asking. Use small commits with clear messages. Ask before anything else that is public or costs money.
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

## 9. How it is judged

The leaderboard is 10% of the score. **The judges' full review is the other 90%.** The organisers' own project score asks five things, so test each day's work against them:

1. **Does it work?** Someone can use the main feature from start to finish.
2. **Sarvam depth:** Sarvam is at the heart of it, not one small call.
3. **Usefulness:** it solves a real problem for the track.
4. **Originality:** a fresh idea, or a new take on a known one.
5. **Polish:** easy to use, with a clear README and demo.

When two things compete for time, choose the one that makes the main feature work better for a first-time visitor.

## 10. The hard parts

**Reading a photo.** Document AI returns headings, page numbers and layout marks along with the text. Keep the lines in the right script and drop the rest. Show the text before swapping starts, so mistakes can be fixed.

**Checking reading.** Turn both the expected line and the heard text into sounds with the engine, line the words up, and compare how close each pair is. Be generous with long and short vowels. A fluent speaker can guess a word from the sentence, so a line read correctly doesn't prove they can read the letters. That is why Day 3 also has a check with separate new words.

**Lines from known letters.** The model can't be trusted to stick to a set of letters. First choose the words the person can fully read, using the engine. Then ask the model for short lines with only those words. Then check every line with the engine and throw away the failures. With few letters there may be no good lines, so show single words instead.

**The person's letters.** `order(doc, knownLetters)` continues from what they already know. Store letters by language. Hindi and Marathi share a script, so letters learned in one count in the other.

---

# Appendix: create these files exactly

## `lib/engine.mjs`

````js
// One swap engine for nine Indian scripts. They share one letter grid in Unicode,
// so a letter is (script base + offset) and the offset means the same sound everywhere.
const BASE={deva:0x900,beng:0x980,guru:0xa00,gujr:0xa80,orya:0xb00,taml:0xb80,telu:0xc00,knda:0xc80,mlym:0xd00};
const CONS={0x15:'k',0x16:'kh',0x17:'g',0x18:'gh',0x19:'n',0x1a:'ch',0x1b:'chh',0x1c:'j',0x1d:'jh',0x1e:'n',0x1f:'t',0x20:'th',0x21:'d',0x22:'dh',0x23:'n',0x24:'t',0x25:'th',0x26:'d',0x27:'dh',0x28:'n',0x29:'n',0x2a:'p',0x2b:'ph',0x2c:'b',0x2d:'bh',0x2e:'m',0x2f:'y',0x30:'r',0x31:'r',0x32:'l',0x33:'l',0x34:'zh',0x35:'v',0x36:'sh',0x37:'sh',0x38:'s',0x39:'h'};
const VOW={0x05:'a',0x06:'aa',0x07:'i',0x08:'ee',0x09:'u',0x0a:'oo',0x0b:'ru',0x0d:'e',0x0e:'e',0x0f:'e',0x10:'ai',0x11:'o',0x12:'o',0x13:'o',0x14:'au'};
const SIGN={0x3e:'aa',0x3f:'i',0x40:'ee',0x41:'u',0x42:'oo',0x43:'ru',0x45:'e',0x46:'e',0x47:'e',0x48:'ai',0x49:'o',0x4a:'o',0x4b:'o',0x4c:'au'};
const VIR=0x4d,NUK=0x3c;
const SOUTH=['taml','telu','knda','mlym'];
const LANG={hi:{s:'deva',drop:1},mr:{s:'deva',drop:1},bn:{s:'beng',drop:1,inh:'o'},gu:{s:'gujr',drop:1},pa:{s:'guru',drop:1},or:{s:'orya'},ta:{s:'taml'},te:{s:'telu'},kn:{s:'knda'},ml:{s:'mlym'}};
const PRE={'\u09dc':'\u09a1\u09bc','\u09dd':'\u09a2\u09bc','\u09df':'\u09af\u09bc','\u0b5c':'\u0b21\u0b3c','\u0b5d':'\u0b22\u0b3c','\u095c':'\u0921\u093c','\u095d':'\u0922\u093c','\u0a5c':'\u0a21\u0a3c'};
const CHIL={'\u0d7a':0x23,'\u0d7b':0x28,'\u0d7c':0x30,'\u0d7d':0x32,'\u0d7e':0x33};

// text -> words -> syllables. Each syllable knows its letters (parts) and its sound.
function parse(text,lang){
  const L=LANG[lang],b=BASE[L.s];
  text=text.normalize('NFC').replace(/[\u200c\u200d]/g,'').replace(/./gsu,c=>PRE[c]||c);
  const out=[];let word=null;
  const end=()=>{if(word){sound(word,L);out.push({w:word});word=null}};
  const cs=[...text];
  for(let i=0;i<cs.length;i++){
    const o=cs[i].codePointAt(0)-b;
    if(CHIL[cs[i]]!==undefined&&L.s==='mlym'){(word||=[]).push({t:cs[i],c:[CHIL[cs[i]]],v:'',parts:[cs[i]]});continue}
    if(o<0||o>0x7f||(o>=0x64&&o<=0x6f)){end();out.push({p:cs[i]});continue}
    word||=[];const last=word[word.length-1];
    if(CONS[o]){
      if(last&&last.open){last.c.push(o);last.t+=cs[i];last.parts.push('^'+cs[i]);last.open=0}
      else word.push({t:cs[i],c:[o],v:null,parts:[cs[i]]});
    }else if(VOW[o])word.push({t:cs[i],c:[],v:VOW[o],parts:[cs[i]]});
    else if(last){
      last.t+=cs[i];
      if(o===VIR){last.open=1}
      else if(o===NUK){last.nuk=1;last.parts[last.parts.length-1]+=cs[i]}
      else if(SIGN[o]){last.v=SIGN[o];last.parts.push(cs[i])}
      else if(o===1||o===2||o===0x70){last.n=o;last.parts.push(cs[i])}
      else if(o===0x71){last.add=1;last.parts.push(cs[i])}
      else if(o===3){last.h=1;last.parts.push(cs[i])}
      else last.parts.push(cs[i]);
    }
  }
  end();return out;
}
function sound(w,L){
  const s=L.s,inh=L.inh||'a',south=SOUTH.includes(s);
  w.forEach(y=>{if(y.open){y.v='';y.halt=1;y.parts.push(String.fromCodePoint(BASE[s]+VIR));y.open=0}});
  if(L.drop){ // silent "a": end of word, and between two voiced syllables
    const sil=y=>y&&y.v===null&&!y.n;
    const z=w.length-1;
    if(z>0&&sil(w[z])&&w[z].c.length<2){w[z].v='';w[z].quiet=1}
    for(let i=z-1;i>0;i--)if(sil(w[i])&&w[i].c.length<2&&w[i-1].v!==''&&w[i+1].v!==''&&w[i+1].c.length===1&&!w[i].nuk){w[i].v='';w[i].quiet=1}
  }
  w.forEach((y,i)=>{
    const prev=w[i-1],afterV=prev&&!prev.n&&prev.v!=='',afterN=prev&&prev.n;
    let c=y.c.map((o,k)=>{
      let r=CONS[o];
      if(s==='taml'){
        const geminate=y.c.length>1||(prev&&prev.halt&&prev.c[prev.c.length-1]===o)||y.halt&&w[i+1]&&w[i+1].c[0]===o;
        const nas=(prev&&prev.halt&&[0x19,0x1e,0x23,0x28,0x2e].includes(prev.c[0]))||(k>0&&[0x19,0x1e,0x23,0x28,0x2e].includes(y.c[k-1]));
        const soft=!geminate&&i>0||nas;
        if(o===0x15)r=soft?'g':'k';if(o===0x1f)r=soft?'d':'t';if(o===0x24)r=soft?'dh':'th';if(o===0x2a)r=soft?'b':'p';if(o===0x1a)r=nas?'j':geminate?'ch':'s';
      }else if(south){
        if(o===0x24)r='th';
        if(s==='mlym'&&o===0x1f&&y.c.length===1&&afterV)r='d';
      }
      if(s==='beng'&&o===0x2f)r=y.nuk?'y':'j';
      if((s==='beng'||s==='orya'||s==='deva'||s==='guru')&&y.nuk&&(o===0x21||o===0x22))r='r';
      return r;
    });
    for(let k=1;k<c.length;k++)if(c[k]===c[k-1]&&c[k].length>1)c[k-1]=c[k][0];
    if(y.halt&&w[i+1]&&s==='taml'&&w[i+1].c[0]===y.c[0]&&c[0].length>1)c[0]=c[0][0];
    let v=y.v===null?inh:y.v;
    if(y.halt&&s==='mlym'&&i===w.length-1)v='u';
    let n='';
    if(y.n===1)n=w[i+1]?'n':'';
    else if(y.n){const nx=w[i+1]&&w[i+1].c[0];n=nx>=0x2a&&nx<=0x2e||(!w[i+1]&&south)?'m':'n'}
    if(y.add&&w[i+1]&&w[i+1].c.length)n+=CONS[w[i+1].c[0]][0];
    y.r=c.join('')+v+n+(y.h?'h':'');
  });
}
// Same text written in another Indian script: move every letter across the grid.
const FALL={0x16:0x15,0x17:0x15,0x18:0x17,0x1b:0x1a,0x1c:0x1a,0x1d:0x1c,0x20:0x1f,0x21:0x1f,0x22:0x21,0x25:0x24,0x26:0x24,0x27:0x26,0x2b:0x2a,0x2c:0x2a,0x2d:0x2c,0x31:0x30,0x33:0x32,0x34:0x33,0x36:0x38,0x37:0x36,0x29:0x28,0x35:0x2c,0x0e:0x0f,0x12:0x13,0x46:0x47,0x4a:0x4b,0x0d:0x0f,0x11:0x13,0x45:0x47,0x49:0x4b,0x01:0x02,0x70:0x02,0x0b:0x30,0x43:0x41,0x03:0x39};
const real=c=>/\p{L}|\p{M}/u.test(c)&&/\p{Assigned}/u.test(c);
function carry(y,from,to){
  const a=BASE[from],b=BASE[to];
  return [...y.t].map(ch=>{
    if(CHIL[ch]!==undefined)return String.fromCodePoint(b+CHIL[ch],b+VIR);
    let o=ch.codePointAt(0)-a;if(o===0x71)return '';
    if(o===NUK&&!real(String.fromCodePoint(b+o))||(o===NUK&&(to==='mlym'||to==='telu')))return '';
    for(let k=0;k<5;k++){const c=String.fromCodePoint(b+o);if(real(c))return c;if(FALL[o]===undefined)return '';o=FALL[o]}
    return '';
  }).join('');
}
// Teaching order: always the smallest set of new letters that turns the most text native.
// Pass the letters the person already knows as `start`, so a new page continues from there.
function order(doc,start=[]){
  const need=new Map();doc.forEach(d=>d.w&&d.w.forEach(y=>{const p=[...new Set(y.parts)],k=p.sort().join(' ');const e=need.get(k)||{p,n:0};e.n++;need.set(k,e)}));
  const known=new Set(start),steps=[],all=[...need.values()];
  for(;;){let best=null;
    for(const e of all){const m=e.p.filter(x=>!known.has(x));if(!m.length)continue;
      const K=new Set([...known,...m]);let g=0;for(const f of all)if(f.p.some(x=>!known.has(x))&&f.p.every(x=>K.has(x)))g+=f.n;
      const sc=g/m.length;if(!best||sc>best.sc)best={sc,m}}
    if(!best)return steps;best.m.forEach(x=>known.add(x));steps.push(best.m)}
}
// Can this syllable be shown in the real script yet?
const canRead=(y,known)=>y.parts.every(p=>known.has(p));
export {parse,order,carry,canRead,LANG,BASE};
````

## `lib/samples.mjs`

````js
// Every line means: Mother is calling. Come home. The rice is hot. Eat.
// Written by Claude. Get a native speaker to check each one.
export const SAMPLES={
hi:['माँ बुला रही है। घर आ जाओ। चावल गरम है। खाना खा लो।'],
mr:['आई बोलावते आहे. घरी ये. भात गरम आहे. जेवून घे.'],
bn:['মা ডাকছে। বাড়ি এসো। ভাত গরম আছে। খেয়ে নাও।'],
gu:['મા બોલાવે છે. ઘરે આવ. ભાત ગરમ છે. જમી લે.'],
pa:['ਮਾਂ ਬੁਲਾ ਰਹੀ ਹੈ। ਘਰ ਆ ਜਾ। ਚੌਲ ਗਰਮ ਹਨ। ਖਾ ਲੈ।'],
or:['ମା ଡାକୁଛି। ଘରକୁ ଆସ। ଭାତ ଗରମ ଅଛି। ଖାଇ ଦିଅ।'],
ta:['அம்மா கூப்பிடுகிறாள். வீட்டுக்கு வா. சோறு சூடாக இருக்கிறது. சாப்பிடு.'],
te:['అమ్మ పిలుస్తోంది. ఇంటికి రా. అన్నం వేడిగా ఉంది. తిను.'],
kn:['ಅಮ್ಮ ಕರೆಯುತ್ತಿದ್ದಾಳೆ. ಮನೆಗೆ ಬಾ. ಅನ್ನ ಬಿಸಿಯಾಗಿದೆ. ಊಟ ಮಾಡು.'],
ml:['അമ്മ വിളിക്കുന്നു. വീട്ടിലേക്ക് വാ. ചോറ് ചൂടാണ്. കഴിച്ചോ.']};
````

## `tests/engine.test.mjs`

````js
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, order, carry, canRead, LANG } from '../lib/engine.mjs';
import { SAMPLES } from '../lib/samples.mjs';

const say = (text, lang) => parse(text, lang).map(d => d.p ?? d.w.map(y => y.r).join('')).join('');
const SOUND = {
  hi: 'maa bulaa rahee hai। ghar aa jaao। chaaval garam hai। khaanaa khaa lo।',
  mr: 'aaee bolaavte aahe. gharee ye. bhaat garam aahe. jevoon ghe.',
  bn: 'maa daakchhe। baari eso। bhaat gorom aachhe। kheye naao।',
  gu: 'maa bolaave chhe. ghare aav. bhaat garam chhe. jamee le.',
  pa: 'maan bulaa rahee hai। ghar aa jaa। chaul garam han। khaa lai।',
  or: 'maa daakuchhi। gharaku aasa। bhaata garama achhi। khaai dia।',
  ta: 'ammaa kooppidugiraal. veettukku vaa. soru soodaaga irukkiradhu. saappidu.',
  te: 'amma pilusthondi. intiki raa. annam vedigaa undi. thinu.',
  kn: 'amma kareyutthiddaale. manege baa. anna bisiyaagide. oota maadu.',
  ml: 'amma vilikkunnu. veettilekku vaa. choru choodaanu. kazhiccho.',
};
for (const lang of Object.keys(SOUND)) {
  test(`${lang}: sounds right in English letters`, () => assert.equal(say(SAMPLES[lang][0], lang), SOUND[lang]));
  test(`${lang}: splitting loses no characters`, () => {
    const back = parse(SAMPLES[lang][0], lang).map(d => d.p ?? d.w.map(y => y.t).join('')).join('');
    assert.equal(back.normalize('NFC'), SAMPLES[lang][0].normalize('NFC'));
  });
  test(`${lang}: the last step shows everything in the real script`, () => {
    const doc = parse(SAMPLES[lang][0], lang), known = new Set(order(doc).flat());
    assert.ok(doc.every(d => !d.w || d.w.every(y => canRead(y, known))));
  });
}
test('letters already known are not taught again', () => {
  const doc = parse(SAMPLES.te[0], 'te'), first = order(doc).slice(0, 4).flat();
  const rest = order(doc, first).flat();
  assert.ok(first.every(x => !rest.includes(x)));
});
test('Telugu can be shown in Hindi letters', () => {
  const hindi = parse('ఇంటికి రా', 'te').map(d => d.p ?? d.w.map(y => carry(y, LANG.te.s, 'deva')).join('')).join('');
  assert.equal(hindi, 'इंटिकि रा');
});
````

## `scripts/progress.mjs`

````js
// Counts the ticks in ROADMAP.md and rewrites the progress block at the top.
import { readFileSync, writeFileSync } from 'node:fs';
const file = 'ROADMAP.md', START = '<!-- progress:start -->', END = '<!-- progress:end -->';
let md = readFileSync(file, 'utf8');
const body = md.slice(md.indexOf(END) + END.length);
const days = [];
let next = null;
for (const line of body.split('\n')) {
  const day = line.match(/^## (Day \d.*)$/);
  if (day) days.push({ name: day[1], done: 0, all: 0 });
  else if (line.startsWith('## ')) days.push(null);
  const tick = line.match(/^\s*- \[([ xX])\] (.*)$/), now = days.at(-1);
  if (!tick || !now) continue;
  now.all++;
  if (tick[1] !== ' ') now.done++;
  else next ??= tick[2];
}
const real = days.filter(Boolean), sum = k => real.reduce((n, d) => n + d[k], 0);
const bar = d => '█'.repeat(Math.round(d.done / d.all * 10)).padEnd(10, '░');
const block = [START, `**Progress: ${sum('done')} of ${sum('all')} steps done**`, '',
  '| Day | Done | |', '|---|---|---|',
  ...real.map(d => `| ${d.name} | ${d.done} of ${d.all} | ${bar(d)} |`), '',
  `**Next step:** ${next ?? 'everything is ticked'}`, END].join('\n');
md = md.slice(0, md.indexOf(START)) + block + body;
writeFileSync(file, md);
console.log(`${sum('done')} of ${sum('all')} steps done. Next: ${next ?? 'nothing left'}`);
````

## Add these scripts to `package.json`

```json
"test": "node --test tests/*.test.mjs",
"progress": "node scripts/progress.mjs"
```

## `ROADMAP.md`

````markdown
# Dhai Akhar roadmap and checklist

Tick a box only after its check has passed. The hackathon closes at **12 AM on the night of 29 December**. We aim to be finished by 8 PM that day.

Steps marked **You** need a person. Claude Code does the rest.

<!-- progress:start -->
<!-- progress:end -->

## Points tracker

| What | Points | Got it? |
|---|---|---|
| Started: public repo that calls Sarvam | 10 | |
| Building: core feature works on the live link | 30 (replaces the 10) | |
| Shipped: README, live link or video, final form sent | 50 (replaces the 30) | |
| Bulbul, Document AI, Saaras | 10 each | |
| Sarvam 105B, Sarvam Translate | 5 each | |
| A commit on each day, 25 to 29 | 5 a day, plus 15 for all five | |
| Ten Indian languages working | 2 each | |
| Live link | 10 | |
| Demo video | 10 | |
| README with clear setup steps | 5 | |
| Product feedback form | 10 | |
| Social posts | 4 each, up to 5 a day | |

## Day 1 · 25 December: one sentence you can read and hear

### Part A: Accounts and keys
- [ ] **You:** create an empty **public** GitHub repo called `dhai-akhar`
- [ ] **You:** create a Sarvam API key on Indus, the Sarvam dashboard
- [ ] **You:** put the key in `.env.local` as `SARVAM_API_KEY=...`. Never paste it into a chat
- [ ] **You:** have a free Vercel account linked to GitHub

### Part B: Project and engine
- [ ] Set up the Next.js app, `CLAUDE.md`, `ROADMAP.md` and `LOG.md`
- [ ] Add the engine, samples and tests. Check it: `npm test` passes
- [ ] Check that `.env.local` is ignored by git: `git check-ignore .env.local` prints the file name
- [ ] First commit and push

### Part C: The reading screen
- [ ] Show a sample line in English letters, with a language picker for all ten languages
- [ ] "Swap next letter" and "Back" change the line one step at a time
- [ ] Show the new letter with its sound
- [ ] Tapping a word shows how the whole word sounds
- [ ] Check it on a phone-sized screen (360 px wide): nothing is cut off and nothing scrolls sideways

### Part D: Hear it (Bulbul)
- [ ] Tapping a word plays it in that language
- [ ] The same word is never paid for twice: the second tap makes no Sarvam call
- [ ] **You:** listen to three words in a language you speak and say if they sound right

### Part E: Put it online
- [ ] **You:** import the repo in Vercel and add `SARVAM_API_KEY` in its settings
- [ ] Open the live link on a phone. Check it: swap a letter and hear a word

### Part F: Finish the day (before 11:30 PM)
- [ ] **You:** post Checkpoint 1 on Discord with the sketch
- [ ] **You:** send the "Send an update" form with the repo and live link
- [ ] **You:** post on X or LinkedIn, then add the link on the hackathon wall
- [ ] Write today's `LOG.md` entry
- [ ] Commit and push. Check it: GitHub shows a commit dated 25 December

**Day 1 is done when** someone else can open the live link, swap letters in a sentence and hear a word.

## Day 2 · 26 December: a photo becomes a page you can read

### Part A: Photo to text (Document AI)
- [ ] Take a photo or choose a file, and shrink it in the browser before sending
- [ ] Send it to Document AI and show clear waiting, done and failed states
- [ ] Clean the result into plain lines and put them on the reading screen
- [ ] **You:** photograph three printed pages in a language you can check
- [ ] Count the wrong words on each page and write the numbers in `docs/tests.md`
- [ ] Let the person fix a misread word by typing

### Part B: All ten languages
- [ ] Every language shows, swaps and plays its sample line
- [ ] Choose a clear voice for each language. Malayalam and Odia need a separate check
- [ ] Starting letters can also be Hindi, Telugu or any other script the person reads
- [ ] **You:** ask a native speaker to check each sample line. Write who checked which in `docs/tests.md`

### Part C: Protect the credits
- [ ] Sample lines use saved audio, so they work even with no credits left
- [ ] Add a size limit on photos and text, and a daily limit on Sarvam calls
- [ ] Check it: when the limit is reached, the page explains it and the samples still work

### Part D: Finish the day (before 11:30 PM)
- [ ] Draft Checkpoint 2 in `docs/checkpoints/day-2.md` with a screenshot
- [ ] **You:** post the checkpoint, the update form and one social post
- [ ] Write the `LOG.md` entry, commit and push

**Day 2 is done when** a photo of a real page can be read and swapped on the live link.

## Day 3 · 27 December: read it aloud, and it remembers you

### Part A: Read aloud (Saaras)
- [ ] Record a line, up to 25 seconds, with a clear recording state
- [ ] Compare what was heard with the line, and mark each word "read" or "try again"
- [ ] Never say "wrong": the speech model can mishear
- [ ] **You:** read ten lines, five of them with a mistake on purpose. Write how many it judged correctly in `docs/tests.md`
- [ ] Handle a blocked microphone, silence and noise with a plain message

### Part B: Remember the letters
- [ ] Save known letters for each language in the browser
- [ ] A new page starts with the known letters already swapped in
- [ ] A letter missed twice goes back to English letters for a while
- [ ] Add "Start again" for a language

### Part C: Can you read a new word?
- [ ] A short check using words that were not on the page
- [ ] Show the result plainly, such as "4 of 5"

### Part D: Finish the day (before 11:30 PM)
- [ ] Draft Checkpoint 3 with a screenshot or a short clip
- [ ] **You:** post the checkpoint, the update form and one social post
- [ ] Write the `LOG.md` entry, commit and push

**Day 3 is done when** a person can close the app, come back, and carry on with the letters they know.

## Day 4 · 28 December: practice lines and real people

### Part A: Lines made from your letters (Sarvam 105B and Translate)
- [ ] Make a list of common words for each language with Sarvam 105B, and save it in the repo
- [ ] Find the words a person can already read with their letters
- [ ] Ask Sarvam 105B for short lines using only those words
- [ ] Check every line with the engine, and throw away any with an unknown letter
- [ ] "What does it mean?" shows a line in English (Sarvam Translate)

### Part B: Test with real people
- [ ] Prepare a one-page test sheet in `docs/tests.md`
- [ ] **You:** test with 3 to 5 people who speak a language they can't read
- [ ] **You:** write their real scores before and after, and what confused them
- [ ] **You:** ask permission before filming anyone
- [ ] Fix the three things that confused people most

### Part C: Finish the day (before 11:30 PM)
- [ ] Draft Checkpoint 4 with the real results
- [ ] **You:** post the checkpoint, the update form and one social post
- [ ] **You:** fill in the team form if it has been shared on Discord
- [ ] Write the `LOG.md` entry, commit and push

**Day 4 is done when** `docs/tests.md` has real results from at least three people.

## Day 5 · 29 December: finish and submit

### Part A: Polish (morning)
- [ ] Try the whole app on an Android phone, an iPhone if possible, and a laptop
- [ ] Fix every broken or confusing state found
- [ ] Check it: no key, `.env` file or private photo is in the repo or its history

### Part B: README and video (afternoon)
- [ ] README: what it is, who it's for, live link, setup steps, Sarvam products and where each is used, test results, limits
- [ ] Follow the setup steps in a fresh folder. Check it: the app starts
- [ ] Write a 90-second video script
- [ ] **You:** record and upload the video, then add it to the README

### Part C: Submit (before 8 PM)
- [ ] **You:** send the final submission the way Discord explains it. Track: Read More Books
- [ ] **You:** send the last update form with the repo, live link and video
- [ ] **You:** fill in the product feedback form
- [ ] **You:** post the last checkpoint and social post
- [ ] Final `LOG.md` entry, commit, push and tag `v1.0`

**Day 5 is done when** the submission is confirmed and the live link works on a phone that has never opened it.

## If we fall behind
Cut from the top of this list first. Never cut photo to text, swapping, hearing a word or the live link.
1. Lines made by Sarvam 105B
2. Starting from scripts other than English
3. The new-word check
4. Fixing misread words by typing
````

---

Now start with section 1.
