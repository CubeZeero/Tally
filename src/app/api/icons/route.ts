import { searchIcons } from "@/lib/icons";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  return Response.json(searchIcons(params.get("q") ?? "", params.get("source") ?? "all"));
}
