# StaffMock

AI technical interview practice for developers: a public question bank, CV analysis with a prep roadmap, timed mock
interviews by voice or text with an AI Tech Lead, and rubric feedback that quotes your own answers. English and
Vietnamese.

Built with Next.js 16, React 19, Supabase (Auth, Postgres, Storage), Prisma 7 and PayOS.

## Features

- **Question bank.** Frontend, backend, system design, CS fundamentals and behavioral questions with traps and answer
  guides. Public and indexable; signed-in users get filters, a detail drawer and "Practice this question".
- **CV analysis.** Upload a PDF, get strengths, gaps and a 3-pillar prep roadmap.
- **Job description (optional).** Paste or upload a JD for one interview: CV/JD match, missing skills, topics to review,
  questions that follow the JD and a per-requirement assessment in the feedback.
- **Mock interview.** Timed, voice (Web Speech API) or text, follow-up questions, one hint per question.
- **Feedback and history.** Rubric scores with quoted evidence, full transcript, score progress chart, delete.
- **Saved questions.** Save from an interview or the bank with your answer, the hint, an AI outline, private notes, a
  mastered / needs-review status and "Practice again".
- **Plans and payments.** Free, Pro and Max with monthly and yearly terms, per-period and per-day limits on interviews
  and CV analyses, PayOS checkout (QR / bank transfer).
- **Admin.** Questions, plans and prices, payment orders, users (role, plan, block, delete) and every user's interviews.
- **SEO and legal.** Landing, pricing, a page per question, sitemap, JSON-LD, privacy, terms, refund policy, content
  sources and about pages.

## Routes

| Route | Access | What it does |
| --- | --- | --- |
| `/`, `/pricing` | Public | Landing page and price list. Signed-in users go to `/dashboard` and `/billing`. |
| `/questions`, `/questions/[slug]` | Public | Question list and one page per question. Signed-in users on the list go to `/question-bank`. |
| `/privacy`, `/terms`, `/refund-policy`, `/content-sources`, `/about` | Public | Legal and contact pages. |
| `/login` | Public | Google sign-in through Supabase, the only way to sign in or sign up (enable the Google provider in Supabase and allow `<origin>/**` as a redirect URL). `/register` redirects here. |
| `/dashboard` | User | Product steps and the latest interviews. |
| `/question-bank` | User | Question bank with filters, search and save. |
| `/interview/setup`, `/interview/[sessionId]` | User | CV, optional JD, role/level/length, then the interview room and its feedback. |
| `/history`, `/saved` | User | Interview history with progress chart; saved questions. |
| `/billing` | User | Current plan, usage, plans, checkout and payment history. |
| `/admin/questions`, `/admin/plans`, `/admin/orders`, `/admin/users`, `/admin/interviews` | Admin | Management pages. |

Every route also exists under `/vi`.

## Getting started

Requirements: Node.js >= 22 (see `.nvmrc`), pnpm, a Supabase project and a Gemini API key.

```bash
cp .env.example .env.local   # fill in Supabase, database and LLM values
pnpm install
pnpm db:push                 # sync prisma/schema.prisma to Supabase Postgres
pnpm db:setup                # RLS, profile/role triggers, private cv-uploads bucket + policies
pnpm db:seed                 # crawl GitHub sources + LLM generation, deduplicated
pnpm db:set-admin you@example.com   # promote an existing account to ADMIN (sign in again afterwards)
pnpm dev
```

Notes:

- New accounts get a `profiles` row from a database trigger; `profiles.role` is mirrored into the auth token so
  `src/proxy.ts` can guard `/admin/*`. Admin API routes re-check the role in the database.
- Sign-in is Google only. Turn the Email provider off in Supabase (Authentication > Sign In / Providers), otherwise
  accounts can still be created with the public anon key outside the app.
- CVs are stored in a private bucket under `<userId>/...`; text extraction (`unpdf`) and the LLM call run on the server.
- Voice uses the browser's Web Speech API (Chrome, Edge, Safari). Other browsers fall back to typing. Only the
  transcribed text is stored.
- The Free, Pro and Max plans are created on first use; edit them in `/admin/plans`.

## Environment variables

All variables are documented in `.env.example` and validated in `src/constants/env.ts`.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_ENV` | Only `production` is indexable; any other value sends `noindex`. |
| `NEXT_PUBLIC_APP_URL` | Public origin without trailing slash, e.g. `https://staffmock.vercel.app`. Used for canonical URLs, sitemap and payment return URLs. |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional Search Console verification value. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_STORAGE_BUCKET_CV` | Supabase Auth and Storage. |
| `DATABASE_URL`, `DIRECT_URL` | Supabase Postgres: transaction pooler for the app, session pooler for the Prisma CLI. |
| `GEMINI_API_KEY`, `GEMINI_BASE_URL`, `GEMINI_MODEL` | Primary LLM (OpenAI-compatible Gemini endpoint). |
| `LLM_BASE_URL`, `LLM_MODEL`, `AGNES_API_KEY`, `LLM_TIMEOUT_MS` | Optional fallback LLM. |
| `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `PAYOS_BASE_URL` | PayOS payment channel. |
| `PAYMENT_MOCK` | `true` = without PayOS keys, orders are paid with a "simulate payment" button. Local testing only. |

## Plans and payments

- A plan grants a number of interviews and CV analyses per period, plus a daily interview limit. Limits are checked
  before the AI is called; an interview is charged once when it starts.
- Paid periods last 30 days (monthly) or 365 days (yearly, allowance renewed every 30 days) and do not renew
  automatically. Unused allowance does not carry over. The Free plan resets each calendar month.
- Buying the plan you already have queues the new period after the current one; buying a different plan starts it
  immediately.
- Checkout creates a PayOS link valid for 15 minutes. The webhook is only a signal: the server asks PayOS for the paid
  amount before activating, and an order is credited once.

To take real payments, set the three `PAYOS_*` keys, set `PAYMENT_MOCK=false` and register
`<NEXT_PUBLIC_APP_URL>/api/billing/webhook` as the webhook URL in the PayOS dashboard. Without keys and without
`PAYMENT_MOCK=true`, checkout is closed.

## Deploying to Vercel

1. Import the repository and add every variable from `.env.example` to the project.
2. Set `NEXT_PUBLIC_APP_URL` to the production origin and `NEXT_PUBLIC_APP_ENV=production`. Without the second one the
   whole site is `noindex`.
3. Add the production origin to Supabase Auth > URL Configuration.
4. Register the PayOS webhook URL (see above).
5. Submit `<origin>/sitemap.xml` in Google Search Console.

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
    [locale]/              layout, providers, error, not-found, (auth)/login, (public)/ landing, pricing, questions, legal; (app)/ dashboard, interview, history, saved, billing, admin
    api/                   BFF Route Handlers: auth, questions, resume, interviews, job-descriptions, saved-questions, billing, admin, health
    global-not-found.tsx   404 for URLs outside any locale
  proxy.ts                 next-intl + session guard (Next.js 16 name for middleware)
  api/<domain>/            keys, requests, queries, mutations, type, schema, index   (auth, questions, resume, interview, saved, billing, admin-users)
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
- **Auth.** Supabase SSR keeps the session in `httpOnly` cookies. `src/proxy.ts` refreshes it, sends anonymous
  visitors of private pages to `/login?next=...`, signed-in visitors of marketing pages to the app, and non-admins
  away from `/admin`. Blocked accounts cannot sign in or call the API. Route Handlers call `requireProfile` / `requireAdmin`.
- **i18n.** Never import `useTranslations` from `next-intl` (Biome blocks it): use `@/hooks` on the client and
  `@/hooks/use-translations-server` on the server. Add every key to **all** locales; `pnpm type-check` fails otherwise.
  Navigation helpers come from `@/i18n/navigation`.
- **Env.** Read environment variables only through `src/constants/env.ts` (validated with Zod).
- **Naming.** All files and folders are `kebab-case`.

## SEO

- `buildMetadata()` (`src/lib/seo.ts`) builds a page's full metadata: title, description, canonical, hreflang, Open Graph, Twitter, robots.
  Every page exports `generateMetadata` and calls it. JSON-LD helpers in the same file cover Organization, WebSite,
  SoftwareApplication with offers, FAQPage, ItemList, Article and BreadcrumbList.
- `app/sitemap.ts` lists `INDEXABLE_ROUTES` (landing, questions, pricing, legal pages) and every approved question, once
  per locale with hreflang alternates. Pages behind the session guard and search results pass `noIndex: true`.
- `app/robots.ts` blocks `/api/` and the private routes. `app/manifest.ts`, `app/opengraph-image` and
  `app/twitter-image` are generated routes.
- Outside `NEXT_PUBLIC_APP_ENV=production` everything is `noindex` (robots.txt, meta robots and `X-Robots-Tag`).
- Security headers are set in `next.config.ts`.

## Legal pages and content sources

The text of the legal pages lives in `src/modules/legal/content/{en,vi}.ts`; the operator name and contact email are in
`src/config/site.ts`. Update `LEGAL_UPDATED_AT` in `src/modules/legal/types.ts` when the text changes.

Part of the question bank is collected from public GitHub repositories, some of which publish no license or do not
allow republication. Each question links to its source, and `/content-sources` lists the sources with their license
and the removal process. Review this before running the site commercially.

## Scripts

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
