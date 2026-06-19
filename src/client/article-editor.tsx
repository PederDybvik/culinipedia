"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

type ArticleEditorProps = {
    article: {
        type: string;
        slug: string;
        title: string;
        contentMd: string;
    };
};

function stripFrontmatter(markdown: string) {
    return markdown.replace(/^---\n[\s\S]*?\n---\n?/, "");
}

function renderInline(text: string) {
    const segments: React.ReactNode[] = [];
    const linkPattern =
        /\[([^\]]+)\]\((recipe|ingredient|concept|technique):([a-z0-9-]+)\)/g;
    let lastIndex = 0;

    for (const match of text.matchAll(linkPattern)) {
        const [fullMatch, label, type, slug] = match;
        const index = match.index ?? 0;

        if (index > lastIndex) {
            segments.push(text.slice(lastIndex, index));
        }

        segments.push(
            <a className="wiki-link" href={`/${type}/${slug}`} key={`${type}-${slug}-${index}`}>
                {label}
            </a>,
        );

        lastIndex = index + fullMatch.length;
    }

    if (lastIndex < text.length) {
        segments.push(text.slice(lastIndex));
    }

    return segments.length ? segments : text;
}

function MarkdownPreview({ markdown }: { markdown: string }) {
    const lines = stripFrontmatter(markdown).split(/\r?\n/);

    return (
        <article className="editor-preview-article">
            {lines.map((rawLine, index) => {
                const line = rawLine.trim();

                if (!line) {
                    return null;
                }

                if (line.startsWith("### ")) {
                    return <h3 key={index}>{renderInline(line.replace(/^### /, ""))}</h3>;
                }

                if (line.startsWith("## ")) {
                    return <h2 key={index}>{renderInline(line.replace(/^## /, ""))}</h2>;
                }

                if (line.startsWith("# ")) {
                    return <h1 key={index}>{renderInline(line.replace(/^# /, ""))}</h1>;
                }

                const orderedItem = line.match(/^\d+\.\s+(.*)$/);
                if (orderedItem) {
                    return (
                        <p className="editor-preview-list-item" key={index}>
                            <span>{line.match(/^\d+/)?.[0]}.</span>
                            {renderInline(orderedItem[1])}
                        </p>
                    );
                }

                if (line.startsWith("- ")) {
                    return (
                        <p className="editor-preview-list-item" key={index}>
                            <span>-</span>
                            {renderInline(line.replace(/^- /, ""))}
                        </p>
                    );
                }

                if (line.toLowerCase().startsWith("why:")) {
                    return (
                        <p className="editor-preview-why" key={index}>
                            {renderInline(line)}
                        </p>
                    );
                }

                return <p key={index}>{renderInline(line)}</p>;
            })}
        </article>
    );
}

export default function ArticleEditor({ article }: ArticleEditorProps) {
    const [content, setContent] = useState(article.contentMd);
    const [summary, setSummary] = useState("");
    const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
    const [message, setMessage] = useState("");
    const [isPending, startTransition] = useTransition();

    function saveRevision() {
        setStatus("idle");
        setMessage("");

        startTransition(async () => {
            const response = await fetch(`/api/articles/${article.type}/${article.slug}`, {
                body: JSON.stringify({
                    contentMd: content,
                    editSummary: summary,
                }),
                headers: {
                    "Content-Type": "application/json",
                },
                method: "POST",
            });
            const payload = await response.json();

            if (!response.ok) {
                setStatus("error");
                setMessage(payload.error || "The revision could not be saved.");
                return;
            }

            setStatus("saved");
            setMessage(`Saved revision ${payload.revisionNumber} as anonymous.`);
        });
    }

    return (
        <div className="editor-shell">
            <header className="editor-header">
                <div>
                    <Link className="wiki-link" href={`/${article.type}/${article.slug}`}>
                        Back to article
                    </Link>
                    <h1>Edit {article.title}</h1>
                </div>
                <button
                    className="editor-save"
                    disabled={isPending}
                    onClick={saveRevision}
                    type="button"
                >
                    {isPending ? "Saving..." : "Save revision"}
                </button>
            </header>

            <div className="editor-summary">
                <label htmlFor="edit-summary">Edit summary</label>
                <input
                    id="edit-summary"
                    onChange={(event) => setSummary(event.target.value)}
                    placeholder="Shortly describe what changed"
                    value={summary}
                />
                {message ? (
                    <p className={status === "error" ? "editor-error" : "editor-success"}>
                        {message}
                    </p>
                ) : null}
            </div>

            <main className="editor-grid">
                <section className="editor-pane">
                    <div className="editor-pane-heading">Markdown</div>
                    <textarea
                        aria-label="Article markdown"
                        className="markdown-editor"
                        onChange={(event) => setContent(event.target.value)}
                        spellCheck={false}
                        value={content}
                    />
                </section>

                <section className="editor-pane editor-preview">
                    <div className="editor-pane-heading">Preview</div>
                    <MarkdownPreview markdown={content} />
                </section>
            </main>
        </div>
    );
}
