// Daily limits on paid Sarvam calls. The counts live in memory, so each server copy keeps its own
// and a restart clears them. SARVAM_PAUSED=1 stops every paid call at once.
const LIMITS = {
  word: { visitor: 200, everyone: 1000 }, // words outside the samples
  photo: { visitor: 8, everyone: 40 },
};
let day = "";
const used = new Map<string, number>();

export const paused = () => !process.env.SARVAM_API_KEY || process.env.SARVAM_PAUSED === "1";

// Counts one use. Returns false when today's limit is reached.
export function allow(kind: keyof typeof LIMITS, request: Request) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    used.clear();
  }
  const visitor = `${kind}:${request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local"}`;
  const mine = used.get(visitor) ?? 0, all = used.get(kind) ?? 0;
  if (mine >= LIMITS[kind].visitor || all >= LIMITS[kind].everyone) return false;
  used.set(visitor, mine + 1);
  used.set(kind, all + 1);
  return true;
}

export const fail = (status: number, error: string) => Response.json({ error }, { status });
