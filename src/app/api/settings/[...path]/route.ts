import { handle } from "@/lib/settings/api";
async function route(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return handle(req, (await params).path.join("/"));
}
export { route as GET, route as POST, route as PATCH, route as DELETE };
