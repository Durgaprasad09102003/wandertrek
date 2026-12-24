import "server-only";
import { Schema, model, models } from "mongoose";
import { z } from "zod";
const data = new Schema(
  { _id: String, json: String, revision: Number },
  { timestamps: true },
);
export const Store = models.TrekBook || model("TrekBook", data);
export const Counts =
  models.TrekCount ||
  model("TrekCount", new Schema({ _id: String, count: Number }));
const fields = z.record(
  z.string().regex(/^[a-zA-Z0-9 /_-]{1,70}$/),
  z.string().max(12000),
);
export const library = z.object({
  favorites: z.array(z.number().int().min(1).max(25)).max(25),
  library: z.record(
    z.string().regex(/^(?:[1-9]|1[0-9]|2[0-3]):.{1,60}$/),
    z.object({ values: fields, rows: z.array(fields).max(1500) }),
  ),
});
export const settings = z.record(
  z.string().regex(/^(?:[1-9]|1[0-9]|2[0-5])$/),
  z.object({
    enabled: z.boolean(),
    featured: z.boolean(),
    description: z.string().min(1).max(240),
    maintenance: z.string().max(180),
    order: z.number().int().min(0).max(999),
  }),
);
export async function load(id: string) {
  const row = await Store.findById(id);
  return row ? JSON.parse(row.json) : {};
}
export function sameSite(req: Request) {
  const origin = req.headers.get("origin");
  return (
    req.headers.get("content-type")?.startsWith("application/json") &&
    origin &&
    (origin === new URL(req.url).origin || origin === process.env.APP_URL)
  );
}
const buckets = new Map<string, { until: number; n: number }>();
export function allowed(req: Request, max = 60) {
  const now = Date.now(),
    key =
      max +
      ":" +
      (req.headers.get("x-nf-client-connection-ip") ||
        req.headers.get("x-real-ip") ||
        "shared");
  if (buckets.size > 5000)
    for (const [k, b] of buckets) if (b.until < now) buckets.delete(k);
  const item = buckets.get(key);
  if (!item || item.until < now) {
    buckets.set(key, { until: now + 60000, n: 1 });
    return true;
  }
  return ++item.n <= max;
}
