import Link from "next/link";

type ArticleViewProps = {
    article: {
        currentContentMd: string;
        metadata: unknown;
        slug: string;
        summary: string;
        title: string;
        type: string;
        updatedAt: Date;
    };
};

type ArticleBlock =
    | {
          type: "heading";
          level: 2 | 3;
          text: string;
      }
    | {
          type: "paragraph";
          text: string;
      }
    | {
          type: "unordered-list";
          items: string[];
      }
    | {
          type: "ordered-list";
          items: Array<{
              text: string;
              note?: string;
          }>;
      }
    | {
          type: "note";
          text: string;
      };

const LINK_PATTERN =
    /\[([^\]]+)\]\((recipe|ingredient|concept|technique):([a-z0-9-]+)\)/g;

function stripFrontmatter(markdown: string) {
    return markdown.replace(/^---\n[\s\S]*?\n---\n?/, "");
}

function getMetadataString(metadata: unknown, key: string) {
    if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
        return null;
    }

    const value = (metadata as Record<string, unknown>)[key];
    return typeof value === "string" && value ? value : null;
}

function parseArticleContent(markdown: string) {
    const lines = stripFrontmatter(markdown).split(/\r?\n/);
    const titleIndex = lines.findIndex((line) => line.startsWith("# "));
    let index = titleIndex >= 0 ? titleIndex + 1 : 0;

    while (index < lines.length && !lines[index].trim()) {
        index += 1;
    }

    while (index < lines.length && !lines[index].startsWith("## ")) {
        index += 1;
    }

    return lines.slice(index);
}

function parseBlocks(lines: string[]) {
    const blocks: ArticleBlock[] = [];
    let index = 0;

    while (index < lines.length) {
        const line = lines[index].trim();

        if (!line) {
            index += 1;
            continue;
        }

        if (line.startsWith("### ")) {
            blocks.push({
                level: 3,
                text: line.replace(/^### /, ""),
                type: "heading",
            });
            index += 1;
            continue;
        }

        if (line.startsWith("## ")) {
            blocks.push({
                level: 2,
                text: line.replace(/^## /, ""),
                type: "heading",
            });
            index += 1;
            continue;
        }

        if (line.startsWith("- ")) {
            const items: string[] = [];

            while (index < lines.length && lines[index].trim().startsWith("- ")) {
                items.push(lines[index].trim().replace(/^- /, ""));
                index += 1;
            }

            blocks.push({ items, type: "unordered-list" });
            continue;
        }

        if (/^\d+\.\s+/.test(line)) {
            const items: Array<{ text: string; note?: string }> = [];

            while (index < lines.length) {
                const itemLine = lines[index].trim();
                const orderedItem = itemLine.match(/^\d+\.\s+(.*)$/);

                if (!orderedItem) {
                    break;
                }

                const item: { text: string; note?: string } = {
                    text: orderedItem[1],
                };
                index += 1;

                while (index < lines.length && !lines[index].trim()) {
                    index += 1;
                }

                if (lines[index]?.trim().toLowerCase().startsWith("why:")) {
                    item.note = lines[index].trim();
                    index += 1;
                }

                items.push(item);

                while (index < lines.length && !lines[index].trim()) {
                    index += 1;
                }

                if (!/^\d+\.\s+/.test(lines[index]?.trim() ?? "")) {
                    break;
                }
            }

            blocks.push({ items, type: "ordered-list" });
            continue;
        }

        if (line.toLowerCase().startsWith("why:")) {
            blocks.push({ text: line, type: "note" });
            index += 1;
            continue;
        }

        const paragraphLines = [line];
        index += 1;

        while (index < lines.length) {
            const nextLine = lines[index].trim();

            if (
                !nextLine ||
                nextLine.startsWith("#") ||
                nextLine.startsWith("- ") ||
                /^\d+\.\s+/.test(nextLine) ||
                nextLine.toLowerCase().startsWith("why:")
            ) {
                break;
            }

            paragraphLines.push(nextLine);
            index += 1;
        }

        blocks.push({
            text: paragraphLines.join(" "),
            type: "paragraph",
        });
    }

    return blocks;
}

function renderInline(text: string) {
    const segments: React.ReactNode[] = [];
    let lastIndex = 0;

    for (const match of text.matchAll(LINK_PATTERN)) {
        const [fullMatch, label, type, slug] = match;
        const index = match.index ?? 0;

        if (index > lastIndex) {
            segments.push(text.slice(lastIndex, index));
        }

        segments.push(
            <Link
                className="wiki-link"
                href={`/${type}/${slug}`}
                key={`${type}-${slug}-${index}`}
            >
                {label}
            </Link>,
        );

        lastIndex = index + fullMatch.length;
    }

    if (lastIndex < text.length) {
        segments.push(text.slice(lastIndex));
    }

    return segments.length ? segments : text;
}

function MarkdownArticle({ markdown }: { markdown: string }) {
    const blocks = parseBlocks(parseArticleContent(markdown));

    return (
        <div className="article-body">
            {blocks.map((block, index) => {
                if (block.type === "heading" && block.level === 2) {
                    return (
                        <h2 className="article-heading" key={index}>
                            {renderInline(block.text)}
                        </h2>
                    );
                }

                if (block.type === "heading" && block.level === 3) {
                    return <h3 key={index}>{renderInline(block.text)}</h3>;
                }

                if (block.type === "unordered-list") {
                    return (
                        <ul className="wiki-list" key={index}>
                            {block.items.map((item) => (
                                <li key={item}>{renderInline(item)}</li>
                            ))}
                        </ul>
                    );
                }

                if (block.type === "ordered-list") {
                    return (
                        <ol className="method-list" key={index}>
                            {block.items.map((item, itemIndex) => (
                                <li
                                    className="method-step"
                                    key={`${itemIndex}-${item.text}`}
                                >
                                    <p className="method-text">
                                        {renderInline(item.text)}
                                    </p>
                                    {item.note ? (
                                        <p className="method-why">
                                            {renderInline(item.note)}
                                        </p>
                                    ) : null}
                                </li>
                            ))}
                        </ol>
                    );
                }

                if (block.type === "note") {
                    return (
                        <p className="method-why" key={index}>
                            {renderInline(block.text)}
                        </p>
                    );
                }

                return (
                    <p className="article-paragraph" key={index}>
                        {renderInline(block.text)}
                    </p>
                );
            })}
        </div>
    );
}

export default function ArticleView({ article }: ArticleViewProps) {
    const image = getMetadataString(article.metadata, "image");
    const imageAlt =
        getMetadataString(article.metadata, "imageAlt") ?? `${article.title} article image.`;
    const imageCaption = getMetadataString(article.metadata, "imageCaption");

    return (
        <div className="page-shell">
            <header className="topbar section-box">
                <div className="brand">
                    <Link className="wiki-link" href="/">
                        Culinipedia
                    </Link>
                    <p className="lede">
                        A culinary wiki for dishes, ingredients, techniques, and cooking ideas.
                    </p>
                </div>
                <form action="/" className="search-panel">
                    <label htmlFor="search">Search articles</label>
                    <input
                        id="search"
                        name="q"
                        placeholder="Search dishes, ingredients, concepts, techniques..."
                        type="search"
                    />
                </form>
            </header>

            <main className="content">
                <article className="detail-card section-box focus-card">
                    <div className="article-actions">
                        <div className="type-badge">{article.type}</div>
                        <Link
                            className="article-edit-link"
                            href={`/edit/${article.type}/${article.slug}`}
                        >
                            Edit
                        </Link>
                    </div>

                    <h1 className="article-title">{article.title}</h1>
                    <p className="focus-summary">{article.summary}</p>

                    {image ? (
                        <figure className="article-figure">
                            <img alt={imageAlt} className="article-image" src={image} />
                            {imageCaption ? <figcaption>{imageCaption}</figcaption> : null}
                        </figure>
                    ) : null}

                    <MarkdownArticle markdown={article.currentContentMd} />
                </article>
            </main>
        </div>
    );
}
