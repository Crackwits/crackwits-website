import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CreativeOutputPage } from "@/components/pages/CreativeOutputPage";
import { InsightArticlePage } from "@/components/pages/InsightArticlePage";
import { getInsight, getSiteDefaults } from "@/lib/cms";
import { buildMetadata } from "@/utilities/seo";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getInsight(slug);
  if (!detail) return {};
  const defaults = await getSiteDefaults();

  if (detail.kind === "article") {
    const { article } = detail;
    return buildMetadata({
      meta: article.meta,
      label: article.title,
      siteName: defaults.siteName,
      defaultTitle: defaults.title,
      defaultDescription: article.excerpt || defaults.description,
      defaultImage: article.hero?.image ?? defaults.image,
      path: `/insights/${slug}`,
      type: "article",
    });
  }
  return buildMetadata({
    meta: detail.meta.title || detail.meta.description || detail.meta.image ? detail.meta : detail.page.meta,
    label: detail.page.title,
    siteName: defaults.siteName,
    defaultTitle: defaults.title,
    defaultDescription: defaults.description,
    defaultImage: defaults.image,
    path: `/insights/${slug}`,
    type: "article",
  });
}

export default async function InsightRoute({ params }: { params: Promise<Params> }) {
  const detail = await getInsight((await params).slug);
  if (!detail) notFound();
  return detail.kind === "article" ? (
    <InsightArticlePage article={detail.article} />
  ) : (
    <CreativeOutputPage page={detail.page} />
  );
}
