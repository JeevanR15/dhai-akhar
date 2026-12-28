// Daily limits on paid Sarvam calls. The counts live in memory, so each server copy keeps its own
// and a restart clears them. SARVAM_PAUSED=1 stops every paid call at once.
const LIMITS = {
  speech: { visitor: 3000, everyone: 15000 }, // characters, about ₹2 for 1,000
  photo: { visitor: 20, everyone: 100 }, // photos and book pages, ₹0.50 each
  listen: { visitor: 30, everyone: 150 }, // recordings, about ₹0.20 each
  line: { visitor: 40, everyone: 400 }, // new practice lines, about ₹0.01 each
  meaning: { visitor: 2500, everyone: 10000 }, // characters, about ₹2 for 1,000
};
let day = "";
const used = new Map<string, number>();

export const paused = () => !process.env.SARVAM_API_KEY || process.env.SARVAM_PAUSED === "1";

export const visitorOf = (request: Request) => request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";

// Counts a use. Returns false when it would go over today's limit.
export function allow(kind: keyof typeof LIMITS, who: string, amount = 1) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    used.clear();
  }
  const visitor = `${kind}:${who}`;
  const mine = used.get(visitor) ?? 0, all = used.get(kind) ?? 0;
  if (mine + amount > LIMITS[kind].visitor || all + amount > LIMITS[kind].everyone) return false;
  used.set(visitor, mine + amount);
  used.set(kind, all + amount);
  return true;
}

export const fail = (status: number, error: string) => Response.json({ error }, { status });
