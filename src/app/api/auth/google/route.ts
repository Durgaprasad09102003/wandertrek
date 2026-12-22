import { NextRequest, NextResponse } from "next/server";
import { beginGoogle, configuration, newState } from "@/lib/auth/google/provider";
export async function GET(req: NextRequest) {
  try {
    const { origin } = configuration();
    // Start on the callback host so the browser sends the state cookie back.
    if (req.headers.get("host") !== new URL(origin).host && process.env.NODE_ENV === "development") {
      return NextResponse.redirect(new URL("/api/auth/google", origin));
    }
    const target = await beginGoogle(newState());
    return NextResponse.redirect(target, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.redirect(new URL("/login?error=google_config", req.url));
  }
}
