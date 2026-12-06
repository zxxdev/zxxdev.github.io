# 0008. Test the built site in a browser, and publish the quality badges with it

- **Status:** accepted
- **Date:** 2026-12-04

## Context

Unit tests check the site's logic, but not the site a visitor gets: the theme and language switches,
the phone menu and the redirect of the English home page only exist in a browser. Accessibility
and performance were measured once, when the design was made, and nothing stopped a change from
making them worse.

The README should show how the site scores, with badges that CI writes, never numbers typed by hand.
Two kinds of result are needed: the share of planned features that work (from the test reports,
with [roadmap-badges](https://github.com/zxxdev/roadmap-badges)) and the four Lighthouse scores.

Lighthouse scores move a little between runs, and the site is rebuilt every day with data from
GitHub, so a new repository can change a page that no pull request tested.

## Options

1. **Browser tests and Lighthouse only on pull requests; badges kept in the repository.** Simple,
   but a badge committed by CI needs write access in the checks, adds a commit to every change, and
   says nothing about the daily rebuilds.
2. **Badges from an outside service** (Lighthouse's own server, a hosted dashboard). Nothing to
   publish, but it needs an account and a token, and the scores would come from a run that is not
   part of this repository's CI.
3. **Enforce on pull requests, measure again on every deployment and publish the badges with the
   site.** The deployment runs the same tests on the build it is about to publish, writes the badges
   into `dist/quality/` and deploys them with the pages. The README reads them from there.

## Decision

Option 3.

- **Playwright** runs the end-to-end tests against `astro preview`, on a desktop browser and on a
  phone (Pixel 7). The accessibility test runs **axe** on every page found in `dist/`, in both
  themes, against WCAG 2.0 to 2.2, levels A and AA, so a new project page is covered with no change
  to the tests. Retries are off: a test that only passes the second time is a fault to fix.
- **Lighthouse CI** measures seven pages that cover every template, three runs each. Lighthouse CI
  picks the median run of each page. On a pull request, any category under 95 on any page fails the
  check. The deployment measures without enforcing: a score that drops there shows on the badge
  instead of stopping the daily rebuild.
- Each Lighthouse badge shows the **lowest** median score across the pages, rounded down, so it is
  never better than the worst page, and never shows 95 for a score the budget would fail. The scores
  are written as JSON for shields.io's endpoint badge, which draws them; shields.io sees only the
  public JSON file.
- **roadmap-badges** reads `progress.yml` and the JUnit reports of Vitest and Playwright. Test names
  carry the item they prove (`@browser.theme`). It runs in strict mode, so a misspelt tag fails the
  check. Planned features (search, notes) are in the catalog with no tests yet, so they count as not
  done until they exist.
- In the deployment, a failing unit or browser test stops the deployment, and the published site
  stays as it was. Until someone fixes it, the daily rebuilds stop too, so the GitHub data on the
  site gets older. GitHub's default notifications report the failed run by email (a scheduled run
  to whoever last changed its schedule), so a stopped deployment does not go unnoticed.
- The seven Lighthouse addresses are listed in `lighthouserc.json`. A browser test checks that each
  one is a page of the build, so a renamed or removed project fails with a clear message instead of
  a Lighthouse error on a missing page.

## Consequences

- A pull request that breaks a page in the browser, adds an accessibility problem axe can find, or
  pushes a Lighthouse score under 95 cannot be merged once the check is required.
- The badges always describe the published site, including the daily rebuilds.
- Deployments take a few minutes longer: they run the tests and Lighthouse before publishing.
- The badges are drawn by shields.io, which caches them for a few minutes; if it is down, the README
  shows broken images while the site itself is unaffected.
- `/quality/` is a top-level folder of the site, so the route test now also checks that no
  repository takes that name.
- axe finds only part of the accessibility problems. Keyboard use is covered by the browser tests
  (skip link, menu); reading order and the quality of the text still need a person.
- Lighthouse runs on a CI machine with simulated throttling, not on a real phone; a perfect score
  means the page passes its audits, not that every visitor gets the same speed.
