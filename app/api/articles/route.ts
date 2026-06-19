import { NextResponse } from "next/server";
import { prisma } from "../../../src/server/db";

const articleTypes = ["recipe", "ingredient", "concept", "technique"];

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q")?.trim();
    const type = searchParams.get("type")?.trim();

    if (type && !articleTypes.includes(type)) {
        return NextResponse.json(
            { error: "Unknown article type." },
            { status: 400 },
        );
    }

    const articles = await prisma.article.findMany({
        orderBy: [{ title: "asc" }],
        select: {
            id: true,
            slug: true,
            summary: true,
            title: true,
            type: true,
            updatedAt: true,
        },
        take: 100,
        where: {
            ...(type ? { type } : {}),
            ...(query
                ? {
                      OR: [
                          { title: { contains: query, mode: "insensitive" } },
                          { summary: { contains: query, mode: "insensitive" } },
                          {
                              currentContentMd: {
                                  contains: query,
                                  mode: "insensitive",
                              },
                          },
                      ],
                  }
                : {}),
        },
    });

    return NextResponse.json({ articles });
}
