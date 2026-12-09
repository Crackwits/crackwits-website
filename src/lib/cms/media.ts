import type { Media } from "@/payload-types";

import type { Img } from "./types";

/** Public URL for an uploaded file: the bucket's public URL, else Payload's file route. */
export const mediaSrc = (filename: string): string => {
  const base = process.env.S3_BUCKET ? process.env.S3_PUBLIC_URL : undefined;
  return base
    ? `${base.replace(/\/+$/, "")}/${encodeURIComponent(filename)}`
    : `/api/media/file/${encodeURIComponent(filename)}`;
};

/** Maps a populated upload relationship to an `Img`. Unpopulated ids and empty values give `null`. */
export const toImg = (value: number | Media | null | undefined): Img | null => {
  if (!value || typeof value === "number" || !value.filename) return null;
  return {
    src: mediaSrc(value.filename),
    alt: value.alt,
    width: value.width ?? null,
    height: value.height ?? null,
    blur: value.blurDataURL ?? null,
    mimeType: value.mimeType ?? null,
  };
};

/** Like `toImg` but only returns the URL — for video and SVG files. */
export const toSrc = (value: number | Media | null | undefined): string => {
  const img = toImg(value);
  if (!img) return "";
  // Videos served by the app get a query string, so a CDN copy cached under the plain URL (which
  // cannot answer Safari's range requests, see `modifyResponseHeaders` in the Media collection) is
  // never used.
  return img.mimeType?.startsWith("video/") && img.src.startsWith("/") ? `${img.src}?v=2` : img.src;
};

export const toImgs = (rows: { image?: number | Media | null }[] | null | undefined): Img[] =>
  (rows ?? []).map((row) => toImg(row.image)).filter((img): img is Img => img !== null);
