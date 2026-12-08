import type { Metadata } from "next";
import { HomePage } from "@/components/pages/HomePage";
import { getHome, getSiteDefaults } from "@/lib/cms";
import { features } from "@/lib/env";
import { buildMetadata } from "@/utilities/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [data, defaults] = await Promise.all([getHome(), getSiteDefaults()]);
  return buildMetadata({
    meta: data.meta,
    siteName: defaults.siteName,
    defaultTitle: defaults.title,
    defaultDescription: defaults.description,
    defaultImage: defaults.image,
    path: "/",
  });
}

export default async function Page() {
  const data = await getHome();
  return <HomePage data={data} chat={features.chat} />;
}
