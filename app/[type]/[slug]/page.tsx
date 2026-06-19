import { notFound } from "next/navigation";
import ArticleView from "../../../src/components/article-view";
import { prisma } from "../../../src/server/db";

export const dynamic = "force-dynamic";

type ArticlePageProps = {
  params: Promise<{
    type: string;
    slug: string;
  }>;
};

const articleTypes = ["recipe", "ingredient", "concept", "technique"];

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { type, slug } = await params;

  if (!articleTypes.includes(type)) {
    notFound();
  }

  const article = await prisma.article.findUnique({
    where: {
      type_slug: {
        type,
        slug,
      },
    },
    select: {
      currentContentMd: true,
      metadata: true,
      slug: true,
      summary: true,
      title: true,
      type: true,
      updatedAt: true,
    },
  });

  if (!article) {
    notFound();
  }

  return <ArticleView article={article} />;
}
