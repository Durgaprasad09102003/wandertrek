import { account } from "@/lib/auth/session";
import { Store, sameSite, allowed } from "@/features/trekkit/store";
import { z } from "zod";
const text = z.string().trim().min(1).max(240);
const schema = z.object({
  plugs: z.record(
    z.string().regex(/^[\p{L} .'-]{1,60}$/u),
    z.tuple([
      z.string().regex(/^[A-O]( [A-O])*$/),
      z.number().int().min(90).max(260),
      z.enum(["50", "60", "50 / 60"]),
    ]),
  ),
  contacts: z
    .array(
      z.tuple([
        text,
        z.string().regex(/^\d{2,10}$/),
        z.url({ protocol: /^https$/ }),
      ]),
    )
    .min(1)
    .max(500),
  phrases: z.array(z.array(text).length(5)).min(1).max(500),
});
export async function PUT(req: Request) {
  if (!sameSite(req) || !allowed(req, 8) || !(await account())?.admin)
    return Response.json({}, { status: 403 });
  if (Number(req.headers.get("content-length")) > 250000)
    return Response.json({}, { status: 413 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (
    !parsed.success ||
    !Object.hasOwn(parsed.data.plugs, "India") ||
    !Object.hasOwn(parsed.data.plugs, "United States")
  )
    return Response.json({}, { status: 400 });
  await Store.updateOne(
    { _id: "reference" },
    { $set: { json: JSON.stringify(parsed.data) } },
    { upsert: true },
  );
  return Response.json({ ok: true });
}
