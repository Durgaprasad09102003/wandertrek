import { isDatabaseUnavailable, unavailableResponse } from "@/lib/database-errors";
import { NextRequest, NextResponse } from "next/server";
import { passwordLogin } from "@/lib/auth/password-login";
export async function POST(req: NextRequest) {
  const input = await req.json().catch(() => null);
  if (
    !input ||
    typeof input.password !== "string" ||
    typeof (input.email ?? input.username) !== "string"
  )
    return NextResponse.json({ message: "Invalid login details" }, { status: 400 });
  try {
    const role = await passwordLogin(
      input.email ?? input.username,
      input.password,
      false,
      input.linkGoogle === true,
    );
    if (!role)
      return NextResponse.json(
        { message: "Check your credentials and make sure your email is verified." },
        { status: 401 },
      );
    return NextResponse.json({ message: "Login successful", success: true, role });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return unavailableResponse();
    return NextResponse.json({ message: "Login unavailable" }, { status: 500 });
  }
}
