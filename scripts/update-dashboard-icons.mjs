// Refresh the local search index with a reviewed homarr-labs/dashboard-icons commit.
// Only include names, search aliases and WebP and SVG blob IDs (no contributor metadata).
import { writeFile } from "node:fs/promises";

const revision = process.argv[2];
if (!/^[0-9a-f]{40}$/.test(revision)) throw new Error("Provide a full Git commit SHA");
const repo = "homarr-labs/dashboard-icons";
async function json(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
const metadata = await json(`https://raw.githubusercontent.com/${repo}/${revision}/metadata.json`);
const tree = await json(`https://api.github.com/repos/${repo}/git/trees/${revision}?recursive=1`);
if (tree.truncated) throw new Error("Incomplete icon listing");
const blobs = new Map(tree.tree.map(file => [file.path, file.sha]));
const icons = Object.keys(metadata).sort().map(slug => {
  const hash = blobs.get(`webp/${slug}.webp`);
  if (!hash || !/^[a-z0-9_-]{1,90}$/.test(slug)) throw new Error(slug);
  return [slug, metadata[slug].aliases.join(" "), hash, blobs.get(`svg/${slug}.svg`) ?? ""];
});
const rows = icons.map(row => JSON.stringify(row)).join(",\n");
await writeFile("src/lib/dashboard-icons.json", `{"revision":"${revision}","icons":[\n${rows}\n]}\n`);
