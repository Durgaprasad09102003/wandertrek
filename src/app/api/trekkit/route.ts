import { account } from "@/lib/auth/session";
import connectDB from "@/lib/mongodb";
import {
  Store,
  Counts,
  load,
  library,
  settings,
  sameSite,
  allowed,
} from "@/features/trekkit/store";
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET(req: Request) {
  if (!allowed(req)) return reply({ error: true }, 429);
  try {
    await connectDB();
    const a = await account(),
      id = new URL(req.url).searchParams.get("id") || "";
    if (/^(?:[1-9]|1[0-9]|2[0-5])$/.test(id))
      await Counts.updateOne(
        { _id: "tool-" + id },
        { $inc: { count: 1 } },
        { upsert: true },
      );
    const record = a ? await Store.findById("user:" + a.id) : null;
    return reply({
      owner: a?.id,
      revision: record?.revision || 0,
      config: await load("config"),
      reference: await load("reference"),
      member: !!a,
      ...(record ? JSON.parse(record.json) : {}),
    });
  } catch {
    return reply({ error: true }, 503);
  }
}
export async function PUT(req: Request) {
  if (!sameSite(req) || !allowed(req, 100)) return reply({}, 403);
  const a = await account(),
    admin = new URL(req.url).searchParams.has("admin");
  if (!a || (admin && !a.admin)) return reply({}, 403);
  if (Number(req.headers.get("content-length")) > 500000) return reply({}, 413);
  const raw = await req.text();
  if (raw.length > 500000) return reply({}, 413);
  const parsed = (admin ? settings : library).safeParse(
    await Promise.resolve()
      .then(() => JSON.parse(raw))
      .catch(() => null),
  );
  if (!parsed.success) return reply({}, 400);
  if (!admin) {
    if (req.headers.get("x-trek-owner") !== a.id) return reply({}, 403);
    const revision = Number(req.headers.get("if-match"));
    if (!Number.isSafeInteger(revision) || revision < 0) return reply({}, 400);
    try {
      const result = await Store.updateOne(
        { _id: "user:" + a.id, revision: revision || { $in: [0, null] } },
        { $set: { json: JSON.stringify(parsed.data) }, $inc: { revision: 1 } },
        { upsert: revision === 0 },
      );
      return result.modifiedCount || result.upsertedCount
        ? reply({ ok: true })
        : reply({}, 409);
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return reply({}, 409);
      return reply({}, 503);
    }
  }
  await Store.updateOne(
    { _id: "config" },
    { $set: { json: JSON.stringify(parsed.data) } },
    { upsert: true },
  );
  return reply({ ok: true });
}
