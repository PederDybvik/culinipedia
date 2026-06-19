import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, "..");
const contentDir = path.join(projectRoot, "content");
const linkPattern = /\[([^\]]+)\]\((recipe|ingredient|concept|technique):([a-z0-9-]+)\)/g;

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

function getMarkdownFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      return getMarkdownFiles(fullPath);
    }

    return entry.name.endsWith(".md") ? [fullPath] : [];
  });
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);

  if (!match) {
    return { frontmatter: {}, body: raw };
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

  return { frontmatter, body: match[2] };
}

function parseTitleAndSummary(body) {
  const lines = body.split(/\r?\n/);
  const titleLine = lines.find((line) => line.startsWith("# "));
  const title = titleLine ? titleLine.replace(/^# /, "").trim() : "Untitled";
  const titleIndex = titleLine ? lines.indexOf(titleLine) : -1;
  let index = titleIndex + 1;

  while (index < lines.length && !lines[index].trim()) {
    index += 1;
  }

  const summaryLines = [];
  while (index < lines.length && !lines[index].startsWith("## ")) {
    if (lines[index].trim()) {
      summaryLines.push(lines[index].trim());
    }
    index += 1;
  }

  return { title, summary: summaryLines.join(" ") };
}

function extractLinks(raw) {
  return Array.from(raw.matchAll(linkPattern)).map((match, index) => ({
    label: match[1],
    targetType: match[2],
    targetSlug: match[3],
    position: index,
  }));
}

function parseArticle(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const { frontmatter, body } = parseFrontmatter(raw);
  const { title, summary } = parseTitleAndSummary(body);

  if (!frontmatter.type || !frontmatter.slug) {
    throw new Error(`${path.relative(projectRoot, filePath)} is missing type or slug frontmatter.`);
  }

  return {
    type: frontmatter.type,
    slug: frontmatter.slug,
    title,
    summary,
    currentContentMd: raw,
    sourcePath: path.relative(projectRoot, filePath),
    metadata: frontmatter,
    links: extractLinks(raw),
  };
}

async function upsertArticles(articles) {
  const importedArticles = [];

  for (const article of articles) {
    const importedArticle = await prisma.article.upsert({
      where: {
        type_slug: {
          type: article.type,
          slug: article.slug,
        },
      },
      update: {
        title: article.title,
        summary: article.summary,
        currentContentMd: article.currentContentMd,
        sourcePath: article.sourcePath,
        metadata: article.metadata,
      },
      create: {
        type: article.type,
        slug: article.slug,
        title: article.title,
        summary: article.summary,
        currentContentMd: article.currentContentMd,
        sourcePath: article.sourcePath,
        metadata: article.metadata,
      },
    });

    const latestRevision = await prisma.articleRevision.findFirst({
      where: { articleId: importedArticle.id },
      orderBy: { revisionNumber: "desc" },
    });

    if (!latestRevision || latestRevision.contentMd !== article.currentContentMd) {
      const revision = await prisma.articleRevision.create({
        data: {
          articleId: importedArticle.id,
          revisionNumber: (latestRevision?.revisionNumber ?? 0) + 1,
          contentMd: article.currentContentMd,
          editSummary: `Import ${article.sourcePath}`,
        },
      });

      await prisma.article.update({
        where: { id: importedArticle.id },
        data: { currentRevisionId: revision.id },
      });
    }

    importedArticles.push(importedArticle);
  }

  return importedArticles;
}

async function upsertLinks(articles, articleRecords) {
  const articleByKey = new Map(
    articleRecords.map((article) => [`${article.type}:${article.slug}`, article]),
  );

  for (const article of articles) {
    const sourceArticle = articleByKey.get(`${article.type}:${article.slug}`);

    if (!sourceArticle) {
      continue;
    }

    await prisma.articleLink.deleteMany({
      where: { sourceArticleId: sourceArticle.id },
    });

    if (!article.links.length) {
      continue;
    }

    await prisma.articleLink.createMany({
      data: article.links.map((link) => ({
        sourceArticleId: sourceArticle.id,
        targetArticleId: articleByKey.get(`${link.targetType}:${link.targetSlug}`)?.id,
        targetType: link.targetType,
        targetSlug: link.targetSlug,
        label: link.label,
        position: link.position,
      })),
    });
  }
}

async function main() {
  const articles = getMarkdownFiles(contentDir).map(parseArticle);
  const articleRecords = await upsertArticles(articles);
  await upsertLinks(articles, articleRecords);

  const revisionCount = await prisma.articleRevision.count();
  const linkCount = await prisma.articleLink.count();

  console.log(
    `Imported ${articles.length} articles, ${revisionCount} revisions, and ${linkCount} links.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
