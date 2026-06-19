import Link from "next/link";
import { prisma } from "../src/server/db";

const featuredArticlesList = [
    { type: "recipe", slug: "bolognese-sauce" },
    { type: "recipe", slug: "carbonara" },
    { type: "recipe", slug: "risotto" },
    { type: "concept", slug: "umami" },
    { type: "ingredient", slug: "parmesan" },
] as const;

function createArticleHref(type: string, slug: string) {
    return `/${type}/${slug}`;
}

export const dynamic = "force-dynamic";

type HomePageProps = {
    searchParams: Promise<{
        q?: string;
    }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
    const { q } = await searchParams;
    const query = typeof q === "string" ? q.trim() : "";
    const featuredArticles = await prisma.article.findMany({
        where: {
            OR: featuredArticlesList.map((article) => ({
                type: article.type,
                slug: article.slug,
            })),
        },
        orderBy: [{ type: "asc" }, { title: "asc" }],
        select: {
            id: true,
            slug: true,
            summary: true,
            title: true,
            type: true,
        },
    });
    const searchResults = query
        ? await prisma.article.findMany({
              where: {
                  OR: [
                      { title: { contains: query, mode: "insensitive" } },
                      { summary: { contains: query, mode: "insensitive" } },
                      { currentContentMd: { contains: query, mode: "insensitive" } },
                  ],
              },
              orderBy: [{ title: "asc" }],
              select: {
                  id: true,
                  slug: true,
                  summary: true,
                  title: true,
                  type: true,
              },
              take: 24,
          })
        : [];

    return (
        <main className="home-shell">
            <section className="section-box home-hero">
                <p className="home-kicker">
                    Made for your culinary exploration.
                </p>
                <h1>Culinipedia</h1>
                <form action="/" className="home-search">
                    <label htmlFor="home-search">
                        Search the knowledge base
                    </label>
                    <input
                        defaultValue={query}
                        id="home-search"
                        name="q"
                        placeholder="Search dishes, ingredients, concepts, techniques..."
                        type="search"
                    />
                </form>
                <p className="home-lede">
                    This site is a common knowledge base for culinary
                    exploration. It is not a recipe site, a food blog, or a
                    place for paid recipe sponsorship. Culinipedia exists for
                    when you want to learn how a dish works, understand what
                    defines it, and accumulate the most useful knowledge about
                    it as quickly as possible.
                </p>
                <p className="home-copy">
                    Culinipedia is built for exploration: identity, ingredients,
                    goals, techniques, history, and alternatives all belong in
                    the same place. The idea is simple: help cooks move faster
                    from curiosity to understanding.
                </p>
                <p className="home-copy">
                    The project is open source in spirit and structure. It is
                    meant to grow through shared culinary knowledge, not through
                    locked content, paid placement, or sponsored shortcuts.
                </p>
            </section>

            {query ? (
                <section className="section-box home-featured">
                    <div className="card-header">
                        <h2>Search results</h2>
                    </div>
                    <div className="result-grid">
                        {searchResults.map((article) => (
                            <Link
                                className="result-card"
                                href={createArticleHref(article.type, article.slug)}
                                key={article.id}
                            >
                                <div className="type-badge">{article.type}</div>
                                <h3>{article.title}</h3>
                                <p>{article.summary}</p>
                            </Link>
                        ))}
                    </div>
                    {!searchResults.length ? (
                        <p className="empty-state">No articles match this search yet.</p>
                    ) : null}
                </section>
            ) : null}

            <section className="section-box home-featured">
                <div className="card-header">
                    <h2>Most viewed articles</h2>
                </div>
                <div className="result-grid">
                    {featuredArticles.map((article) => (
                        <Link
                            className="result-card"
                            href={createArticleHref(article.type, article.slug)}
                            key={article.id}
                        >
                            <div className="type-badge">{article.type}</div>
                            <h3>{article.title}</h3>
                            <p>{article.summary}</p>
                        </Link>
                    ))}
                </div>
            </section>
        </main>
    );
}
