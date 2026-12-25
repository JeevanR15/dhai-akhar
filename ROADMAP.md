# Dhai Akhar roadmap and checklist

Tick a box only after its check has passed. The hackathon closes at **12 AM on the night of 29 December**. We aim to be finished by 8 PM that day.

Steps marked **You** need a person. Claude Code does the rest.

<!-- progress:start -->
**Progress: 18 of 80 steps done**

| Day | Done | |
|---|---|---|
| Day 1 · 25 December: one sentence you can read and hear | 18 of 24 | ████████░░ |
| Day 2 · 26 December: a photo becomes a page you can read | 0 of 16 | ░░░░░░░░░░ |
| Day 3 · 27 December: read it aloud, and it remembers you | 0 of 14 | ░░░░░░░░░░ |
| Day 4 · 28 December: practice lines and real people | 0 of 14 | ░░░░░░░░░░ |
| Day 5 · 29 December: finish and submit | 0 of 12 | ░░░░░░░░░░ |

**Next step:** **You:** listen to three words in a language you speak and say if they sound right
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
- [x] **You:** create an empty **public** GitHub repo called `dhai-akhar`
- [x] **You:** create a Sarvam API key on Indus, the Sarvam dashboard
- [x] **You:** put the key in `.env.local` as `SARVAM_API_KEY=...`. Never paste it into a chat
- [x] **You:** have a free Vercel account linked to GitHub

### Part B: Project and engine
- [x] Set up the Next.js app, `CLAUDE.md`, `ROADMAP.md` and `LOG.md`
- [x] Add the engine, samples and tests. Check it: `npm test` passes
- [x] Check that `.env.local` is ignored by git: `git check-ignore .env.local` prints the file name
- [x] First commit, on this computer
- [x] **You:** push it to GitHub (split from the step above, because you push yourself)

### Part C: The reading screen
- [x] Show a sample line in English letters, with a language picker for all ten languages
- [x] "Swap next letter" and "Back" change the line one step at a time
- [x] Show the new letter with its sound
- [x] Tapping a word shows how the whole word sounds
- [x] Check it on a phone-sized screen (360 px wide): nothing is cut off and nothing scrolls sideways

### Part D: Hear it (Bulbul)
- [x] Tapping a word plays it in that language
- [x] The same word is never paid for twice: the second tap makes no Sarvam call
- [ ] **You:** listen to three words in a language you speak and say if they sound right

### Part E: Put it online
- [x] **You:** import the repo in Vercel and add `SARVAM_API_KEY` in its settings
- [ ] Open the live link on a phone. Check it: swap a letter and hear a word

### Part F: Finish the day (before 11:30 PM)
- [ ] **You:** post Checkpoint 1 on Discord with the sketch
- [ ] **You:** send the "Send an update" form with the repo and live link
- [ ] **You:** post on X or LinkedIn, then add the link on the hackathon wall
- [x] Write today's `LOG.md` entry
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
