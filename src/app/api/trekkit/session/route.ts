import { account } from "@/lib/auth/session";
export async function GET() {
  const current = await account();
  return Response.json(
    { owner: current?.id },
    {
      status: current ? 200 : 401,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
