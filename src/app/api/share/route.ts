import { db, schema } from "@/lib/db";
import { validLogin } from "@/lib/wrap";

const CHANNELS = new Set(["instagram", "x", "linkedin", "download", "download-x", "copy"]);

/** Share analytics (sendBeacon). Tells us which cards actually go viral. */
export async function POST(req: Request) {
  try {
    const { login, card, channel } = JSON.parse(await req.text());
    if (typeof login !== "string" || !validLogin(login) || typeof card !== "string" || card.length > 32 || !CHANNELS.has(channel)) return new Response(null, { status: 400 });
    await db.insert(schema.shareEvents).values({ loginLc: login.toLowerCase(), card, channel });
  } catch {
    return new Response(null, { status: 400 });
  }
  return new Response(null, { status: 204 });
}
