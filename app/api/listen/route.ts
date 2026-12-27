import { SarvamAIClient } from "sarvamai";
import { LANGUAGES } from "@/lib/languages.mjs";
import { allow, fail, paused, visitorOf } from "@/lib/limits";

export const maxDuration = 30;

const MAX_BYTES = 2_000_000; // 25 seconds is well under this
const TYPES = ["audio/webm", "audio/mp4", "audio/ogg", "audio/wav", "audio/mpeg"];

// Turns a short recording into words. The recording is passed on to Sarvam and not kept.
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const sound = form?.get("sound"), lang = form?.get("lang");
  if (!(sound instanceof File) || typeof lang !== "string" || !Object.hasOwn(LANGUAGES, lang)) {
    return fail(400, "There was no recording to check. Try again.");
  }
  const type = sound.type.split(";")[0];
  if (!TYPES.includes(type) || !sound.size || sound.size > MAX_BYTES) return fail(413, "That recording can't be used. Try a shorter one.");
  if (paused()) return fail(503, "Checking your reading is switched off right now. You can still swap letters and listen.");
  if (!allow("listen", visitorOf(request))) {
    return fail(429, "Today's limit for reading aloud is used up. You can still swap letters and listen.");
  }
  try {
    const client = new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY! });
    // No keyterms: telling the model the expected words would make it hear them even when they weren't said.
    const { transcript } = await client.speechToText.transcribe(
      {
        file: new File([await sound.arrayBuffer()], `reading.${type.split("/")[1]}`, { type }),
        model: "saaras:v4",
        mode: "verbatim",
        language_code: LANGUAGES[lang as keyof typeof LANGUAGES].sarvam as "te-IN",
      },
      { timeoutInSeconds: 25, maxRetries: 1 },
    );
    console.log(`[sarvam] listen ${lang} ${sound.size} bytes`);
    return Response.json({ heard: transcript ?? "" });
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    console.error("[sarvam] listen failed", status ?? "", e instanceof Error ? e.message : "");
    if (status === 429) return fail(429, "Too many people are reading aloud. Wait a minute and try again.");
    return fail(502, "Your reading couldn't be checked. Try again.");
  }
}
