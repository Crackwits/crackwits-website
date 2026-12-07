import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/cms";
import { siteUrl } from "@/utilities/siteUrl";

/** Built on request for the same reason as the pages: see the note in layout.tsx. */
export const dynamic = "force-dynamic";

const STATIC_PATHS = ["/", "/work", "/services", "/about", "/insights", "/briefus"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteUrl();
  const entries = await getSitemapEntries();
  return [
    ...STATIC_PATHS.map((path) => ({
      url: `${origin}${path === "/" ? "" : path}`,
      changeFrequency: "weekly" as const,
    })),
    ...entries.map(({ path, updatedAt }) => ({
      url: `${origin}${path}`,
      lastModified: updatedAt ? new Date(updatedAt) : undefined,
    })),
  ];
}
