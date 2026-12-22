import { handle } from "@/lib/settings/api";
export function GET(req: Request) {
  return handle(req, "support/my-requests");
}
