# zxxdev.github.io

Source code of my personal site: who I am, what I build and how each project works.
It is a static site built with Astro and published on GitHub Pages.

**Live site: https://zxxdev.github.io**

[![CI](https://github.com/zxxdev/zxxdev.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/zxxdev/zxxdev.github.io/actions/workflows/ci.yml)
[![Deploy](https://github.com/zxxdev/zxxdev.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/zxxdev/zxxdev.github.io/actions/workflows/deploy.yml)
[![CodeQL](https://github.com/zxxdev/zxxdev.github.io/actions/workflows/codeql.yml/badge.svg)](https://github.com/zxxdev/zxxdev.github.io/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/github/license/zxxdev/zxxdev.github.io)](LICENSE)
<br>
[![Progress](https://zxxdev.github.io/quality/badge.svg)](https://zxxdev.github.io/quality/progress.html)
[![Lighthouse performance](https://img.shields.io/endpoint?url=https%3A%2F%2Fzxxdev.github.io%2Fquality%2Flighthouse-performance.json)](#quality)
[![Lighthouse accessibility](https://img.shields.io/endpoint?url=https%3A%2F%2Fzxxdev.github.io%2Fquality%2Flighthouse-accessibility.json)](#quality)
[![Lighthouse best practices](https://img.shields.io/endpoint?url=https%3A%2F%2Fzxxdev.github.io%2Fquality%2Flighthouse-best-practices.json)](#quality)
[![Lighthouse SEO](https://img.shields.io/endpoint?url=https%3A%2F%2Fzxxdev.github.io%2Fquality%2Flighthouse-seo.json)](#quality)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.png">
  <img src="docs/images/home-light.png" width="1280" alt="The home page of zxxdev.github.io: the alias, the headline 'Systems engineer building backend services and the platforms they run on', a short introduction, three buttons and the first project cards.">
</picture>

<sub>Screenshots are made by <code>scripts/screenshots.ts</code> with Playwright, never by hand.
The image follows your GitHub theme.</sub>

## Contents

- [Why it exists](#why-it-exists)
- [What it does](#what-it-does)
- [How it works](#how-it-works)
- [Technical decisions](#technical-decisions)
- [Quality](#quality)
- [Development](#development)
- [Security and privacy](#security-and-privacy)
- [Limitations and roadmap](#limitations-and-roadmap)
- [License](#license)

## Why it exists

A CV lists technologies; it does not show how someone works. This site is the entry point to my
projects: what each one solves, how it is built and which decisions were made along the way. It is
also a project in itself, built with the same rules as the others: every change goes through a
pull request, automated checks and an automatic deployment.

## What it does

Today:

- A sharp visual design: near-black and neutral greys, cards with a hairline border and no blur,
  self-hosted Geist fonts, and one colour per kind of project from a closed list.
- Light and dark themes. The site follows the system setting until the visitor picks one with the
  switch; the choice is remembered and applied before the page is drawn, so there is no flash.
- English and Spanish. English pages keep their addresses (`/about/`) and Spanish ones live under
  `/es/` (`/es/sobre-mi/`). A link in the header opens the same page in the other language, each page
  tells search engines about its other version (`hreflang`), and the English home page sends a
  Spanish browser to `/es/` on its first visit. Unit tests fail if a page or a project file exists in
  one language only ([ADR 0007](docs/adr/0007-spanish-and-english.md)).
- A header with the main navigation, which folds into a menu button on small screens, a skip link
  for keyboard users, a footer and a "page not found" page in both languages.
- A home page with the headline, the featured projects, how I work and the technologies the
  projects use, and an About page with the story and the path so far. Their text lives in typed
  data files (`src/data/profile.ts`, `src/i18n/ui.ts`), one version per language, not in the markup.
- Every public repository of the account on the Projects page, with no file to write: its
  description, topics, languages and latest release come from GitHub while the site is built
  ([ADR 0006](docs/adr/0006-projects-from-the-repository-list.md)). A project that deserves its own
  text and screenshot gets a Markdown file, checked against a schema while building: a missing
  field, an unknown technology or an early version without its number stops the build and says
  where.
- A Projects page with every project and a filter by technology (`/projects/?tech=lua`), and a page
  per project with what it solves, how it works, the decisions behind it and its stack.

  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/projects-dark.png">
    <img src="docs/images/projects-light.png" width="768" alt="The Projects page filtered by TypeScript: the TypeScript button is pressed, a line says how many projects are shown, and the matching project cards are shown with their covers.">
  </picture>

- Project cards with a real screenshot as the cover when the project has one, or a cover generated
  in the project's colour until then, and a status tag built from the version the project declares
  (copied into the project file from the project's own version file).
- Data from GitHub for each project, asked for while the site is built: the date of the last change
  on every card, and the latest release, stars and languages on each project page. If GitHub does
  not answer, the build uses a saved copy (`src/data/github-snapshot.json`), still publishes, and
  the page says which one it shows and from when. The site rebuilds every day, so a new repository
  appears by the next day.
- An About page with links to its sections, which mark the one being read, and the Azure exams
  passed, and a Contact page: everything goes through GitHub, and security problems through its
  private reporting.
- Search with [Pagefind](https://pagefind.app/): an index of the built pages, made by `pnpm build`
  and served as static files, so there is no search server. Each language searches its own pages, a
  search can be linked (`/search/?q=lua`), and only the main content of each page is indexed
  ([ADR 0009](docs/adr/0009-search-and-sharing-without-a-server.md)).
- For search engines and social networks: a sitemap with every page in both languages, a
  `robots.txt` that points to it, structured data (schema.org) on the home, About, Contact and project
  pages, and a 1200 × 630 preview image for every page, drawn after the build from the page's own
  title and description.
- Automatic checks on every pull request: lint, formatting, type checking, unit tests, a dependency
  audit, a security scan and a full build; then the built site in a real browser (end-to-end and
  accessibility tests) and Lighthouse, which fails the pull request if a score drops under 95.
- Automatic publishing to GitHub Pages on every merge to `main`, after the same tests run again on
  the build being published. The deployment also publishes the [quality badges](#quality).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-mobile-dark.png">
  <img src="docs/images/home-mobile-light.png" width="260" alt="The home page on a 360 px phone with the menu open: a panel under the Menu button lists Home, Projects, About, Contact and Search, over the headline and the buttons.">
</picture>

<sub>The home page on a 360 px wide phone, the narrowest the site is designed for, with the menu
open.</sub>

Coming next (see [roadmap](#limitations-and-roadmap)): short notes on the projects' technical
decisions, with an RSS feed.

## How it works

```mermaid
flowchart LR
    A[Branch with changes] -->|pull request| B[CI workflow]
    B --> C{Lint, format,<br/>types, audit,<br/>unit tests, build}
    C -->|green| T{Browser tests,<br/>axe, Lighthouse}
    C -->|red| A
    T -->|red| A
    T -->|green| D[Squash merge to main]
    D --> E[Deploy workflow]
    E -->|astro build| F[dist/: HTML, CSS, assets]
    F -->|tests again,<br/>measure| Q[dist/quality/: badges,<br/>progress report]
    Q -->|upload| G[GitHub Pages]
    G --> H[zxxdev.github.io]
```

- **Astro** reads the pages in `src/pages/` and the layouts in `src/layouts/` and writes plain HTML
  files to `dist/`. No JavaScript is sent to the browser unless a component needs it.
- **Tailwind CSS** generates only the CSS classes that the pages actually use.
- **GitHub Actions** runs two workflows: `ci.yml` checks every pull request, and `deploy.yml` builds
  `main`, tests and measures that build, and publishes it to Pages with its badges. A third one,
  `codeql.yml`, scans the code and the workflows.
- **Playwright** opens the built site in Chromium, on a desktop screen and a phone, and clicks
  through it as a visitor would; **axe** checks every page for accessibility problems; **Lighthouse
  CI** scores performance, accessibility, best practices and SEO.
- **GitHub Pages** only serves files. There is no server or database behind the site.

More detail, including how a page is put together: [docs/architecture.md](docs/architecture.md).

## Technical decisions

| Decision                                   | Why                                                                                                          | Record                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| Astro with static output                   | A content site needs HTML, not a running server: faster, cheaper and with less to secure.                    | [ADR 0001](docs/adr/0001-use-astro-for-a-static-site.md)         |
| Design tokens and themes                   | Colours are named and defined once; pages use names, so dark mode needs no extra classes.                    | [ADR 0002](docs/adr/0002-design-tokens-and-theme.md)             |
| Self-hosted fonts                          | No request to a font server: the visitor's IP stays here and nothing else must be online.                    | [ADR 0002](docs/adr/0002-design-tokens-and-theme.md)             |
| Sharp look, one colour per project kind    | Nothing blurred, and colour that means something instead of decoration.                                      | [ADR 0003](docs/adr/0003-sharp-redesign-and-project-tones.md)    |
| GitHub data at build time, with a fallback | No API limit or token in the visitor's browser, and a GitHub outage never stops a deployment.                | [ADR 0005](docs/adr/0005-github-data-at-build-time.md)           |
| Projects as Markdown with a schema         | Adding a project is adding a file, and a broken file stops the build instead of the page.                    | [ADR 0004](docs/adr/0004-projects-as-a-content-collection.md)    |
| English where it was, Spanish under `/es/` | No link already shared breaks, and each language can be linked and indexed on its own.                       | [ADR 0007](docs/adr/0007-spanish-and-english.md)                 |
| Badges measured on the published build     | They describe the site visitors get, daily rebuilds included, and nobody writes a number.                    | [ADR 0008](docs/adr/0008-browser-tests-and-quality-badges.md)    |
| Search and sharing made at build time      | Pagefind's static index, a sitemap endpoint and images drawn after the build: no server, one new dependency. | [ADR 0009](docs/adr/0009-search-and-sharing-without-a-server.md) |
| Strict TypeScript                          | Mistakes such as a possibly missing value are caught when building, not by a visitor.                        | —                                                                |
| Actions pinned by commit SHA               | A tag can be moved to different code; a commit SHA cannot.                                                   | —                                                                |
| 7-day release cooldown for dependencies    | A hijacked version is usually caught and removed before a week has passed.                                   | [Dependency security](#dependency-security)                      |

All records: [docs/adr](docs/adr/README.md).

## Quality

| Check                 | Tool                                                                                                                                                      | When                                     |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Lint                  | ESLint with the strict TypeScript and Astro rules                                                                                                         | Every pull request                       |
| Formatting            | Prettier, with the Astro and Tailwind plugins                                                                                                             | Every pull request                       |
| Types                 | `astro check` (TypeScript in strict mode)                                                                                                                 | Every pull request                       |
| Unit tests            | Vitest: the project schema, the list helpers, the top-level routes, every page and project in both languages, and the GitHub data, with the API simulated | Every pull request                       |
| Project data          | The content schema, while building                                                                                                                        | Every pull request and every deployment  |
| Known vulnerabilities | `pnpm audit`, fails on high or critical                                                                                                                   | Every pull request and weekly            |
| Code scanning         | CodeQL for TypeScript and for the workflows                                                                                                               | Every pull request and weekly            |
| Build                 | `astro build`                                                                                                                                             | Every pull request and every deployment  |
| End-to-end tests      | Playwright, desktop and phone: menu, project cards, skip link, page not found, project filter, theme and language switches, home page redirect            | Every pull request and every deployment  |
| Phone layout          | Playwright: every page at 360 px wide, with no sideways scrolling                                                                                         | Every pull request and every deployment  |
| Accessibility         | axe on every page, in light and dark theme, against WCAG 2.0 to 2.2, levels A and AA                                                                      | Every pull request and every deployment  |
| Lighthouse            | Lighthouse CI on nine pages that cover every template, median of three runs: fails under 95 in any category                                               | Every pull request (measured on deploys) |

**What the badges measure.** Every deployment runs the tests and Lighthouse on the build it is
about to publish and writes the badges into the site, under
[`/quality/`](https://zxxdev.github.io/quality/progress.html)
([ADR 0008](docs/adr/0008-browser-tests-and-quality-badges.md)). Nothing in them is typed by hand.

- **Progress**: the share of the features in [progress.yml](progress.yml) whose tests pass,
  computed by [roadmap-badges](https://github.com/zxxdev/roadmap-badges) from the Vitest and
  Playwright reports. Each test names the feature it proves (`@browser.theme`). Planned features
  are in the list with no tests yet, so they count as not done until they exist. The
  [report](https://zxxdev.github.io/quality/progress.html) lists every feature and its tests.
- **Lighthouse**: the lowest score among the pages measured, rounded down, for each category. A
  pull request cannot lower one under 95; a daily rebuild can, and then the badge shows it.

**What they do not measure.** axe finds only part of the accessibility problems; keyboard use is
covered by the end-to-end tests, but reading order and how clear the text is need a person.
Lighthouse simulates a mid-range phone on a CI machine, so a score of 100 means the pages pass its
audits, not that every visitor gets the same speed. Only Chromium is tested.

## Development

Requirements: Node.js 26 and pnpm 12 (the exact version is pinned in `package.json`).

| Command                             | What it does                                            |
| ----------------------------------- | ------------------------------------------------------- |
| `pnpm install --frozen-lockfile`    | Installs exactly the versions in `pnpm-lock.yaml`.      |
| `pnpm dev`                          | Starts a local server with live reload.                 |
| `pnpm lint`                         | Runs ESLint.                                            |
| `pnpm format` / `pnpm format:check` | Formats the code, or only checks it.                    |
| `pnpm check`                        | Type checks the TypeScript and Astro files.             |
| `pnpm test`                         | Runs the unit tests (Vitest).                           |
| `pnpm build`                        | Builds the site into `dist/`.                           |
| `pnpm preview`                      | Serves the built site locally.                          |
| `pnpm test:e2e`                     | Runs the browser tests on the build (Playwright).       |
| `pnpm lighthouse`                   | Scores nine pages of the build (Lighthouse CI).         |
| `pnpm lighthouse:badges`            | Turns the Lighthouse results into badge files.          |
| `pnpm screenshots`                  | Remakes the screenshots from the running preview.       |
| `pnpm github:snapshot`              | Refreshes the saved copy of GitHub data.                |
| `pnpm social-images`                | Draws each page's social preview image into `dist/og/`. |

The browser tests and Lighthouse need a build first (`pnpm build`) and Chromium
(`pnpm exec playwright install chromium`); both start the preview server themselves.

<details>
<summary>Folder structure</summary>

```text
.
├── .github/
│   ├── workflows/          # ci.yml, deploy.yml, codeql.yml
│   ├── ISSUE_TEMPLATE/     # bug report and suggestion forms
│   └── dependabot.yml      # weekly updates with a 7-day cooldown
├── docs/
│   ├── adr/                # architecture decision records
│   ├── images/             # README screenshots, made by scripts/screenshots.ts
│   └── architecture.md     # how the site is built and published
├── e2e/                    # browser tests (Playwright) and accessibility checks (axe)
├── public/                 # files copied as they are (favicon)
├── scripts/
│   ├── github-snapshot.ts  # refreshes the saved copy of GitHub data
│   ├── lighthouse-*.ts     # turn the Lighthouse results into the four badges
│   └── screenshots.ts      # Playwright: takes the screenshots from the running preview
├── src/
│   ├── assets/projects/    # project cover screenshots, optimised by Astro when building
│   ├── components/         # header, footer, theme and language switches, project card and cover
│   ├── content/projects/   # one Markdown file per project: its data and its page's text
│   │   └── es/             # the Spanish version of each project file: its words and text
│   ├── content.config.ts   # the project collections and their schemas
│   ├── data/               # navigation, technologies, tones, home and about page content
│   ├── i18n/               # languages, every page's path in each, and the interface text
│   ├── layouts/            # the HTML shell shared by every page
│   ├── lib/                # project schema, list helpers and GitHub data, kept apart for unit tests
│   ├── pages/              # one file per address; es/ holds the Spanish ones ([id]: one per project)
│   ├── scripts/            # browser code (theme handling)
│   ├── styles/             # design tokens, fonts and Tailwind
│   └── views/              # each page's markup, written once and used in both languages
├── tests/                  # unit tests (Vitest)
├── astro.config.mjs
├── eslint.config.js
├── lighthouserc.json       # pages Lighthouse scores, runs per page and the 95 budget
├── playwright.config.ts    # browser tests: desktop and phone, against the preview server
├── pnpm-workspace.yaml     # pnpm settings, including the supply-chain protections
└── progress.yml            # the site's features, for the progress badge (roadmap-badges)
```

</details>

How changes are proposed and reviewed: [CONTRIBUTING.md](CONTRIBUTING.md). Rules for issues and
pull requests: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Security and privacy

- **No tracking.** No analytics, no cookies and no requests to third-party servers when a page loads.
- **Nothing to attack on a server.** The site is a set of static files served by GitHub Pages.
- **Least privilege in CI.** Workflows only have read access by default. Only the deployment job can
  write to Pages, and only CodeQL can upload scan results. Checkouts do not keep the token.
- **Private vulnerability reports** through GitHub: see [SECURITY.md](SECURITY.md).

### Dependency security

Attacks on npm packages usually follow the same pattern: an attacker takes over a maintainer's
account and publishes a version with malware that runs on install. It stays available until
someone detects it, usually within hours or days (see pnpm's
[supply-chain security guide](https://pnpm.io/supply-chain-security)). The settings in
[`pnpm-workspace.yaml`](pnpm-workspace.yaml) are aimed at exactly that:

| Setting                                   | Effect                                                                                                         |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `minimumReleaseAge: 10080`                | No version younger than 7 days is installed.                                                                   |
| `trustPolicy: no-downgrade`               | A version published with weaker evidence than the previous ones (for example, without provenance) is rejected. |
| `strictDepBuilds: true` and `allowBuilds` | No dependency may run an install script unless it is approved one by one. Today none is approved.              |
| `blockExoticSubdeps: true`                | Indirect dependencies must come from the registry, not from git repositories or URLs.                          |
| Lockfile and `--frozen-lockfile`          | CI installs exactly what was reviewed.                                                                         |
| Dependabot `cooldown`                     | Update pull requests also wait 7 days.                                                                         |

Dependabot opens security updates without waiting, but pnpm still refuses a version younger than 7
days. When a security fix cannot wait, the exception is added explicitly
(`minimumReleaseAgeExclude`) and explained in the pull request.

## Limitations and roadmap

Done so far: the pipeline (checks and deployment), the visual design, the home and about pages, the
projects with their own pages, GitHub data with a saved fallback, the English and Spanish versions,
browser, accessibility and Lighthouse checks with their badges, and search, the sitemap, structured
data, social preview images and the contact page. Planned next (also in
[progress.yml](progress.yml), as not done):

1. Notes: short articles about the projects' technical decisions, with an RSS feed.

Known limitations today:

- Search needs JavaScript (Pagefind runs in the browser). Without it, the search form and the
  header's search link are hidden and the search page points to the project list.
- The social preview images are drawn by a script after the build, so a plain `pnpm build` gives
  pages whose images are missing until `pnpm social-images` runs (CI and the deployment run both).

- On Spanish pages, what comes from GitHub stays in English: the descriptions of projects without a
  project file (marked as English for screen readers) and the captions on generated covers.
- Screenshots are remade by running the script, not on every build: after a design change, they
  are out of date until someone runs `pnpm screenshots`.
- The saved copy of GitHub data is refreshed by hand (`pnpm github:snapshot`, then a pull request).
  When GitHub fails, the site shows that copy with its date, which can be older than a week.
- The test that keeps top-level routes clear of repository names reads the account's repository
  list from the saved copy, so a repository created after the last refresh is only covered once it
  has a project file or the copy is refreshed.
- The version in the status tag of a project with a project file is copied into that file by hand;
  projects without one read it from their latest GitHub release.
- The project pages have no architecture diagram yet; each one links to its repository's
  documentation instead.
- The browser tests run in Chromium only (desktop and a phone-sized screen), not in Firefox or
  Safari.
- Lighthouse scores nine pages, one or two per template, not every project page; axe does check
  every page.
- The badges show the last deployment. They are drawn by shields.io and cached there for a few
  minutes; if it is down, the README shows broken images, while the site is not affected.
- Open dependency advisories, if any, are tracked as issues with the
  [`chore` label](https://github.com/zxxdev/zxxdev.github.io/issues?q=is%3Aopen+label%3Achore).

## License

[MIT](LICENSE) © 2026 zxxdev
