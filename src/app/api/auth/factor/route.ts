import { isDatabaseUnavailable, unavailableResponse } from "@/lib/database-errors";
import { finishLogin } from "@/lib/auth/session";
export async function POST(req: Request) {
  try {
    const { code } = await req.json();
    if (typeof code !== "string" || code.length > 64) throw Error();
    return Response.json({ role: await finishLogin(code.trim()) });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return unavailableResponse();
    return Response.json(
      { error: "Invalid or expired code. Try again or sign in again." },
      { status: 403 },
    );
  }
}
