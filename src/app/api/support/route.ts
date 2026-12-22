import { handle } from "@/lib/settings/api";
export function POST(req: Request) {
  return handle(req, "support");
}
