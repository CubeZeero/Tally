"use client";

import { useEffect, useState } from "react";
import { useLang } from "../LangProvider";
import { BrandIcon, SubIcon } from "../SubIcon";

async function fileToDataUrl(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
  // Downscale to keep the stored data URL small.
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const max = 128;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d")?.drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL("image/png"));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export function IconPicker({
  icon,
  iconColor,
  onIconColor,
  image,
  onIcon,
  onImage,
}: {
  icon: string;
  iconColor: string;
  onIconColor: (color: string) => void;
  image: string;
  onIcon: (slug: string) => void;
  onImage: (dataUrl: string) => void;
}) {
  const { t } = useLang();
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [results, setResults] = useState<
    { slug: string; title: string; source: string }[] | null
  >(null);
  const [failed, setFailed] = useState<string[]>([]);

  useEffect(() => {
    setResults(null);
    setFailed([]);
    if (!query.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: query, source });
        const res = await fetch(`/api/icons?${params}`, { signal: controller.signal });
        if (!res.ok) throw new Error();
        const items = await res.json();
        if (!controller.signal.aborted) setResults(items);
      } catch {
        if (!controller.signal.aborted) setFailed(["search"]);
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, source]);

  const sources = [
    ["all", t("dlg.iconAll")],
    ["simple", "Simple Icons"],
    ["dashboard", "Dashboard Icons"],
  ];

  return (
    <div>
      <span className="label label-soft block mb-1">{t("dlg.icon")}</span>
      <div className="flex items-center gap-3">
        <span
          className="inline-flex items-center justify-center shrink-0 rounded-md border border-[color:var(--color-line)]"
          style={{ width: 38, height: 38 }}
        >
          <SubIcon icon={icon || null} iconColor={iconColor} image={image || null} color="#999" size={22} />
        </span>
        <input
          className="field flex-1 min-w-0"
          aria-label={t("dlg.icon")}
          placeholder={t("dlg.iconSearch")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {(icon || image) && (
          <button
            type="button"
            className="label label-soft hover:text-ink"
            onClick={() => {
              onIcon("");
              onImage("");
              setQuery("");
            }}
          >
            {t("dlg.iconClear")}
          </button>
        )}
      </div>

      {icon && !image && !query.trim() && (
        <div className="mt-2 flex items-center flex-wrap gap-2 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            {t("dlg.iconColor")}
            <input
              type="color"
              className="w-8 h-8 cursor-pointer"
              value={iconColor || "#ff7a00"}
              onChange={e => onIconColor(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="border rounded-full px-2 py-1 border-[color:var(--color-line)] aria-pressed:border-[color:var(--color-accent)]"
            aria-pressed={!iconColor}
            onClick={() => onIconColor("")}
          >
            {t("dlg.iconOriginal")}
          </button>
          <button
            type="button"
            className="border rounded-full px-2 py-1 border-[color:var(--color-line)] aria-pressed:border-[color:var(--color-accent)]"
            aria-pressed={!!iconColor}
            onClick={() => onIconColor(iconColor || "#ff7a00")}
          >
            {iconColor || t("dlg.iconMono")}
          </button>
        </div>
      )}

      {query.trim() && (
        <div className="mt-2">
          <div className="flex flex-wrap gap-1">
            {sources.map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={source === id}
                onClick={() => setSource(id)}
                className="rounded-full px-2 py-1 text-xs border border-transparent aria-pressed:border-[color:var(--color-accent)] aria-pressed:bg-[color:var(--color-paper-soft)]"
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-2 max-h-44 overflow-y-auto">
            {results?.map((r) => (
              <button
                key={r.slug}
                type="button"
                disabled={failed.includes(r.slug)}
                title={r.title}
                onClick={() => {
                  onIcon(r.slug);
                  onImage("");
                  setQuery("");
                }}
                className="flex flex-col items-center gap-1 min-w-0 rounded-md border border-[color:var(--color-line)] p-2 hover:border-[color:var(--color-accent)] disabled:opacity-50"
              >
                <BrandIcon
                  slug={r.slug}
                  size={24}
                  onError={() => setFailed(prev => [...prev, r.slug])}
                />
                <span className="truncate max-w-full text-xs">{r.title}</span>
                <span className="text-[10px] opacity-70">
                  {r.source === "dashboard" ? "Dashboard" : "Simple"}
                </span>
              </button>
            ))}
          </div>
          <p role="status" className="text-xs">
            {failed.length ? t("dlg.iconError") : results?.length === 0 ? t("dlg.iconEmpty") : null}
          </p>
        </div>
      )}

      <label className="label label-soft mt-2 inline-block cursor-pointer hover:text-ink">
        {t("dlg.iconImage")}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) {
              const url = await fileToDataUrl(f);
              onImage(url);
              setQuery("");
              onIcon("");
            }
          }}
        />
      </label>
    </div>
  );
}
