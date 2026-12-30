# Mert Can Bakır · Portfolio

[![CI](https://github.com/mertcanbakir94/portfolio-v2/actions/workflows/ci.yml/badge.svg)](https://github.com/mertcanbakir94/portfolio-v2/actions/workflows/ci.yml)

The portfolio of a senior UX/UI designer, in English and Turkish, with its own content panel.

**Live site:** [www.mertcanbakir.com](https://www.mertcanbakir.com)

![Share image of the site](lib/og-assets/home-en.png)

## What it does

**The site**

- Case studies built from modular sections and blocks. Each opens as a sheet over the home page and has its own indexable page.
- Light and dark themes.
- English and Turkish throughout, with localized metadata, share images and structured data.
- Password locks for individual case studies.
- A contact form with rate limits and bot checks.
- Motion that respects the visitor's reduced-motion setting.

**The panel**

- Edits projects, case studies, experience, home page copy, photographs, media and SEO settings in both languages.
- Changes stay drafts until they are published as one release.
- Shows missing translations, a change log and visitor numbers.
- The panel's interface is available in Turkish and English.

## Built with

- [Next.js](https://nextjs.org) (App Router), React and TypeScript
- Tailwind CSS, Motion and Lenis
- Zod for the content schema
- Supabase for the live content, plain files for local work
- Resend for contact mail
- Vitest and Playwright, with accessibility checks by axe
- Vercel for hosting, GitHub Actions for CI

## Getting started

Use Node.js 24, the version CI runs on.

```bash
npm install
npm run dev
```

The site runs at `http://localhost:3000`. To use the panel, create a local account first, then open `http://localhost:3000/panel`:

```bash
npm run panel:setup
```

No other setup is needed: without the Supabase settings, content is kept in `.data/cms` and starts from the content in `lib/`.

### Environment variables

`panel:setup` writes the first three to `.env.local`. The rest are optional in development.

| Variable | Purpose |
|---|---|
| `PANEL_ADMIN_EMAIL` | Sign-in e-mail of the panel's owner |
| `PANEL_ADMIN_PASSWORD_HASH` | scrypt hash of the panel password |
| `PANEL_SESSION_SECRET` | Signs the panel's sessions (32 characters or more) |
| `PANEL_HOST` | Host name the panel is served on in production |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `CMS_SERVER_TOKEN` | Store content in Supabase instead of local files |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` | Send mail from the contact form |
| `ANALYTICS_TOKEN` | Read visitor numbers from Vercel Web Analytics |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests |
| `npm run test:e2e` | Browser tests in Chrome (also `:webkit` and `:firefox`) |
| `npm run test:live` | Read-only checks of the live site |
| `npm run cms:pull`, `npm run cms:push` | Copy content between the live store and the local one |

The browser tests build the project and use their own content store, so they never touch real content. They need the account that `panel:setup` creates.

## Project structure

```
app/          Routes: the site under [locale], the panel under panel
assets/       Images and clips of the case studies and photographs
components/   UI, grouped by area (sections, case-study, work, photos, panel)
docs/         Case-study guide and the source of the UI kit animation
lib/          Content, content model, i18n and server code
scripts/      Panel setup and content sync
supabase/     Database migrations
tests/        Unit, browser and live-site tests
```

How a case study is written is described in [docs/case-study-template.md](docs/case-study-template.md).
