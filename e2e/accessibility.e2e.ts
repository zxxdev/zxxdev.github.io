/**
 * axe on every page of the built site, in both themes. axe finds only the
 * problems a machine can find (contrast, names, labels, structure); keyboard
 * use and reading order are covered by the other tests and checked by hand.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { sitePages } from "./site";

/** WCAG 2.0, 2.1 and 2.2, levels A and AA. */
const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`accessibility, ${colorScheme} theme`, () => {
    test.use({ colorScheme });

    for (const path of sitePages()) {
      test(`${path} has no WCAG A or AA violations @browser.a11y`, async ({ page }) => {
        await page.goto(path);
        // Wait for the fonts: contrast is measured on the text as it is drawn.
        await page.evaluate(() => document.fonts.ready);
        const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
        // The rule, the element and the reason, so a failure says what to fix.
        const found = results.violations.flatMap((violation) =>
          violation.nodes.map(
            (node) => `${violation.id}: ${node.target.join(" ")} — ${node.failureSummary ?? ""}`,
          ),
        );
        expect(found).toEqual([]);
      });
    }
  });
}
