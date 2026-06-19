import { NextResponse } from "next/server";
import { parseArticleMarkdown } from "../../../../../src/server/article-markdown";
import { prisma } from "../../../../../src/server/db";

type ArticleRouteContext = {
    params: Promise<{
        type: string;
        slug: string;
    }>;
};

export async function GET(_request: Request, context: ArticleRouteContext) {
    const { type, slug } = await context.params;
    const article = await prisma.article.findUnique({
        where: {
            type_slug: {
                type,
                slug,
            },
        },
        include: {
            linksFrom: {
                orderBy: { position: "asc" },
                select: {
                    id: true,
                    label: true,
                    position: true,
                    targetArticleId: true,
                    targetSlug: true,
                    targetType: true,
                },
            },
            revisions: {
                orderBy: { revisionNumber: "desc" },
                select: {
                    createdAt: true,
                    editSummary: true,
                    editorName: true,
                    id: true,
                    revisionNumber: true,
                },
                take: 20,
            },
        },
    });

    if (!article) {
        return NextResponse.json(
            { error: "Article not found in the database. Run npm run db:seed first." },
            { status: 404 },
        );
    }

    return NextResponse.json({
        article: {
            createdAt: article.createdAt,
            currentContentMd: article.currentContentMd,
            currentRevisionId: article.currentRevisionId,
            id: article.id,
            metadata: article.metadata,
            slug: article.slug,
            sourcePath: article.sourcePath,
            summary: article.summary,
            title: article.title,
            type: article.type,
            updatedAt: article.updatedAt,
        },
        links: article.linksFrom,
        revisions: article.revisions,
    });
}

export async function POST(request: Request, context: ArticleRouteContext) {
    const { type, slug } = await context.params;
    const body = await request.json().catch(() => null);

    if (!body || typeof body.contentMd !== "string") {
        return NextResponse.json(
            { error: "Missing contentMd in request body." },
            { status: 400 },
        );
    }

    let parsedArticle;
    try {
        parsedArticle = parseArticleMarkdown(body.contentMd);
    } catch (error) {
        return NextResponse.json(
            {
                error:
                    error instanceof Error
                        ? error.message
                        : "Article markdown is invalid.",
            },
            { status: 400 },
        );
    }

    if (parsedArticle.type !== type || parsedArticle.slug !== slug) {
        return NextResponse.json(
            {
                error:
                    "Frontmatter type and slug must match the article being edited.",
            },
            { status: 400 },
        );
    }

    const article = await prisma.article.findUnique({
        where: {
            type_slug: {
                type,
                slug,
            },
        },
    });

    if (!article) {
        return NextResponse.json(
            { error: "Article not found in the database. Run npm run db:seed first." },
            { status: 404 },
        );
    }

    const latestRevision = await prisma.articleRevision.findFirst({
        where: { articleId: article.id },
        orderBy: { revisionNumber: "desc" },
    });
    const revisionNumber = (latestRevision?.revisionNumber ?? 0) + 1;
    const editSummary =
        typeof body.editSummary === "string" && body.editSummary.trim()
            ? body.editSummary.trim()
            : "Anonymous edit";

    const linkedArticles = parsedArticle.links.length
        ? await prisma.article.findMany({
              where: {
                  OR: parsedArticle.links.map((link) => ({
                      type: link.targetType,
                      slug: link.targetSlug,
                  })),
              },
              select: {
                  id: true,
                  slug: true,
                  type: true,
              },
          })
        : [];
    const linkedArticleByKey = new Map(
        linkedArticles.map((linkedArticle) => [
            `${linkedArticle.type}:${linkedArticle.slug}`,
            linkedArticle,
        ]),
    );

    const revision = await prisma.$transaction(async (transaction) => {
        const createdRevision = await transaction.articleRevision.create({
            data: {
                articleId: article.id,
                contentMd: body.contentMd,
                editSummary,
                editorName: "anonymous",
                revisionNumber,
            },
        });

        await transaction.article.update({
            where: { id: article.id },
            data: {
                currentContentMd: body.contentMd,
                currentRevisionId: createdRevision.id,
                metadata: parsedArticle.metadata,
                summary: parsedArticle.summary,
                title: parsedArticle.title,
            },
        });

        await transaction.articleLink.deleteMany({
            where: { sourceArticleId: article.id },
        });

        if (parsedArticle.links.length) {
            await transaction.articleLink.createMany({
                data: parsedArticle.links.map((link) => {
                    const targetArticle = linkedArticleByKey.get(
                        `${link.targetType}:${link.targetSlug}`,
                    );

                    return {
                        label: link.label,
                        position: link.position,
                        sourceArticleId: article.id,
                        targetArticleId: targetArticle?.id ?? null,
                        targetSlug: link.targetSlug,
                        targetType: link.targetType,
                    };
                }),
            });
        }

        return createdRevision;
    });

    return NextResponse.json({
        articleId: article.id,
        revisionId: revision.id,
        revisionNumber: revision.revisionNumber,
    });
}
