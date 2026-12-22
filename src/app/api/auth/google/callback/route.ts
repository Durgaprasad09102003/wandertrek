import { NextRequest, NextResponse } from "next/server";
import { finishGoogle } from "@/lib/auth/google/flow";
export async function GET(req: NextRequest) {
  const path = await finishGoogle(req.nextUrl.searchParams);
  const base = process.env.APP_URL || process.env.NEXTAUTH_URL || req.url;
  return NextResponse.redirect(new URL(path, base), {
    headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
