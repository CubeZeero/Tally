import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import catalog from "./dashboard-icons.json";

const blobs = new Map(catalog.icons.map(([slug, , webp, svg]) => [slug, { webp, svg }]));
const pending = new Map<string, Promise<Buffer>>();
const directory = process.env.DATABASE_URL?.startsWith("file:/data/")
  ? "/data/dashboard-icons"
  : ".next/cache/dashboard-icons";

type Format = "svg" | "webp";

function valid(data: Buffer, hash: string, format: Format) {
  const matches = format === "svg"
    ? /<svg[\s>]/i.test(data.toString("utf8", 0, 8192))
    : data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP";
  return matches
    && createHash("sha1").update(`blob ${data.length}\0`).update(data).digest("hex") === hash;
}

async function load(slug: string, hash: string, format: Format) {
  const path = join(directory, hash + "." + format);
  const cached = await readFile(path).catch(() => null);
  if (cached && valid(cached, hash, format)) return cached;

  // Never forward a user-provided URL. The local catalog pins both the path and content.
  const url = `https://raw.githubusercontent.com/homarr-labs/dashboard-icons/${catalog.revision}/${format}/${slug}.${format}`;
  const response = await fetch(url, {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Icon download failed");
  const data = Buffer.from(await response.arrayBuffer());
  if (!valid(data, hash, format)) throw new Error("Unexpected icon contents");

  const temp = path + "." + randomUUID();
  try {
    await mkdir(directory, { recursive: true });
    await writeFile(temp, data);
    await rename(temp, path);
  } catch {
    // Read-only deployments can still display icons.
    await unlink(temp).catch(() => {});
  }
  return data;
}

function getAsset(slug: string, hash: string, format: Format) {
  const task = pending.get(hash) ?? load(slug, hash, format).finally(() => pending.delete(hash));
  pending.set(hash, task);
  return task;
}

export async function dashboardIcon(slug: string, webpOnly: boolean) {
  const entry = blobs.get(slug);
  if (!entry) return null;
  if (entry.svg && !webpOnly) {
    const data = await getAsset(slug, entry.svg, "svg").catch(() => null);
    if (data) return { data, type: "image/svg+xml" };
  }
  return { data: await getAsset(slug, entry.webp, "webp"), type: "image/webp" };
}
