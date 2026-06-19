import "server-only";

export const openApiSpec = {
    openapi: "3.1.0",
    info: {
        title: "Culinipedia API",
        version: "0.1.0",
        description:
            "API for reading and editing markdown-backed culinary articles.",
    },
    servers: [
        {
            url: "http://localhost:3000",
            description: "Local development server",
        },
    ],
    paths: {
        "/api/articles": {
            get: {
                operationId: "listArticles",
                summary: "List articles",
                tags: ["Articles"],
                parameters: [
                    {
                        in: "query",
                        name: "q",
                        required: false,
                        schema: { type: "string" },
                        description: "Optional full-text search query.",
                    },
                    {
                        in: "query",
                        name: "type",
                        required: false,
                        schema: {
                            type: "string",
                            enum: ["recipe", "ingredient", "concept", "technique"],
                        },
                    },
                ],
                responses: {
                    "200": {
                        description: "Article summaries.",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ArticleListResponse" },
                            },
                        },
                    },
                    "400": { $ref: "#/components/responses/Error" },
                },
            },
        },
        "/api/articles/{type}/{slug}": {
            get: {
                operationId: "getArticle",
                summary: "Get an editable article document from the database",
                tags: ["Articles"],
                parameters: [
                    { $ref: "#/components/parameters/ArticleType" },
                    { $ref: "#/components/parameters/ArticleSlug" },
                ],
                responses: {
                    "200": {
                        description: "Article markdown, revisions, and parsed links.",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/ArticleDocumentResponse" },
                            },
                        },
                    },
                    "404": { $ref: "#/components/responses/Error" },
                },
            },
            post: {
                operationId: "saveArticleRevision",
                summary: "Save article markdown as a new anonymous revision",
                tags: ["Articles"],
                parameters: [
                    { $ref: "#/components/parameters/ArticleType" },
                    { $ref: "#/components/parameters/ArticleSlug" },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/SaveArticleRevisionRequest" },
                        },
                    },
                },
                responses: {
                    "200": {
                        description: "Saved revision identifiers.",
                        content: {
                            "application/json": {
                                schema: { $ref: "#/components/schemas/SaveArticleRevisionResponse" },
                            },
                        },
                    },
                    "400": { $ref: "#/components/responses/Error" },
                    "404": { $ref: "#/components/responses/Error" },
                },
            },
        },
        "/api/openapi": {
            get: {
                operationId: "getOpenApiSpec",
                summary: "Get the OpenAPI document",
                tags: ["Meta"],
                responses: {
                    "200": {
                        description: "OpenAPI 3.1 document.",
                        content: {
                            "application/json": {
                                schema: { type: "object" },
                            },
                        },
                    },
                },
            },
        },
    },
    components: {
        parameters: {
            ArticleType: {
                in: "path",
                name: "type",
                required: true,
                schema: {
                    type: "string",
                    enum: ["recipe", "ingredient", "concept", "technique"],
                },
            },
            ArticleSlug: {
                in: "path",
                name: "slug",
                required: true,
                schema: {
                    type: "string",
                    pattern: "^[a-z0-9-]+$",
                    example: "bolognese-sauce",
                },
            },
        },
        responses: {
            Error: {
                description: "Error response.",
                content: {
                    "application/json": {
                        schema: { $ref: "#/components/schemas/ErrorResponse" },
                    },
                },
            },
        },
        schemas: {
            ErrorResponse: {
                type: "object",
                required: ["error"],
                properties: {
                    error: { type: "string" },
                },
            },
            ArticleSummary: {
                type: "object",
                required: ["id", "slug", "type", "title", "summary", "updatedAt"],
                properties: {
                    id: { type: "string" },
                    slug: { type: "string", example: "bolognese-sauce" },
                    type: {
                        type: "string",
                        enum: ["recipe", "ingredient", "concept", "technique"],
                    },
                    title: { type: "string", example: "Bolognese Sauce" },
                    summary: { type: "string" },
                    updatedAt: { type: "string", format: "date-time" },
                },
            },
            ArticleListResponse: {
                type: "object",
                required: ["articles"],
                properties: {
                    articles: {
                        type: "array",
                        items: { $ref: "#/components/schemas/ArticleSummary" },
                    },
                },
            },
            ArticleDocumentResponse: {
                type: "object",
                required: ["article", "links", "revisions"],
                properties: {
                    article: {
                        type: "object",
                        required: [
                            "id",
                            "type",
                            "slug",
                            "title",
                            "summary",
                            "currentContentMd",
                        ],
                        properties: {
                            id: { type: "string" },
                            type: { type: "string" },
                            slug: { type: "string" },
                            title: { type: "string" },
                            summary: { type: "string" },
                            currentContentMd: { type: "string" },
                            currentRevisionId: { type: ["string", "null"] },
                            metadata: { type: ["object", "null"], additionalProperties: true },
                            sourcePath: { type: "string" },
                            createdAt: { type: "string", format: "date-time" },
                            updatedAt: { type: "string", format: "date-time" },
                        },
                    },
                    links: {
                        type: "array",
                        items: { $ref: "#/components/schemas/ArticleLink" },
                    },
                    revisions: {
                        type: "array",
                        items: { $ref: "#/components/schemas/ArticleRevision" },
                    },
                },
            },
            ArticleLink: {
                type: "object",
                required: ["id", "label", "position", "targetType", "targetSlug"],
                properties: {
                    id: { type: "string" },
                    label: { type: "string" },
                    position: { type: "integer" },
                    targetArticleId: { type: ["string", "null"] },
                    targetType: { type: "string" },
                    targetSlug: { type: "string" },
                },
            },
            ArticleRevision: {
                type: "object",
                required: [
                    "id",
                    "revisionNumber",
                    "editSummary",
                    "editorName",
                    "createdAt",
                ],
                properties: {
                    id: { type: "string" },
                    revisionNumber: { type: "integer" },
                    editSummary: { type: "string" },
                    editorName: { type: "string", example: "anonymous" },
                    createdAt: { type: "string", format: "date-time" },
                },
            },
            SaveArticleRevisionRequest: {
                type: "object",
                required: ["contentMd"],
                properties: {
                    contentMd: {
                        type: "string",
                        description:
                            "Full markdown document including type and slug frontmatter.",
                    },
                    editSummary: {
                        type: "string",
                        description:
                            "Optional edit summary. Defaults to Anonymous edit.",
                    },
                },
            },
            SaveArticleRevisionResponse: {
                type: "object",
                required: ["articleId", "revisionId", "revisionNumber"],
                properties: {
                    articleId: { type: "string" },
                    revisionId: { type: "string" },
                    revisionNumber: { type: "integer" },
                },
            },
        },
    },
    tags: [
        { name: "Articles", description: "Database-backed article endpoints." },
        { name: "Meta", description: "API documentation endpoints." },
    ],
} as const;
