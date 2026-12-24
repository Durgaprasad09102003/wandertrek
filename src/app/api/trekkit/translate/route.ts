import { account } from "@/lib/auth/session";
import { sameSite, allowed } from "@/features/trekkit/store";
import { z } from "zod";
export async function POST(req: Request) {
  if (!(await account())) return Response.json({}, { status: 401 });
  if (!sameSite(req) || !allowed(req, 10))
    return Response.json({}, { status: 403 });
  const host = process.env.LIBRETRANSLATE_API_URL;
  if (!host) return Response.json({}, { status: 503 });
  try {
    const language = z.number().int().min(1).max(4),
      codes = ["", "en", "hi", "te", "es"];
    const { q, source, target } = z
      .object({
        q: z.string().min(1).max(1000),
        source: language,
        target: language,
      })
      .parse(await req.json());
    const response = await fetch(new URL("/translate", host), {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q,
        source: codes[source],
        target: codes[target],
        api_key: process.env.LIBRETRANSLATE_API_KEY,
      }),
      signal: AbortSignal.timeout(9000),
    });
    return Response.json(
      z.object({ translatedText: z.string() }).parse(await response.json()),
    );
  } catch {
    return Response.json({}, { status: 502 });
  }
}
