import { SarvamAIClient, type SarvamAI } from "sarvamai";
import { LANGUAGES } from "@/lib/languages.mjs";
import { fail, paused } from "@/lib/limits";
import { pageText } from "@/lib/reading.mjs";

export const maxDuration = 30;

// Is the page read yet? Answers waiting, failed, or done with the clean text.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = new URL(request.url).searchParams.get("lang") ?? "";
  if (!/^[\w-]{8,80}$/.test(id) || !Object.hasOwn(LANGUAGES, lang)) return fail(400, "That page can't be found.");
  if (paused()) return fail(503, "Reading photos is switched off right now.");
  const failed = (error: string) => Response.json({ state: "failed", error });
  try {
    const client = new SarvamAIClient({ apiSubscriptionKey: process.env.SARVAM_API_KEY! });
    const { status } = await client.docAi.getStatus(id);
    if (status === "failed" || status === "rejected") {
      return failed("Sarvam couldn't read that photo. Try again in better light, with the page flat and filling the picture.");
    }
    if (status !== "completed" && status !== "partially_completed") return Response.json({ state: "waiting" });
    const results = (await client.docAi.getResults(id, { format: "json" })) as SarvamAI.DocAiParseResults;
    const blocks = (results.documents ?? []).flatMap((d) => d.pages ?? []).flatMap((p) => p.blocks ?? []);
    const text = pageText(blocks, lang);
    if (!text) {
      const { name } = LANGUAGES[lang as keyof typeof LANGUAGES];
      return Response.json({ state: "empty", error: `No ${name} text was found on that page. Check the language at the top, or try a clearer picture.` });
    }
    // Where each piece of text sits, so a book page can be shown as it is with only its words changed.
    const places = [...blocks].filter((b) => b.text && b.bbox_norm?.length === 4).sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0))
      .map((b) => ({ text: b.text, tag: b.layout_tag ?? "", box: b.bbox_norm }));
    return Response.json({ state: "done", text, blocks: places });
  } catch (e) {
    console.error("[sarvam] page check failed", (e as { statusCode?: number }).statusCode ?? "", e instanceof Error ? e.message : "");
    return fail(502, "Checking the page didn't work.");
  }
}
