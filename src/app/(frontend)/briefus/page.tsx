import type { Metadata } from "next";
import { BriefUsPage } from "@/components/pages/BriefUsPage";
import { getBriefForm, getSiteDefaults } from "@/lib/cms";
import { features } from "@/lib/env";
import { buildMetadata } from "@/utilities/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [data, defaults] = await Promise.all([getBriefForm(), getSiteDefaults()]);
  return buildMetadata({
    meta: data.meta,
    label: "Contact",
    siteName: defaults.siteName,
    defaultTitle: defaults.title,
    defaultDescription: defaults.description,
    defaultImage: defaults.image,
    path: "/briefus",
  });
}

export default async function Page() {
  const data = await getBriefForm();
  return <BriefUsPage data={data} chat={features.chat} />;
}
