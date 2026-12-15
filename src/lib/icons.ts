import "server-only";
import catalog from "./dashboard-icons.json";
import * as simpleIcons from "simple-icons";

export type Icon = { title: string; slug: string; hex: string; path: string };

// Build the slug -> icon map once per server process.
const ICONS: Map<string, Icon> = (() => {
  const map = new Map<string, Icon>();
  for (const v of Object.values(simpleIcons)) {
    const icon = v as Partial<Icon>;
    if (icon && icon.slug && icon.path) {
      map.set(icon.slug, {
        title: icon.title ?? icon.slug,
        slug: icon.slug,
        hex: icon.hex ?? "000000",
        path: icon.path,
      });
    }
  }
  return map;
})();

export function getIcon(slug?: string | null): Icon | null {
  if (!slug) return null;
  return ICONS.get(slug.toLowerCase()) ?? null;
}

/** Returns a complete <svg> string for the given slug, or null. */
export function iconSvg(slug?: string | null, color?: string): string | null {
  const icon = getIcon(slug);
  if (!icon) return null;
  const fill = color && /^#[a-f0-9]{3,8}$/i.test(color) ? color : `#${icon.hex}`;
  return `<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="${fill}"><title>${icon.title.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</title><path d="${icon.path}"/></svg>`;
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[\s_-]+/g, "");
}

const index = [
  ...Array.from(ICONS.values(), ({ slug, title, hex }) => ({
    slug, title, hex, source: "simple", aliases: normalize(title),
  })),
  ...catalog.icons.map(([name, aliases]) => ({
    slug: "dashboard:" + name, title: name.replace(/[-_]/g, " "),
    hex: null, source: "dashboard", aliases: aliases.toLowerCase(),
  })),
].map(item => ({ ...item, key: normalize(item.slug.replace(/^dashboard:/, "")) }));

export function searchIcons(query: string, source = "all") {
  const q = normalize(query.trim());
  if (!q) return [];
  const matches = [];
  for (const item of index) {
    if (source !== "all" && item.source !== source) continue;
    const rank = item.key === q ? 0 : item.key.startsWith(q) ? 1 :
      item.key.includes(q) ? 2 : item.aliases.includes(q) ? 3 : -1;
    if (rank >= 0) matches.push({ item, rank });
  }
  return matches.sort((a, b) => a.rank - b.rank || a.item.key.localeCompare(b.item.key))
    .slice(0, 24).map(({ item: { slug, title, hex, source } }) => ({ slug, title, hex, source }));
}
