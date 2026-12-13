# Kolibri School website

As of 2026-12-13

1. [Start here](#start-here): requirements and commands
2. [Where things live](#where-things-live): texts, facts and photos
3. [Facebook news](#facebook-news): token setup and daily refresh
4. [Problem reports](#problem-reports): the footer link to a GitHub issue form
5. [Deployment](#deployment): how Vercel builds the site
6. [Security](#security): the rules in short

Related: [AGENTS.md](AGENTS.md), the rules for changing the code.

## Start here

**The website of Kolibri, a Russian school for children in Calgary: Russian at `/`, English at `/en/`. React pages are prerendered to static HTML at build time; there is no server or API.**

Requirements: Node.js 20.19+ or 22.12+ (Vite 7) and pnpm (`corepack enable` installs the version set in `package.json`).

- [ ] `pnpm install`
- [ ] `pnpm dev`: the site on http://localhost:8080
- [ ] Before a pull request: `pnpm typecheck` and `pnpm test`

| Command          | What it does                                                     |
| ---------------- | ---------------------------------------------------------------- |
| `pnpm dev`       | Development server with hot reload                               |
| `pnpm build`     | Facebook news, the bundles, then prerendered pages in `dist/spa` |
| `pnpm news`      | Only the Facebook news step (needs `FB_PAGE_TOKEN`)              |
| `pnpm test`      | Unit tests (Vitest)                                              |
| `pnpm typecheck` | TypeScript, strict mode                                          |
| `pnpm format`    | Prettier                                                         |

To check a production build: `pnpm build`, then `npx vite preview`. It sends the same security headers as Vercel.

## Where things live

**Every visible text is in `client/i18n/translations.ts`: change Russian and English together.**

| What                         | Where                                                           |
| ---------------------------- | --------------------------------------------------------------- |
| Texts in Russian and English | `client/i18n/translations.ts`; TypeScript checks both match     |
| Phone, address, links, logo  | `client/content/school.ts`                                      |
| "School life" photos         | `public/gallery/`, listed in `client/content/gallery.ts`        |
| News added by hand           | `client/content/news.ts` (optional)                             |
| Colors and fonts             | `tailwind.config.ts`, the `kolibri` palette                     |
| Page sections                | `client/components/`, in page order in `client/pages/Index.tsx` |
| Search engine tags           | `client/seo/head.ts`                                            |

## Facebook news

**The News section shows the 6 latest posts of the school's Facebook Page. The build downloads them, so Google reads them as part of the page.**

- Every card gets a title: the post's first line, or its first sentence. A
  sentence too long for a title stops at a comma and goes on in the text
  after "…".
- One-line posts under 80 characters, usually reel captions, are skipped.
- A GitHub Action rebuilds the site every morning, so new posts appear within a day.

One-time setup (about 30 minutes, by someone who manages the Page):

1. **Create a Meta app**: [developers.facebook.com/apps](https://developers.facebook.com/apps) → Create app → "Other" → "Business". Name it e.g. "Kolibri Website". Leave it in Development mode.
2. **Get a short-lived token**: [Graph API Explorer](https://developers.facebook.com/tools/explorer/) → pick the app → add permissions `pages_show_list` and `pages_read_engagement` → Generate Access Token → choose the Kolibri Page.
3. **Make it long-lived**: [Access Token Debugger](https://developers.facebook.com/tools/debug/accesstoken/) → paste the token → Debug → "Extend Access Token" → copy the new token.
4. **Get the Page token**: back in Graph API Explorer, paste the long-lived token and run `GET me/accounts`. Copy the `access_token` of the Kolibri Page. In the Access Token Debugger, "Expires" should say "Never".
5. **Add it to Vercel**: Project → Settings → Environment Variables → `FB_PAGE_TOKEN` = the Page token (Production and Preview) → redeploy.
6. **Daily refresh**: Vercel → Settings → Git → Deploy Hooks → create one for the production branch and copy its URL. GitHub → this repository → Settings → Secrets and variables → Actions → new secret `VERCEL_DEPLOY_HOOK` = that URL.

Test locally: `FB_PAGE_TOKEN=... pnpm news`, then `pnpm dev`.

If the token stops working (its creator lost access to the Page or changed their password, or Meta reset it), the build still succeeds and News shows only the Facebook button. The build log then says "Facebook returned an error": repeat steps 2–5.

## Problem reports

**The footer link «Сообщить об ошибке на сайте» / "Report a website problem" opens a new issue in this GitHub repository, with the form in `.github/ISSUE_TEMPLATE/site-problem.yml`.**

- Reporters need a free GitHub account. Issues are public, so the form asks for no phone numbers, addresses or children's names.
- The link works only while the repository is public and has issues turned on.
- GitHub's own "New issue" page also points questions about classes to the school's WhatsApp. That link is typed by hand in `.github/ISSUE_TEMPLATE/config.yml`: change it together with the number in `client/content/school.ts`.

## Deployment

**Vercel builds the site from GitHub with `pnpm build` and serves `dist/spa`.**

- The production branch goes live; other branches and pull requests get preview links.
- Settings: `FB_PAGE_TOKEN`, and `SITE_URL` for a custom domain (it defaults to the Vercel production domain). Both live in Vercel → Settings → Environment Variables.
- `vercel.json` sets the security headers, the `/en` → `/en/` redirect and real 404 responses.

## Security

**No secrets in git, no requests to other sites, and every link to another site opens with `rel="noopener noreferrer"`.**

- Secrets live only in Vercel's Environment Variables or a local `.env`, which git ignores. `.env.example` lists every setting.
- The Facebook token is used only at build time, sent in a request header and never logged or bundled.
- Security headers are in `shared/security-headers.ts` and mirrored in `vercel.json`; a test fails if the two differ.
- Fonts are self-hosted and news photos are downloaded at build time.
- Facebook data is validated: https links only, images under 5 MB with digit-only file names, a timeout on every request.
