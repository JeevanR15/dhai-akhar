import { createHash } from "node:crypto";
import { SarvamAIClient } from "sarvamai";
import { LANGUAGES } from "@/lib/languages.mjs";
import { allow, fail, paused, visitorOf } from "@/lib/limits";

export const maxDuration = 60;

const MAX_BYTES = 4_000_000; // Vercel refuses bodies over about 4.5 MB

// Starts reading a photo of a page. The answer is a job id to ask about later.
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const photo = form?.get("photo"), lang = form?.get("lang");
  if (!(photo instanceof File) || typeof lang !== "string" || !Object.hasOwn(LANGUAGES, lang)) {
    return fail(400, "Choose a photo of a page first.");
  }
  if (photo.type !== "image/jpeg" || photo.size > MAX_BYTES) return fail(413, "That photo is too big. Try a smaller one.");
  if (paused()) return fail(503, "Reading photos is switched off right now. You can still paste text or use the sample.");
  if (!allow("photo", visitorOf(request))) {
    return fail(429, "Today's limit for new pages is used up. Pages you have already read still open, and you can paste text.");
  }
  try {
    const bytes = Buffer.from(await photo.arrayBuffer());
    const language = LANGUAGES[lang as keyof typeof LANGUAGES].sarvam;
    const client = new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY! });
    const job = await client.docAi.parse(
      {
        // The same photo gets the same key, so sending it twice is not paid for twice.
        "Idempotency-Key": createHash("sha256").update(bytes).update(language).digest("hex"),
        file: [new File([bytes], "page.jpg", { type: "image/jpeg" })],
        language,
        output_format: "md",
        content_type: "printed",
        auto_orient: true,
      },
      { timeoutInSeconds: 50, maxRetries: 1 },
    );
    console.log(`[sarvam] photo ${language} ${bytes.length} bytes, job ${job.job_id}`);
    return Response.json({ id: job.job_id });
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    console.error("[sarvam] photo failed", status ?? "", e instanceof Error ? e.message : "");
    if (status === 429) return fail(429, "Too many photos are being read. Wait a minute and try again.");
    return fail(502, "The photo couldn't be sent. Try again.");
  }
}
