import { isDatabaseUnavailable, unavailableResponse } from "@/lib/database-errors";
import { Problem } from "./validate";
import { getCurrentUser, isAdmin } from "@/lib/auth/access";
import connectDB from "@/lib/mongodb";
const buckets = new Map<string, { count: number; until: number }>();
export async function handle(req: Request, admin: boolean, run: () => Promise<unknown>, status = 200) {
  try {
    const key =
      (admin ? "admin:" : "public:") +
      (req.headers.get("x-nf-client-connection-ip") ||
        req.headers.get("x-real-ip") ||
        req.headers.get("x-forwarded-for")?.split(",")[0] ||
        "local");
    const now = Date.now();
    if (buckets.size > 5000) for (const [k, b] of buckets) if (b.until < now) buckets.delete(k);
    const bucket = buckets.get(key);
    if (!bucket || now >= bucket.until) buckets.set(key, { count: 1, until: now + 60000 });
    else if (++bucket.count > (admin ? 100 : 180)) throw new Problem("Try again in a minute", 429);
    if (Number(req.headers.get("content-length")) > 6 * 1024 * 1024)
      throw new Problem("Request too large", 413);
    if (!admin && !(await getCurrentUser())) throw new Problem("Sign-in required", 401);
    if (admin) {
      if (!(await isAdmin())) throw new Problem("Admin sign-in required", 403);
      const origin = req.headers.get("origin");
      if (
        req.method !== "GET" &&
        origin &&
        origin !== new URL(req.url).origin &&
        origin !== process.env.APP_URL
      )
        throw new Problem("Invalid origin", 403);
    }
    await connectDB();
    const result = await run();
    if (result instanceof Response) return result;
    return Response.json(result, { status, headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    if (isDatabaseUnavailable(e)) return unavailableResponse();
    const duplicate = (e as { code?: number })?.code === 11000;
    return Response.json(
      {
        error:
          e instanceof Problem ? e.message : duplicate ? "Already exists" : "Unable to complete request",
      },
      { status: e instanceof Problem ? e.status : duplicate ? 409 : 500 },
    );
  }
}
export async function body(req: Request) {
  const text = await req.text();
  if (text.length > 750000) throw new Problem("Request too large", 413);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Problem("Invalid JSON");
  }
}
