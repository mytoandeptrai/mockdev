# StaffMock

AI technical interview practice: a curated question bank, CV analysis with an adaptive prep roadmap, timed mock
interviews by voice or text with an AI Tech Lead, and rubric feedback that quotes your own answers.
Built with Next.js 16, React 19, Supabase (Auth, Postgres, Storage) and Prisma 7.

## Features

| Route                        | What it does                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------ |
| `/login`, `/register`        | Supabase email/password auth (SSR cookies). Google is shown as "coming soon".        |
| `/`                          | Dashboard: the three steps of the product and your interview history.                |
| `/questions`                 | Question bank: filters, search, detail drawer, "Practice this question".             |
| `/interview/setup`           | Upload a CV (PDF), get the analysis and a 3-pillar roadmap, pick role, level, length. |
| `/interview/[sessionId]`     | Mock interview room: countdown, voice in/out with text fallback, then the feedback.  |
| `/admin/questions`           | Admins only: question CRUD, approve/archive, re-run ingestion.                       |

## Getting started

```bash
cp .env.example .env.local   # fill in Supabase, database and LLM values
pnpm install
pnpm db:push                 # sync prisma/schema.prisma to Supabase Postgres
pnpm db:setup                # RLS, profile/role triggers, private cv-uploads bucket + policies
pnpm db:seed                 # crawl GitHub sources + LLM generation (50+ questions, deduplicated)
pnpm db:set-admin you@example.com   # promote an existing account to ADMIN (sign in again afterwards)
pnpm dev
```

Notes:

- New accounts get a `profiles` row from a database trigger; `profiles.role` is mirrored into the auth token so
  `src/proxy.ts` can guard `/admin/*`. Admin API routes re-check the role in the database.
- If "Confirm email" is enabled in Supabase Auth, users must open the emailed link before signing in.
- CVs are stored in a private bucket under `<userId>/...`; text extraction (`unpdf`) and the LLM call run on the server.
- Voice uses the browser's Web Speech API (Chrome, Edge, Safari). Other browsers fall back to typing.

## Tech Stack

| Category             | Technologies                                          |
| -------------------- | ----------------------------------------------------- |
| Framework            | Next.js 16 (App Router, Turbopack), React 19          |
| Language             | TypeScript 5                                          |
| UI                   | Radix UI, shadcn/ui (new-york), Tailwind CSS 4        |
| Server state         | TanStack Query 5, Axios                               |
| Client state         | Zustand (`auto-zustand-selectors-hook`)               |
| Forms / validation   | React Hook Form + Zod 4                               |
| Internationalization | next-intl (typed messages, `en` + `vi`)               |
| Tables               | TanStack Table 8                                      |
| Lint / format        | Biome 2                                               |
| Tests                | Vitest, Testing Library                               |
| Git hooks            | Husky, lint-staged, commitlint (conventional commits) |

## Architecture

```
src/
  app/
    [locale]/              layout, providers, error, not-found, (auth)/login|register, (app)/questions|interview|admin
    api/                   BFF Route Handlers: auth, questions, resume, interviews, admin, health
    global-not-found.tsx   404 for URLs outside any locale
  proxy.ts                 next-intl + session guard (Next.js 16 name for middleware)
  api/<domain>/            keys, requests, queries, mutations, type, schema, index   (auth, questions, resume, interview)
  modules/<page>/          page-level UI: index.tsx, components/, hooks, __tests__/
  components/
    ui/                    shadcn/ui primitives (do not hand-edit, wrap them in common/)
    common/                shared app components (data table, sidebar, locale switcher, ...)
    form-field/            react-hook-form field wrappers
    providers/             QueryClient + theme providers
    utilities/             HStack, VStack, Show
  hooks/                   shared hooks + barrel (`useTranslations` is typed against src/messages)
  stores/                  zustand stores
  i18n/                    routing, request, navigation (locale-aware Link / useRouter / usePathname)
  messages/                en/*.json, vi/*.json + index.ts (compile-time key parity check)
  lib/                     utils (cn), dayjs, string helpers, server/ (server-only BFF helpers)
  utils/  constants/  config/  enums/  types/  styles/  assets/
```

Principles:

- **Thin pages, fat modules.** `app/**/page.tsx` only composes a module from `src/modules`.
- **One folder per API domain** under `src/api`. Components never call axios directly: they use the domain's `queries` /
  `mutations`. Query keys come from a factory (`questionQueryKeys`) and mutations invalidate it.
- **BFF.** The browser only talks to `/api/*`. Route Handlers use Prisma, Supabase and the LLM on the server.
- **Auth.** Supabase SSR keeps the session in `httpOnly` cookies. `src/proxy.ts` refreshes it, redirects anonymous
  visitors to `/login` and non-admins away from `/admin`. Route Handlers call `requireProfile` / `requireAdmin`.
- **i18n.** Never import `useTranslations` from `next-intl` (Biome blocks it): use `@/hooks` on the client and
  `@/hooks/use-translations-server` on the server. Add every key to **all** locales; `pnpm type-check` fails otherwise.
  Navigation helpers come from `@/i18n/navigation`.
- **Env.** Read environment variables only through `src/constants/env.ts` (validated with Zod).
- **Naming.** All files and folders are `kebab-case`.

## SEO

- `buildMetadata()` (`src/lib/seo.ts`) builds a page's full metadata: title, description, canonical, hreflang, Open Graph, Twitter, robots.
  Every page exports `generateMetadata` and calls it; the layout holds the title template and the `WebSite` JSON-LD
  (`components/seo/json-ld.tsx`).
- `app/sitemap.ts` lists `INDEXABLE_ROUTES` (the public login and register pages: the app sits behind the session guard) once per
  locale with hreflang alternates. Pages behind the guard pass `noIndex: true`.
- `app/robots.ts`, `app/manifest.ts`, `app/opengraph-image` and `app/twitter-image` are generated routes.
- Outside `NEXT_PUBLIC_APP_ENV=production` everything is `noindex` (robots.txt, meta robots and `X-Robots-Tag`).
- Security headers are set in `next.config.ts`.

## Scripts

Requirements: Node.js >= 22 (see `.nvmrc`) and pnpm.

| Script                            | Purpose                                   |
| --------------------------------- | ----------------------------------------- |
| `pnpm dev` / `build` / `start`    | Develop, build, serve                     |
| `pnpm lint` / `lint:fix`          | Biome lint                                |
| `pnpm format:check` / `format:fix`| Biome format                              |
| `pnpm type-check`                 | `next typegen` + `tsc --noEmit`           |
| `pnpm test` / `test:coverage`     | Vitest                                    |
| `pnpm check`                      | lint + type-check + test                  |
| `pnpm db:push` / `db:setup`       | Sync the Prisma schema / apply Supabase SQL |
| `pnpm db:seed` / `db:set-admin`   | Seed the question bank / promote an admin |

## Customization

- **Add an API domain:** copy `src/api/questions`, add the Route Handlers in `src/app/api/<domain>`.
- **Add a page:** create `src/modules/<name>-page`, then a thin route in `src/app/[locale]/`.
- **Add a locale:** add it to `LOCALES` in `src/i18n/routing.ts` and create `src/messages/<locale>/*.json`.
- **Theme:** edit the `@theme inline` block in `src/styles/globals.css`.
- **Site metadata:** `src/config/site.ts` and `src/app/[locale]/layout.tsx`.

## Docker

```bash
docker compose up --build   # frontend + nginx on http://localhost:8080
```

`NEXT_PUBLIC_*` values are build args (see `docker-compose.yml`).

## Commit convention

Conventional commits (`feat`, `fix`, `refactor`, ...), enforced by commitlint. Subjects are lowercase and imperative.
