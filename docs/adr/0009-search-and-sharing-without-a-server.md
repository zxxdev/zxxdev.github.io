# 0009. Search, sitemap and social images, all made at build time

- **Status:** accepted
- **Date:** 2026-12-14

## Context

The site is static pages on GitHub Pages ([ADR 0001](0001-use-astro-for-a-static-site.md)): there
is no server to answer a search, and nothing runs when a page is requested. Four things were
missing:

- a way to search the projects and pages, in the visitor's language;
- a sitemap, so search engines find every page and know which page answers which language;
- a preview image for each page when its link is shared (Open Graph), which social networks only
  accept as PNG or JPEG, not SVG;
- structured data (schema.org), so search engines know a project page is about source code.

Every new dependency waits seven days and is checked before it is installed, so each one has to earn
its place.

## Options

**Search.** (1) A hosted search service: an account, a key and an outside request on every search.
(2) A client-side library with a JSON index built by hand (Fuse.js, Lunr): the whole index loads on
the first search and grows with every page. (3) **Pagefind**: reads the built pages after the build
and writes a static index split into small chunks, so a search downloads only the chunks it needs;
one index per language, from each page's `<html lang>`.

**Sitemap.** (1) The `@astrojs/sitemap` integration: one more dependency to configure for the two
languages. (2) **An Astro endpoint** (`src/pages/sitemap.xml.ts`) that writes the XML from
`src/i18n/routes.ts`, the same list the menus and `hreflang` links use.

**Social images.** (1) Satori and resvg: JSX to SVG to PNG at build time; two more dependencies,
one with native binaries, and fonts in another format than the site's. (2) Images made once and
committed: they go stale with every new project. (3) **A script after the build that draws each card
with Playwright**, already installed for the browser tests, with the site's own fonts.

## Decision

- **Pagefind** (one new development dependency, version fixed). `pnpm build` runs
  `astro build && pagefind --site dist`. Only the `<main>` of a page is indexed
  (`data-pagefind-body`), so the menu and footer do not match every search; the search page and the
  "page not found" page are left out. The search page loads Pagefind's script from `/pagefind/` on
  the first search and shows at most twenty results; excerpts are rebuilt as text and `<mark>` only, so
  no indexed text can become markup.
- **The sitemap is an endpoint**, with each page's versions in both languages and English as
  `x-default`, like the pages' own links. No `<lastmod>`: the site is rebuilt every day, and a date
  that changes without the page changing teaches search engines to ignore it. `robots.txt` points to
  it.
- **The social images are drawn by `scripts/social-images.ts`.** Each page names its image in
  `og:image` (`/og/<path>.png`); the script reads the built pages, takes each one's `og:title`,
  `og:description` and address, and draws a 1200 × 630 card in a browser that cannot reach the
  internet (the card and fonts are served from memory). CI runs it after installing the browser and
  before the browser tests, which check that every page has its image and that it is 1200 × 630.
- **Structured data is written from typed functions** (`src/lib/structured-data.ts`): the site and
  the person on the home page, a profile page on About, a contact page, and source code with
  breadcrumbs on each project page. The person is the alias and the GitHub profile, nothing more.
  Every `<` in the JSON is written as its Unicode escape (U+003C), so no text can close the `<script>` element.

## Consequences

- Search works on GitHub Pages with no service, no key and no request outside the site. It needs
  JavaScript: without it, the search form and the header's search link are hidden, and the search
  page points to the project list.
- The build needs Pagefind's binary for the build machine's platform (it ships one per platform,
  with no install script). `pnpm dev` has no index, so search there says it is not available.
- A page added later gets its sitemap entry, its structured data and its social image on the next
  build, with no file to write.
- The social images exist only after the script runs, so `pnpm build` alone gives pages whose
  `og:image` points to a missing file; the deployment and CI always run both.
- `/pagefind/` and `/og/` are top-level folders of the site, so the route test also checks that no
  repository takes those names.
