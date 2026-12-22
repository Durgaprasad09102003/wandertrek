import { groups, choices, flat, videoId, type Row, type Field } from "./fields";
export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Problem("Expected an object");
  return value as Record<string, unknown>;
}
export function validateField(f: Field, value: string) {
  const t = f.type;
  if (!value) return "";
  if (value.length > (t === "long" ? 15000 : 1000)) return "Too long";
  if (choices[t] && !choices[t].includes(value)) return "Choose a listed option";
  if (t === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "Enter a date";
  if (t === "currency" && !/^[A-Z]{3}$/.test(value)) return "Use a three-letter currency code";
  if (t === "video" && !videoId(value)) return "Enter a valid YouTube URL";
  if (["url", "image"].includes(t)) {
    try {
      const u = new URL(value);
      if (
        u.protocol !== "https:" ||
        u.username ||
        u.password ||
        !u.hostname.includes(".") ||
        /^[\d.]+$/.test(u.hostname)
      )
        return "Use a public HTTPS address";
    } catch {
      return "Invalid URL";
    }
  }
  if (["latitude", "longitude", "number"].includes(t)) {
    const n = Number(value),
      max = t === "latitude" ? 90 : t === "longitude" ? 180 : 1e10;
    if (!/^-?\d+(\.\d+)?$/.test(value) || Math.abs(n) > max || (t === "number" && n < 0))
      return "Number outside allowed range";
  }
  return "";
}
export function clean(input: unknown) {
  const src = object(input),
    out: Record<string, unknown> = {};
  for (const key of ["tags", "categories"]) {
    if (src[key] === undefined) continue;
    const items = src[key];
    if (
      !Array.isArray(items) ||
      items.length > 60 ||
      items.some((v) => typeof v !== "string" || !v.trim() || v.length > 80)
    )
      throw new Problem("Invalid " + key);
    out[key] = Array.from(new Set(items.map((v) => v.trim())));
  }
  for (const g of groups) {
    const root = flat.includes(g.key);
    if (!root && src[g.key] === undefined) continue;
    const data = root ? [src] : g.repeat ? src[g.key] : [src[g.key]];
    if (!Array.isArray(data) || data.length > 150) throw new Problem("Invalid " + g.label);
    const list: Row[] = [];
    for (const raw of data) {
      const item = object(raw),
        row: Row = {};
      for (const f of g.fields) {
        const v = item[f.key];
        if (v === undefined || f.type === "list") continue;
        if (f.type === "flag") {
          if (typeof v !== "boolean") throw new Problem(f.label);
          out[f.key] = v;
          continue;
        }
        if (typeof v !== "string" && typeof v !== "number") throw new Problem("Invalid " + f.label);
        const val = String(v).trim(),
          error = validateField(f, val);
        if (error) throw new Problem(g.label + " / " + f.label + ": " + error);
        if (root) out[f.key] = val;
        else row[f.key] = val;
      }
      if (root) continue;
      if (g.key === "gallery" && !row.url && !row.placeRef) continue;
      if (g.key === "youtubeVideos" && !row.url) continue;
      if (row.placeRef && row.url) throw new Problem("Choose a Google photo or a licensed URL");
      if (row.photoIndex && (!Number.isInteger(+row.photoIndex) || +row.photoIndex > 9))
        throw new Problem("Invalid Google photo position");
      if (g.fixed && !g.fixed.includes(row.name)) throw new Problem(g.label);
      if (row.placeRef && !/^[\w-]{5,250}$/.test(row.placeRef))
        throw new Problem("Invalid Google place ID");
      if (row.slug && !/^[a-z0-9-]+$/.test(row.slug)) throw new Problem("Invalid destination slug");
      if (row.minimum && row.maximum && +row.maximum < +row.minimum)
        throw new Problem("Maximum must be at least the minimum");
      if (Object.entries(row).some(([k, v]) => v && (!g.fixed || k !== "name"))) list.push(row);
    }
    if (!root) out[g.key] = g.repeat ? list : list[0] || {};
  }
  if (src.name !== undefined && (!out.name || String(out.name).length > 150))
    throw new Problem("Enter a name (up to 150 characters)");
  if (src.status !== undefined) {
    if (
      !["draft", "published", "unpublished"].includes(String(src.status)) ||
      typeof src.status !== "string"
    )
      throw new Problem("Invalid status");
    out.status = src.status;
  }
  if (out.location) {
    const l = out.location as Row;
    if (Boolean(l.latitude) !== Boolean(l.longitude)) throw new Problem("Supply both coordinates");
    out.point = l.latitude ? { type: "Point", coordinates: [+l.longitude, +l.latitude] } : null;
  }
  if (out.budget) {
    const b = out.budget as Row;
    if (b.minimum && !b.currency) throw new Problem("Choose a currency for the estimate");
    out.amount = b.minimum ? +b.minimum : null;
  }
  return out;
}
