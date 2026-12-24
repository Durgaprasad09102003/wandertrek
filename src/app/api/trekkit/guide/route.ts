import { account } from "@/lib/auth/session";
import { allowed } from "@/features/trekkit/store";
import { visible } from "@/features/places/query";
import Place from "@/models/Place";
export async function GET(req: Request) {
  if (!allowed(req, 30) || !(await account()))
    return Response.json([], { status: 403 });
  const q = new URL(req.url).searchParams.get("q")?.trim();
  if (!q || q.length > 100) return Response.json([], { status: 400 });
  const matches = await Place.find({
    ...visible,
    $or: [{ name: q }, { "location.city": q }],
  })
    .collation({ locale: "en", strength: 2 })
    .select("name bestTimeToVisit openingHours monthlyTravelGuide -_id")
    .limit(4)
    .lean();
  return Response.json(matches, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
