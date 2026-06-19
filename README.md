# Culinipedia Prototype

Culinipedia is a simple Next.js prototype for a culinary wiki.

It is not a recipe blog or sponsorship surface. The goal is to make editable article pages for dishes, ingredients, techniques, and cooking ideas, with clear internal links and revision history.

## Stack

- Next.js App Router
- React
- Postgres for article storage
- Prisma for schema and database access
- Markdown as the article format
- Swagger/OpenAPI for API documentation

## Run Locally

```bash
npm install
npm run db:setup
npm run dev
```

Then open `http://localhost:3000`.

## Local Database

The app reads articles from Postgres. The markdown files in `content/` are seed data for local development.

Start Postgres, apply the schema, and import the existing markdown articles:

```bash
npm run db:setup
```

Useful commands:

```bash
npm run db:start     # start or create the Podman Postgres container
npm run db:push      # sync prisma/schema.prisma to Postgres
npm run db:seed      # import content/**/*.md as articles, revisions, and links
npm run db:studio    # open Prisma Studio
npm run db:stop      # stop the local Postgres container
```

The local connection string is defined in `.env` and documented in `.env.example`:

```bash
DATABASE_URL="postgresql://culinipedia:culinipedia@localhost:5432/culinipedia?schema=public"
```

The import stores each markdown file as an `Article`, creates revision snapshots in `ArticleRevision`, and parses links such as `[Red Wine](ingredient:red-wine)` into `ArticleLink`.

## Article Editor

Article pages include an `Edit` link that opens a split markdown editor:

```text
/edit/recipe/bolognese-sauce
```

The editor loads the article body from Postgres, shows markdown on the left and a rendered preview on the right, and saves a new `ArticleRevision` with `editorName` set to `anonymous`.

## API and UI Boundaries

The project keeps the main code paths separated by responsibility:

- `app/api/**`: HTTP API routes.
- `app/**/page.tsx`: server-rendered pages.
- `src/client/**`: browser-only React components marked with `"use client"`.
- `src/server/**`: server-only helpers such as Prisma and OpenAPI definitions.
- `src/components/**`: shared rendering components.

API docs are available at:

```text
http://localhost:3000/api-docs
```

The raw OpenAPI document is available at:

```text
http://localhost:3000/api/openapi
```

The documented API currently supports listing articles, loading editable article markdown, and saving anonymous article revisions.

## Current Seed Data

- Bolognese Sauce
- Carbonara
- Mushroom Risotto
- Supporting ingredient, concept, and technique articles
