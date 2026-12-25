import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { SarvamAIClient, type SarvamAI } from "sarvamai";
import { LANGUAGES } from "@/lib/languages.mjs";
import { lesson, native, wordsIn } from "@/lib/reading.mjs";
import { SAMPLES } from "@/lib/samples.mjs";

export const maxDuration = 30;

type Code = keyof typeof LANGUAGES;

// The live link is public, so for now it only says words from our own sample lines.
const allowed = new Map(
  (Object.keys(LANGUAGES) as Code[]).map((lang) => [
    lang as string,
    new Set<string>(wordsIn(lesson(SAMPLES[lang][0], lang).doc).map(native)),
  ]),
);

// Kept by language, model, voice and text, so the same word is not paid for twice.
const speak = unstable_cache(
  async (language: string, model: string, speaker: string, text: string) => {
    const id = createHash("sha1").update(text).digest("hex").slice(0, 8);
    console.log(`[sarvam] speak ${language} ${speaker} ${text.length} characters (${id})`);
    const client = new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY! });
    const result = await client.textToSpeech.convert(
      {
        text,
        language_code: language as SarvamAI.TextToSpeechLanguage,
        model: model as SarvamAI.TextToSpeechModel,
        speaker: speaker as SarvamAI.TextToSpeechSpeaker,
        output_audio_codec: "mp3",
      },
      { timeoutInSeconds: 20, maxRetries: 1 },
    );
    if (!result.audios?.[0]) throw new Error("Sarvam returned no audio");
    return result.audios[0];
  },
  ["speak-v1"],
  { revalidate: false },
);

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const lang = body?.lang, text = body?.text;
  if (typeof lang !== "string" || typeof text !== "string" || !allowed.get(lang)?.has(text)) {
    return fail(400, "This word can't be played yet.");
  }
  if (!process.env.SARVAM_API_KEY || process.env.SARVAM_PAUSED === "1") {
    return fail(503, "Sound is switched off right now. You can still swap letters.");
  }
  const { sarvam, model, voice } = LANGUAGES[lang as Code];
  try {
    const audio = await speak(sarvam, model, voice, text);
    return new Response(Buffer.from(audio, "base64"), { headers: { "Content-Type": "audio/mpeg" } });
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    console.error("[sarvam] speak failed", status ?? "", e instanceof Error ? e.message : "");
    if (status === 429) return fail(429, "Too many people are listening. Wait a minute and tap again.");
    return fail(502, "The sound didn't load. Tap the word to try again.");
  }
}
