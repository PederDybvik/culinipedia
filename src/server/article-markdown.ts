export type ParsedArticleMarkdown = {
    type: string;
    slug: string;
    title: string;
    summary: string;
    metadata: Record<string, string>;
    links: Array<{
        label: string;
        targetType: string;
        targetSlug: string;
        position: number;
    }>;
};

const LINK_PATTERN =
    /\[([^\]]+)\]\((recipe|ingredient|concept|technique):([a-z0-9-]+)\)/g;

export function parseFrontmatter(raw: string) {
    const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

    if (!match) {
        return { frontmatter: {} as Record<string, string>, body: raw };
    }

    const frontmatter = Object.fromEntries(
        match[1]
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => {
                const separator = line.indexOf(":");
                const key = line.slice(0, separator).trim();
                const value = line.slice(separator + 1).trim();
                return [key, value];
            }),
    );

    return {
        frontmatter,
        body: match[2],
    };
}

export function parseTitleAndSummary(body: string) {
    const lines = body.split(/\r?\n/);
    const titleLine = lines.find((line) => line.startsWith("# "));
    const title = titleLine ? titleLine.replace(/^# /, "").trim() : "Untitled";
    const titleIndex = titleLine ? lines.indexOf(titleLine) : -1;

    let index = titleIndex + 1;
    while (index < lines.length && !lines[index].trim()) {
        index += 1;
    }

    const summaryLines: string[] = [];
    while (index < lines.length && !lines[index].startsWith("## ")) {
        if (lines[index].trim()) {
            summaryLines.push(lines[index].trim());
        }
        index += 1;
    }

    return { title, summary: summaryLines.join(" ") };
}

export function extractArticleLinks(raw: string) {
    return Array.from(raw.matchAll(LINK_PATTERN)).map((match, index) => ({
        label: match[1],
        targetType: match[2],
        targetSlug: match[3],
        position: index,
    }));
}

export function parseArticleMarkdown(raw: string): ParsedArticleMarkdown {
    const { frontmatter, body } = parseFrontmatter(raw);
    const { title, summary } = parseTitleAndSummary(body);

    if (!frontmatter.type || !frontmatter.slug) {
        throw new Error("Article markdown needs type and slug frontmatter.");
    }

    return {
        type: frontmatter.type,
        slug: frontmatter.slug,
        title,
        summary,
        metadata: frontmatter,
        links: extractArticleLinks(raw),
    };
}
