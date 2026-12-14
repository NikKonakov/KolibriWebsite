# Kolibri School website

As of 2026-12-14

1. [Start here](#start-here): requirements and commands
2. [Where things live](#where-things-live): texts, facts and photos
3. [Editing in Pages CMS](#editing-in-pages-cms): the school's forms, photos and the content check
4. [Facebook news](#facebook-news): token setup and daily refresh
5. [Deployment](#deployment): how Vercel builds the site
6. [Security](#security): the rules in short

Related: [AGENTS.md](AGENTS.md), the rules for changing the code.

## Start here

**The website of Kolibri, a Russian school for children in Calgary: Russian at `/`, English at `/en/`. React pages are prerendered to static HTML at build time; there is no server or API.**

Requirements: Node.js 20.19+ or 22.12+ (Vite 7) and pnpm (`corepack enable` installs the version set in `package.json`).

- [ ] `pnpm install`
- [ ] `pnpm dev`: the site on http://localhost:8080
- [ ] Before a pull request: `pnpm typecheck` and `pnpm test`

| Command              | What it does                                                                            |
| -------------------- | --------------------------------------------------------------------------------------- |
| `pnpm dev`           | Prepares the photos, then the development server with hot reload                        |
| `pnpm build`         | Content check, photos, Facebook news, the bundles, then prerendered pages in `dist/spa` |
| `pnpm check-content` | Only the content check of `content/*.json`                                              |
| `pnpm photos`        | Only the photo step: `content/photos/` → `public/photos/`                               |
| `pnpm news`          | Only the Facebook news step (needs `FB_PAGE_TOKEN`)                                     |
| `pnpm test`          | Unit tests (Vitest)                                                                     |
| `pnpm typecheck`     | TypeScript, strict mode                                                                 |
| `pnpm format`        | Prettier                                                                                |

To check a production build: `pnpm build`, then `npx vite preview`. It sends the same security headers as Vercel.

## Where things live

**Texts come from two places, each in Russian and English: the school's content in `content/*.json`, edited in Pages CMS, and the interface texts in `client/i18n/translations.ts`.**

| What                                    | Where                                                                                      |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| Hero, Why us, programs, levels, reviews | `content/*.json`, edited in Pages CMS (the forms are in `.pages.yml`)                      |
| Menu, buttons, headings, notes          | `client/i18n/translations.ts`; TypeScript checks both languages match                      |
| Phone, address, links, title for Google | `content/site.json` (the form «Контакты и ссылки»)                                         |
| Logo                                    | `public/logo.webp`, set in `client/content/school.ts`                                      |
| "School life" photos                    | `content/photos/`, listed in `content/gallery.json`; optional squares in `content/thumbs/` |
| News added by hand                      | `content/announcements.json` (the form «Объявления»)                                       |
| Colors and fonts                        | `tailwind.config.ts`, the `kolibri` palette                                                |
| Page sections                           | `client/components/`, in page order in `client/pages/Index.tsx`                            |
| Search engine tags                      | `client/seo/head.ts`                                                                       |

## Editing in Pages CMS

**The school edits its texts, photos, announcements and contacts at [app.pagescms.org](https://app.pagescms.org), without a GitHub account. Each save is a commit to this repository, and Vercel publishes it a few minutes later.**

| Form                       | File in `content/`   | What it edits                                                        |
| -------------------------- | -------------------- | -------------------------------------------------------------------- |
| «Главный экран»            | `hero.json`          | Headline, text, photo and the four facts under them                  |
| «Почему выбирают нас»      | `why-us.json`        | 1 to 8 reasons under the hero: an icon, a title and a short text     |
| «Направления и библиотека» | `programs.json`      | 1 to 5 program cards and the library card                            |
| «Уровни классов»           | `levels.json`        | 1 to 6 level cards                                                   |
| «Фотогалерея»              | `gallery.json`       | 2 to 40 "School life" photos with descriptions, in page order        |
| «Объявления»               | `announcements.json` | Up to 10 news items that aren't on Facebook, shown with the posts    |
| «Отзывы родителей»         | `reviews.json`       | Up to 12 parents' reviews; with none, the section is hidden          |
| «Контакты и ссылки»        | `site.json`          | Phone, WhatsApp, email, address, links, the title and text in Google |

- **Rows of cards**: the site picks the number of columns from the number of cards, so a card never sits alone at the end; that is why the lists have limits. With an odd number of photos, the last one is centred under the others. Reviews stand two abreast from tablets up, and an odd last review fills the whole row. The Why us reasons have no cards: as many stand side by side as the screen fits, and their icons alternate orange and teal.
- **Texts** sit in Russian and English side by side, and the forms require both. Only an announcement may stay in Russian: the English page then shows it in Russian. Translate both its title and its text, or neither.
- **Announcements** appear among the Facebook posts by date, 6 news cards in all. An announcement's link reads «Подробнее» ("Read more"), or «Читать в Facebook» when it leads to Facebook.
- **Photos** (JPG, PNG or WebP, up to 20 MB) are stored in `content/photos/` under a generated name of 24 letters and digits, so two uploads never clash. The site shows only copies made by the build: at most 1600 px, plus a 600×600 square for the gallery, both without metadata such as the place where the photo was taken. A hand-made square in `content/thumbs/<name>.webp` replaces the automatic crop. Keep the photos at the top level of the «Фото» library under the names Pages CMS gives them: the build skips a photo in a folder or with spaces or Cyrillic letters in its name, so the page leaves it out, as it does a deleted one.
- **Uploaded photos are public**: the original file stays in this public repository, with the camera location if it has one. Turn off location for the phone's camera, or remove it from the photo, before uploading.
- **The content check**: `scripts/check-content.mjs` runs first in every build, and each of its messages starts with the form to fix it in. The forms refuse most mistakes before saving: they have the check's lengths, required fields, list sizes and choices, and refuse a text of only spaces or a link with a space in it (`scripts/lib/pages-config.spec.mjs` keeps them in step). What only the build sees:
  - Warnings, listed in the build log while the site still goes live: an odd number of gallery photos (on phones the last one sits alone, centred), a photo under 600 px on its shorter side (blurry in the gallery), an announcement longer than its card (the card cuts it), an announcement with only its title or only its text translated, a gallery or announcement photo deleted, renamed or moved into a folder in the library (the page leaves it out, and hides the gallery when none are left), and files or fields in `content/` the site doesn't use. Deleting, renaming or moving a photo also leaves its hand-made square in `content/thumbs/` unused: harmless, but Pages CMS can't delete it, so delete it on GitHub when convenient.
  - Errors, which stop the build so the last good version stays online: the «Главный экран» photo deleted, renamed or moved into a folder in the library, a rare link the form lets through that still isn't a web address (such as `https://site:abc`), and mistakes in files edited outside the forms (broken JSON, a missing field).
- **If the site didn't change** a few minutes after a save, first check the branch menu in Pages CMS: it must show `main`, because a save on another branch never reaches the live site (it gets only a Vercel preview). Otherwise the build stopped. In Vercel, open the project's Deployments and the failed one's build log, or in GitHub the failed "Checks" run of the save: after "Content check failed" it lists what to fix, each line starting with the form's name. Fix it in Pages CMS and save again.
- **«Обновить новости из Facebook»**: a button in the Pages CMS sidebar (`actions` in `.pages.yml`) that runs the "Refresh Facebook news" workflow at once, instead of waiting for the morning run. It needs the `VERCEL_DEPLOY_HOOK` secret ([Facebook news](#facebook-news), step 6), GitHub Actions turned on for this repository, and the Pages CMS GitHub App's permission to run workflows (Actions, read and write): if GitHub asks the repository owner to approve new permissions for Pages CMS, approve them.
- **Checks on GitHub**: `.github/workflows/ci.yml` runs the content check, TypeScript, the tests and a full build on every push to `main`, Pages CMS saves included, and on every pull request. A failed check marks the commit in GitHub but doesn't stop Vercel, whose own build runs the same content check.

One-time setup (by someone who manages this repository):

1. **Install Pages CMS**: sign in at [app.pagescms.org](https://app.pagescms.org) with GitHub and install its GitHub App on this repository only. Open the repository there: the forms come from `.pages.yml`.
2. **Invite editors**: Pages CMS → Collaborators → Invite collaborator, with their email ([Pages CMS docs](https://pagescms.org/docs/guides/collaborators/)). They sign in with that address and can edit only what `.pages.yml` shows, never the code. Ask them to keep the branch menu on `main`: saves on another branch never go live.
3. **Failure emails**: in Vercel's notification settings, turn on emails about failed deployments, so a save that didn't go live gets noticed.
4. **WhatsApp number**: Pages CMS can't change files in `.github/`. When the number changes in «Контакты и ссылки», also change the link in `.github/ISSUE_TEMPLATE/config.yml` ([Problem reports](#problem-reports)).

## Facebook news

**The News section shows the 6 latest posts of the school's Facebook Page. The build downloads them, so Google reads them as part of the page.**

- Every card gets a title: the post's first line, or its first sentence. A
  sentence too long for a title stops at a comma and goes on in the text
  after "…".
- A one-line post becomes a card with only a title.
- A GitHub Action rebuilds the site every morning, so new posts appear within a day. The «Обновить новости из Facebook» button in Pages CMS runs it at once.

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

The footer link "Сообщить об ошибке на сайте" / "Report a website problem" opens a new GitHub issue with the form in `.github/ISSUE_TEMPLATE/site-problem.yml`. Reporters need a free GitHub account. Issues are public, so the form asks people not to share phone numbers, addresses or children's names. Questions about classes go to the school's WhatsApp instead (`.github/ISSUE_TEMPLATE/config.yml`).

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
- Content saved in Pages CMS is checked before every build (https links only, photos only from `content/photos/`, length limits) and shown as text, never as HTML.
- Photos on the site carry no metadata. The uploaded originals are public in the repository: see [Editing in Pages CMS](#editing-in-pages-cms).
