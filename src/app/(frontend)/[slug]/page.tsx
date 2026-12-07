import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CreativeOutputPage } from "@/components/pages/CreativeOutputPage";
import { getPage, getSiteDefaults } from "@/lib/cms";
import { buildMetadata } from "@/utilities/seo";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const page = await getPage((await params).slug);
  if (!page) return {};
  const defaults = await getSiteDefaults();
  return buildMetadata({
    meta: page.meta,
    label: page.title,
    siteName: defaults.siteName,
    defaultTitle: defaults.title,
    defaultDescription: defaults.description,
    defaultImage: defaults.image,
    path: `/${page.slug}`,
  });
}

export default async function CmsPageRoute({ params }: { params: Promise<Params> }) {
  const page = await getPage((await params).slug);
  if (!page) notFound();
  return <CreativeOutputPage page={page} />;
}
