import { unstable_cache } from "next/cache";
import { SarvamAIClient } from "sarvamai";
import { LANGUAGES } from "@/lib/languages.mjs";
import { allow, fail, paused, visitorOf } from "@/lib/limits";
import { isPassage } from "@/lib/reading.mjs";

export const maxDuration = 30;

const OVER = "over today's limit";

// What a few sentences mean in English.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const lang = body?.lang, text = body?.text;
  if (typeof lang !== "string" || typeof text !== "string" || !Object.hasOwn(LANGUAGES, lang) || !isPassage(text, lang)) {
    return fail(400, "This text can't be translated.");
  }
  if (paused()) return fail(503, "Meanings are switched off right now. You can still read and listen.");
  const who = visitorOf(request);
  // Kept by language and text, so the same words are not paid for twice.
  const translate = unstable_cache(
    async (language: string, text: string) => {
      if (!allow("meaning", who, text.length)) throw new Error(OVER);
      console.log(`[sarvam] meaning ${language} ${text.length} characters`);
      const client = new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY! });
      const { translated_text } = await client.text.translate(
        { input: text, source_language_code: language as "te-IN", target_language_code: "en-IN", model: "sarvam-translate:v1" },
        { timeoutInSeconds: 20, maxRetries: 1 },
      );
      if (!translated_text) throw new Error("Sarvam returned no translation");
      return translated_text;
    },
    ["meaning-v1"],
    { revalidate: false },
  );
  try {
    return Response.json({ meaning: await translate(LANGUAGES[lang as keyof typeof LANGUAGES].sarvam, text) });
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode, message = e instanceof Error ? e.message : "";
    if (message === OVER) return fail(429, "Today's limit for meanings is used up. You can still read and listen.");
    console.error("[sarvam] meaning failed", status ?? "", message);
    return fail(status === 429 ? 429 : 502, "The meaning didn't load. Wait a moment and try again.");
  }
}
