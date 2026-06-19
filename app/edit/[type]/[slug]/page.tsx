import { notFound } from "next/navigation";
import ArticleEditor from "../../../../src/client/article-editor";
import { prisma } from "../../../../src/server/db";

type EditArticlePageProps = {
    params: Promise<{
        type: string;
        slug: string;
    }>;
};

export default async function EditArticlePage({ params }: EditArticlePageProps) {
    const { type, slug } = await params;
    const article = await prisma.article.findUnique({
        where: {
            type_slug: {
                type,
                slug,
            },
        },
        select: {
            currentContentMd: true,
            slug: true,
            title: true,
            type: true,
        },
    });

    if (!article) {
        notFound();
    }

    return (
        <ArticleEditor
            article={{
                contentMd: article.currentContentMd,
                slug: article.slug,
                title: article.title,
                type: article.type,
            }}
        />
    );
}
