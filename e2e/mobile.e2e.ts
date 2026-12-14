/**
 * Runs on the "phone" project only (playwright.config.ts): a narrow touch screen.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { sitePages } from "./site";

test.describe("on a phone", () => {
  test("the menu folds behind a button that opens and closes it @browser.mobile-menu", async ({
    page,
  }) => {
    await page.goto("/");
    const button = page.getByRole("button", { name: "Menu" });
    const links = page.locator("#site-nav-list");
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(links).toBeHidden();

    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(links.getByRole("link", { name: "Projects" })).toBeVisible();

    // Escape closes it and gives the focus back to the button.
    await page.keyboard.press("Escape");
    await expect(links).toBeHidden();
    await expect(button).toBeFocused();

    // A tap outside closes it too.
    await button.click();
    await expect(links).toBeVisible();
    // The headline's left end: the open panel hangs on the right and covers the rest of it.
    await page.locator("main h1").click({ position: { x: 4, y: 4 } });
    await expect(links).toBeHidden();
    await expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("a link in the open menu opens its page @browser.mobile-menu", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    await page.locator("#site-nav-list").getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL("/about/");
  });

  test("search is the last item of the open menu, not an icon in the row @browser.mobile-menu", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("[data-search-link]")).toBeHidden();
    await page.getByRole("button", { name: "Menu" }).click();
    const items = page.locator("#site-nav-list a:visible");
    await expect(items.last()).toHaveText("Search");
    // The open panel keeps the page's 16 px margin on the right, like the buttons above it.
    const panel = await page.locator("#site-nav-list").boundingBox();
    const viewport = page.viewportSize();
    expect(Math.round((viewport?.width ?? 0) - ((panel?.x ?? 0) + (panel?.width ?? 0)))).toBe(16);
    await items.last().click();
    await expect(page).toHaveURL("/search/");
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test.describe(`${colorScheme} theme`, () => {
      test.use({ colorScheme });

      test("the open menu passes the accessibility checks @browser.mobile-menu @browser.a11y", async ({
        page,
      }) => {
        await page.goto("/");
        await page.getByRole("button", { name: "Menu" }).click();
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        expect(results.violations).toEqual([]);
      });
    });
  }

  test.describe("at 360 px wide", () => {
    test.use({ viewport: { width: 360, height: 780 } });

    for (const path of sitePages()) {
      test(`${path} fits the screen, with no sideways scrolling @browser.mobile-layout`, async ({
        page,
      }) => {
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBe(0);
      });
    }
  });
});
