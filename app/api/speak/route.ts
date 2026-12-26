import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import { SarvamAIClient, type SarvamAI } from "sarvamai";
import { LANGUAGES } from "@/lib/languages.mjs";
import { allow, fail, paused, visitorOf } from "@/lib/limits";
import { isSpeech } from "@/lib/reading.mjs";
import { isVoice } from "@/lib/voices.mjs";

export const maxDuration = 30;

const OVER = "over today's limit";

// Says one word or one sentence. Nothing longer, because the live link is public.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const lang = body?.lang, text = body?.text;
  if (typeof lang !== "string" || typeof text !== "string" || !Object.hasOwn(LANGUAGES, lang) || !isSpeech(text, lang)) {
    return fail(400, "This text can't be played.");
  }
  const { sarvam, voice } = LANGUAGES[lang as keyof typeof LANGUAGES];
  const speaker = body.voice ?? voice;
  if (!isVoice(speaker)) return fail(400, "That voice isn't in the list. Choose another one.");
  if (paused()) return fail(503, "Sound is switched off right now. You can still swap letters.");

  const who = visitorOf(request);

  // Kept by language, voice and text, so the same words are not paid for twice.
  // Only a new sound reaches this function, so only new sounds count towards the daily limit.
  const speak = unstable_cache(
    async (language: string, speaker: string, text: string) => {
      if (!allow("speech", who, text.length)) throw new Error(OVER);
      const id = createHash("sha1").update(text).digest("hex").slice(0, 8);
      console.log(`[sarvam] speak ${language} ${speaker} ${text.length} characters (${id})`);
      const client = new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY! });
      const result = await client.textToSpeech.convert(
        {
          text,
          language_code: language as SarvamAI.TextToSpeechLanguage,
          model: "bulbul:v4-flash",
          speaker: speaker as SarvamAI.TextToSpeechSpeaker, // the newest voices are not in the SDK's types yet
          output_audio_codec: "mp3",
        },
        { timeoutInSeconds: 20, maxRetries: 1 },
      );
      if (!result.audios?.[0]) throw new Error("Sarvam returned no audio");
      return result.audios[0];
    },
    ["speak-v2"],
    { revalidate: false },
  );

  try {
    const audio = await speak(sarvam, speaker, text);
    return new Response(Buffer.from(audio, "base64"), { headers: { "Content-Type": "audio/mpeg" } });
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    const message = e instanceof Error ? e.message : "";
    if (message === OVER) return fail(429, "Today's limit for new sounds is used up. The sample still plays in its first voice.");
    console.error("[sarvam] speak failed", status ?? "", message);
    if (status === 429) return fail(429, "Too many people are listening. Wait a minute and try again.");
    return fail(502, "The sound didn't load. Try again, or choose another voice.");
  }
}
