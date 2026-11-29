# Kolibri School website: rules for code changes

The site's purpose, setup and deployment are in [README.md](README.md).

## What this is

- A static site: React 18 pages prerendered to HTML at build time (`scripts/prerender.mjs`) and hydrated in the browser, hosted on Vercel. There is no server and no API; don't add one.
- Russian at `/`, English at `/en/`, both from the same components.
- Vite 7, React Router 6, TypeScript (strict), Tailwind CSS 3, Radix Dialog for the photo viewer, lucide-react icons, Vitest. pnpm only.

## Structure

```
client/
├── App.tsx              Browser entry: hydrates the prerendered HTML
├── entry-server.tsx     Build-time entry used by scripts/prerender.mjs
├── AppRoutes.tsx        Routes: / (ru), /en (en), * (404)
├── pages/               Index (home page in one language), NotFound
├── components/          Page sections; Section, IconTile, ExternalLink helpers
├── content/             School facts, gallery photos, news
├── i18n/                translations.ts (every text), language detection
├── seo/head.ts          <head> tags and structured data per language
└── lib/                 cn() and buttonClass()
scripts/                 Build steps: Facebook news, prerender; lib/ has the tested helpers
shared/                  security-headers.ts, mirrored in vercel.json
public/                  Logo, icons, gallery photos
```

## Rules

- Routes live in `client/AppRoutes.tsx`, shared by the browser and the prerender. A new page also needs an entry in `PAGES` in `scripts/prerender.mjs`.
- Every visible text goes in `client/i18n/translations.ts`, in both `ru` and `en`; the `Dictionary` type keeps them in sync. Russian uses «» quotes and — dashes; English is Canadian English in sentence case.
- Keep the school's own wording of programs and reviews.
- Sections use the `Section` wrapper and colors from the `kolibri` palette in `tailwind.config.ts`.
- Grids use column counts that divide the number of cards, so no card sits alone in the last row.
- Comments explain why, not what the code does.

## Commands and tests

| Command          | Use                                                       |
| ---------------- | --------------------------------------------------------- |
| `pnpm dev`       | Development server on port 8080                           |
| `pnpm build`     | Facebook news, bundles and prerendered pages (`dist/spa`) |
| `pnpm test`      | Vitest                                                    |
| `pnpm typecheck` | TypeScript                                                |
| `pnpm format`    | Prettier                                                  |

- Run `pnpm typecheck` and `pnpm test` before every commit.
- `client/pages/Index.spec.tsx` renders both pages like the prerender and checks links, images, sections and the single `<h1>`.
- `scripts/lib/*.spec.mjs` test the news and site-address helpers; the news tests use real posts.
- `shared/security-headers.spec.ts` fails if `vercel.json` and `security-headers.ts` differ.
- To see News without a Facebook token, write an array of `NewsItem` (`client/content/news.ts`) to `client/content/news.generated.json` and photos to `public/news/fb/`. Both are git-ignored: never commit them. `pnpm build` overwrites the JSON first.

## Security rules

- Never commit secrets: use `.env` (git-ignored) locally and Vercel environment variables in production; document new settings in `.env.example`.
- Security headers live in `shared/security-headers.ts` and must be mirrored in `vercel.json` (a test enforces it). Loading anything from another site requires updating the Content Security Policy; self-host instead.
- Open external links with the `ExternalLink` component (adds `rel="noopener noreferrer"`).
- Treat data from third parties (Facebook, URLs, env values) as untrusted: validate before use.
