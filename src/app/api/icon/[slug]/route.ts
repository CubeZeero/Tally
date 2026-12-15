import { getSession } from "@/lib/auth";
import { dashboardIcon } from "@/lib/dashboard-icons";
import { iconSvg } from "@/lib/icons";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const url = new URL(req.url);
  const { slug } = await params;
  if (slug.startsWith("dashboard:")) {
    if (!(await getSession())) return new Response(null, { status: 401 });
    try {
      const asset = await dashboardIcon(slug.slice("dashboard:".length), url.searchParams.get("format") === "webp");
      if (!asset) return new Response(null, { status: 404 });
      return new Response(new Uint8Array(asset.data), {
        headers: {
          "Content-Type": asset.type,
          "Cache-Control": "private, max-age=86400",
          "X-Content-Type-Options": "nosniff",
          // Preserve paths, gradients and embedded styles, but isolate direct navigation.
          "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'none'",
        },
      });
    } catch {
      return new Response(null, { status: 502, headers: { "Cache-Control": "no-store" } });
    }
  }
  const color = url.searchParams.get("color") ?? undefined;
  const svg = iconSvg(slug, color);
  if (!svg) {
    return new Response("not found", { status: 404 });
  }
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
