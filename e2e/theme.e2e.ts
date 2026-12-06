import { expect, test } from "@playwright/test";

test.describe("the theme", () => {
  test.describe("with a dark system setting", () => {
    test.use({ colorScheme: "dark" });

    test("follows the system when nothing was chosen @browser.theme", async ({ page }) => {
      await page.goto("/");
      // No saved choice: the page leaves the decision to CSS.
      await expect(page.locator("html")).not.toHaveAttribute("data-theme");
      const toggle = page.locator("[data-theme-toggle]");
      await expect(toggle).toHaveAttribute("data-current", "dark");
      await expect(toggle).toHaveAccessibleName("Switch to light theme");
    });
  });

  test.describe("with a light system setting", () => {
    test.use({ colorScheme: "light" });

    test("the switch changes the theme and keeps it on the next page @browser.theme", async ({
      page,
    }) => {
      await page.goto("/");
      const toggle = page.locator("[data-theme-toggle]");
      await expect(toggle).toHaveAccessibleName("Switch to dark theme");

      await toggle.click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      await expect(toggle).toHaveAccessibleName("Switch to light theme");
      const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);

      await page.goto("/about/");
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
        background,
      );
    });

    test("a saved theme is set before the page is drawn @browser.theme", async ({ page }) => {
      await page.addInitScript(() => {
        localStorage.setItem("theme", "dark");
        // Note the theme at the moment <body> appears: nothing can be drawn before that.
        new MutationObserver((_, observer) => {
          if (document.body) {
            document.documentElement.dataset["themeAtBody"] =
              document.documentElement.dataset["theme"] ?? "none";
            observer.disconnect();
          }
        }).observe(document, { childList: true, subtree: true });
      });
      await page.goto("/projects/");
      await expect(page.locator("html")).toHaveAttribute("data-theme-at-body", "dark");
    });
  });
});
