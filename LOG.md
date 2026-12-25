# Daily log

Each evening: what works now, what broke and how it was fixed, credits used, and what is first tomorrow.

## Day 1 · 25 December

**Works now:** a sample line in all ten languages, opening about half swapped. "Swap next letter" and "Back" move one step at a time, with the new letter and its sound shown. Tapping a word plays it with Bulbul (v4 Flash; v3 for Odia and Malayalam).

**Broke, and how it was fixed:**
- The black marker on a new letter cut off the bottom of joined letters such as మ్మ. It now has more room.
- A `.gitignore` edit had stopped hiding `.env.local`. It was put back before anything was pushed.

**Live link:** https://dhai-akhar.vercel.app/ swaps letters and plays a word (checked in a phone-sized browser window).

**Not done or not checked:** a real phone, and whether the voices sound right. No native speaker has checked the sample lines.

**Credits used:** about 31 characters of speech, one short word per language. Roughly ₹0.06 at the Bulbul v4 Flash price; the v3 price was not checked.

**First tomorrow:** photo to text with Document AI.
