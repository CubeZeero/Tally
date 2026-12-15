"use client";

import { useState } from "react";
/* eslint-disable @next/next/no-img-element */

export function BrandIcon({ slug, tint, size, onError }: {
  slug: string;
  tint?: string | null;
  size: number;
  onError: () => void;
}) {
  const [fallback, setFallback] = useState(false);
  const dashboard = slug.startsWith("dashboard:");
  const src = `/api/icon/${encodeURIComponent(slug)}` +
    (dashboard ? (fallback ? "?format=webp" : "?format=auto") : "");
  // Use the image alpha as a mask. The original artwork never enters the DOM as markup.
  const mask = `url("${src}") center / contain no-repeat`;
  return (
    <span
      className="inline-flex shrink-0"
      style={{
        width: size, height: size,
        ...(tint ? { backgroundColor: tint, mask, WebkitMask: mask } : {}),
      }}
    >
      <img
        src={src}
        className="size-full object-contain"
        style={{ opacity: tint ? 0 : 1 }}
        alt=""
        loading="lazy"
        onError={() => dashboard && !fallback ? setFallback(true) : onError()}
      />
    </span>
  );
}

/**
 * Renders a subscription's icon in a fixed-size box so rows stay aligned
 * whether or not an icon/image is set. Priority: custom image → brand icon → dot.
 */
export function SubIcon({
  icon,
  iconColor,
  image,
  color,
  size = 22,
}: {
  icon?: string | null;
  iconColor?: string | null;
  image?: string | null;
  color: string;
  size?: number;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span
      className="inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      {image ? (
        <img
          src={image}
          alt=""
          width={size}
          height={size}
          className="rounded-[6px] object-cover"
          style={{ width: size, height: size }}
          loading="lazy"
        />
      ) : icon && icon !== failed ? (
        <BrandIcon key={icon} slug={icon} tint={iconColor} size={size} onError={() => setFailed(icon)} />
      ) : (
        <span
          className="rounded-full"
          style={{ width: size * 0.5, height: size * 0.5, background: color }}
        />
      )}
    </span>
  );
}
