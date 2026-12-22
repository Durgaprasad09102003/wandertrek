import { isDatabaseUnavailable, unavailableResponse } from "@/lib/database-errors";
import { z } from "zod";
import { after } from "next/server";
import { cookies } from "next/headers";
import User from "@/models/User";
import { Support, Session, Activity, Cleanup } from "@/models/Account";
import { forms, sections, supportCategories, type Values } from "@/features/settings/config";
import { parseForm, phone, username } from "@/features/settings/schema";
import { Issue, ensure } from "@/lib/auth/mail";
import { requireCurrent, snapshot } from "./data";
import { activity } from "@/lib/auth/session";
import { image, uploadAvatar, flush } from "./media";
import { limit, scope, take, put } from "@/lib/auth/verification";
import { security, identify } from "./security";
import { deletion } from "./deletion";
async function processRequest(req: Request, path: string) {
  const a = await requireCurrent();
  const { id, sid, user: u } = a;
  const method = req.method,
    url = new URL(req.url);
  await limit("settings:" + id, 150, 60);
  if (method !== "GET") {
    const origin = req.headers.get("origin");
    ensure(!origin || origin === url.origin || origin === process.env.APP_URL, "Invalid origin.", 403);
    ensure(req.headers.get("sec-fetch-site") !== "cross-site", "Cross-site request refused.", 403);
    ensure(Number(req.headers.get("content-length") || 0) < 6 * 1024 * 1024, "File too large.", 413);
  }
  const key = Object.hasOwn(sections, path) ? sections[path] : undefined;
  const update = async (values: Record<string, unknown>) => {
    await User.updateOne({ _id: id }, values, { runValidators: true });
    return { ok: true };
  };
  if (method === "GET") {
    if (path === "username/check") {
      const name = username.parse(url.searchParams.get("username"));
      return { available: !(await User.exists({ _id: { $ne: id }, username: name })) };
    }
    if (path === "sessions") {
      const list = await Session.find({ userId: id, expiresAt: { $gt: new Date() } }).sort({
        lastActive: -1,
      });
      return list.map((s) => ({
        id: String(s._id),
        device: s.device,
        method: s.method,
        createdAt: s.createdAt,
        lastActive: s.lastActive,
        current: String(s._id) === sid,
      }));
    }
    if (path === "login-activity")
      return Activity.find({ userId: id })
        .select("event device createdAt")
        .sort({ createdAt: -1 })
        .limit(25);
    if (path === "support/my-requests")
      return Support.find({ userId: id })
        .select("subject category status createdAt")
        .sort({ createdAt: -1 })
        .limit(25);
    if (path === "data/export") {
      await take(scope(id, sid, "export"));
      return {
        ...(await snapshot(a)),
        support: await Support.find({ userId: id }).select(
          "subject category status description createdAt -_id",
        ),
      };
    }
    if (key && path !== "profile") return u[key] || {};
    if (["profile", "account", "connected-accounts"].includes(path)) return snapshot(a);
  }
  if (path === "avatar" && ["DELETE", "POST"].includes(method)) {
    await limit("avatar:" + id, 10, 3600);
    const avatar =
      method === "POST"
        ? await uploadAvatar((await req.formData()).get("file"))
        : { avatar: "", avatarPublicId: "" };
    await update({ $set: avatar });
    if (u.avatarPublicId) {
      await Cleanup.updateOne(
        { publicId: u.avatarPublicId },
        { $setOnInsert: { publicId: u.avatarPublicId } },
        { upsert: true },
      );
      after(flush);
    }
    return avatar.avatar ? { avatar: avatar.avatar } : { ok: true };
  }
  if (path === "support" && method === "POST") {
    await limit("support:" + id, 8, 3600);
    const form = await req.formData();
    const values = z
      .object({
        subject: z.string().trim().min(2).max(180),
        category: z.enum(supportCategories),
        description: z.string().trim().min(4).max(5000),
      })
      .parse(Object.fromEntries(form));
    const file = form.get("file");
    const attachment = file instanceof File && file.size ? await image(file, 1600) : undefined;
    await Support.create({
      ...values,
      userId: id,
      attachment,
      mime: attachment ? "image/webp" : undefined,
    });
    return { ok: true };
  }
  if (method === "DELETE" && path === "history") {
    const kind = url.searchParams.get("kind");
    return update({
      $set:
        kind === "search"
          ? { searchHistory: [] }
          : kind === "views"
            ? { recentPlaces: [] }
            : { searchHistory: [], recentPlaces: [] },
    });
  }
  if (method === "DELETE" && /^sessions\/[a-f0-9]{24}$/.test(path)) {
    const token = path.split("/")[1];
    await Session.deleteOne({ _id: token, userId: id });
    if (sid === token) (await cookies()).delete("authToken");
    return { logout: sid === token };
  }
  if (method !== "PATCH" && method !== "POST") throw new Issue("Unknown request.", 404);
  const text = await req.text();
  ensure(text.length < 50000, "Request too large.", 413);
  const b = z.record(z.string(), z.unknown()).parse(text ? JSON.parse(text) : {});
  if (method === "PATCH") {
    if (path === "profile" || path === "phone") {
      if (path === "profile" && b.username === u.username) delete b.username;
      const fields =
        path === "phone"
          ? ({ phoneNumber: phone.parse(b.phoneNumber) } as Values)
          : parseForm("profile", b);
      const unset: Record<string, number> = {};
      if (fields.phoneNumber !== undefined && fields.phoneNumber !== u.phoneNumber)
        unset.phoneVerifiedAt = 1;
      if (fields.username === "") {
        delete fields.username;
        unset.username = 1;
      }
      if (fields.username && (await User.exists({ _id: { $ne: id }, username: fields.username })))
        throw new Issue("Username unavailable.", 409);
      return update({ $set: fields, $unset: unset });
    }
    ensure(key && forms[key], "Unknown section.", 404);
    const prefs = parseForm(key, b);
    const set: Record<string, unknown> = { [key]: prefs };
    if (path === "privacy" && !prefs.Storehistory) {
      set.searchHistory = [];
      set.recentPlaces = [];
    }
    return update({ $set: set });
  }
  if (path === "history") {
    if (!u.privacyPreferences?.Storehistory) return { ok: true };
    const item = z.string().trim().min(1).max(120).parse(b.value);
    const field = b.type === "search" ? "searchHistory" : "recentPlaces";
    return update({ $push: { [field]: { $each: [item], $position: 0, $slice: 20 } } });
  }
  if (path === "sessions/revoke-all") {
    const all = b.others !== true;
    await Session.deleteMany({ userId: id, ...(all ? {} : { _id: { $ne: sid } }) });
    if (all) (await cookies()).delete("authToken");
    await activity(id, all ? "All devices signed out" : "Other devices signed out");
    return { logout: all };
  }
  if (path === "data/export") {
    await identify(a, b);
    await put(scope(id, sid, "export"), "", "", 60);
    await activity(id, "Personal data export authorized");
    return { ok: true };
  }
  if (path.startsWith("delete-account/")) return deletion(a, path.slice(15), b);
  const result = await security(a, path, b);
  if (result) return result;
  throw new Issue("Unknown action.", 404);
}
export async function handle(req: Request, path: string) {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    return Response.json(await processRequest(req, path), { headers });
  } catch (e) {
    if (isDatabaseUnavailable(e)) return unavailableResponse();
    const conflict = (e as { code?: number }).code === 11000;
    const error =
      e instanceof Issue
        ? e.message
        : e instanceof z.ZodError
          ? e.issues[0]?.message
          : conflict
            ? "That value is unavailable."
            : e instanceof SyntaxError
              ? "Invalid input."
              : "Unable to complete your request.";
    return Response.json(
      { error },
      {
        status:
          e instanceof Issue
            ? e.status
            : conflict
              ? 409
              : e instanceof SyntaxError || e instanceof z.ZodError
                ? 400
                : 500,
        headers,
      },
    );
  }
}
