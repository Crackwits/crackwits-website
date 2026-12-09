import type { CollectionConfig } from "payload";

import { isStaff } from "@/access";
import { generateBlurDataURL } from "@/hooks/blurDataURL";
import { stripImageMetadata } from "@/hooks/stripImageMetadata";
import { CMS_TAG, revalidateCollection } from "@/hooks/revalidate";

export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Media file", plural: "Media" },
  admin: {
    group: "Media",
    description: "Images, logos and short videos used across the site.",
    defaultColumns: ["filename", "alt", "mimeType", "updatedAt"],
  },
  access: {
    read: () => true,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  hooks: {
    beforeOperation: [stripImageMetadata],
    beforeChange: [generateBlurDataURL],
    afterChange: [revalidateCollection(CMS_TAG)],
  },
  upload: {
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "image/svg+xml", "video/mp4"],
    imageSizes: [
      { name: "thumbnail", width: 400 },
      { name: "card", width: 1348 },
      { name: "hero", width: 1920 },
      { name: "og", width: 1200, height: 630, position: "centre" },
    ],
    adminThumbnail: "thumbnail",
    focalPoint: true,
    // Safari only plays a video it can fetch in byte ranges (HTTP 206). Next.js sends file responses
    // without a Content-Length, and a CDN that caches such a file (Cloudflare caches .mp4) answers
    // range requests with the whole file, which Safari rejects. `private` keeps videos out of the
    // CDN cache, so range requests reach the app; the browser still caches them.
    modifyResponseHeaders: ({ headers }) => {
      if (headers.get("Content-Type")?.startsWith("video/")) {
        headers.set("Cache-Control", "private, max-age=86400");
      }
      return headers;
    },
  },
  fields: [
    {
      name: "alt",
      type: "text",
      required: true,
      admin: { description: 'Describe the image for screen-reader users, e.g. "RAWBANK mobile app on a phone".' },
    },
    { name: "caption", type: "text" },
    {
      name: "blurDataURL",
      type: "text",
      admin: { hidden: true, readOnly: true },
    },
  ],
};
