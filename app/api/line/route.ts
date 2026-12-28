import { SarvamAIClient } from "sarvamai";
import { LANGUAGES } from "@/lib/languages.mjs";
import { allow, fail, paused, visitorOf } from "@/lib/limits";
import { isSpeech, isWord, lettersIn } from "@/lib/reading.mjs";

export const maxDuration = 30;

// Asks Sarvam 105B for short lines that use only the words a person can already read.
// Every letter is checked here, and again on the page.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const lang = body?.lang, words = body?.words;
  if (typeof lang !== "string" || !Object.hasOwn(LANGUAGES, lang) || !Array.isArray(words) || words.length < 6 || words.length > 60
    || !words.every((w) => typeof w === "string" && isWord(w, lang))) {
    return fail(400, "There aren't enough words for a line yet.");
  }
  if (paused()) return fail(503, "New lines are switched off right now. You can still read a page of your own.");
  if (!allow("line", visitorOf(request))) return fail(429, "Today's limit for new lines is used up. You can still read a page of your own.");
  const { name } = LANGUAGES[lang as keyof typeof LANGUAGES];
  const client = new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY! });
  const ask = async (content: string, temperature: number, max_tokens: number) => {
    const { choices } = await client.chat.completions(
      // null turns thinking off. The SDK's types don't list it.
      { model: "sarvam-105b", reasoning_effort: null as never, temperature, max_tokens, messages: [{ role: "user", content }] },
      { timeoutInSeconds: 12, maxRetries: 1 },
    );
    return choices[0]?.message.content ?? "";
  };
  try {
    const reply = await ask(`Write 12 short, natural ${name} sentences of 2 to 5 words, the kind a family really says at home. Use only words from this list:\n${words.join(", ")}\nUse many different words from the list. Each one must be correct ${name} and make sense by itself. Reply with one sentence per line in the ${name} script. No numbers, no English, no explanations.`, 0.5, 500);
    const letters = new Set(words.flatMap((w) => lettersIn(w, lang)));
    const lines = [...new Set(reply.split("\n").map((l) => l.replace(/^[\s\d.)*-]+/, "").replace(/[\s*]+$/, "")))]
      .filter((l) => isSpeech(l, lang) && !isWord(l, lang) && lettersIn(l, lang).every((p: string) => letters.has(p)));
    console.log(`[sarvam] line ${lang} ${words.length} words, ${lines.length} usable`);
    if (!lines.length) return Response.json({ lines });
    // A second look, because correct words can still make a silly sentence.
    const best = await ask(`Which of these ${name} sentences are correct and would really be said in daily life? Leave out any that are odd, incomplete or silly.\n${lines.map((l, i) => `${i + 1}. ${l}`).join("\n")}\nReply with only their numbers, the most natural first, separated by commas. If none are good, reply 0.`, 0, 60);
    return Response.json({ lines: (best.match(/\d+/g) ?? []).map((n) => lines[+n - 1]).filter(Boolean) });
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    console.error("[sarvam] line failed", status ?? "", e instanceof Error ? e.message : "");
    return fail(status === 429 ? 429 : 502, "A new line couldn't be written. Wait a moment and try again.");
  }
}
