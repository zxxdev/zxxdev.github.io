import { expect, test } from "@playwright/test";

test.describe("the language", () => {
  test("the switch opens the same page in the other language and back @browser.language", async ({
    page,
  }) => {
    await page.goto("/about/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await page.getByRole("link", { name: "Español" }).click();
    await expect(page).toHaveURL("/es/sobre-mi/");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(
      page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Sobre mí" }),
    ).toHaveAttribute("aria-current", "page");

    await page.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL("/about/");
  });

  test("each page names its version in every language @browser.language", async ({ page }) => {
    await page.goto("/es/proyectos/");
    const alternates = page.locator('link[rel="alternate"][hreflang]');
    await expect(alternates).toHaveCount(3);
    await expect(page.locator('link[hreflang="en"]')).toHaveAttribute(
      "href",
      "https://zxxdev.github.io/projects/",
    );
    await expect(page.locator('link[hreflang="es"]')).toHaveAttribute(
      "href",
      "https://zxxdev.github.io/es/proyectos/",
    );
    await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute(
      "href",
      "https://zxxdev.github.io/projects/",
    );
  });

  test.describe("with a browser that prefers Spanish", () => {
    test.use({ locale: "es-ES" });

    test("the English home page opens the Spanish one @browser.language @languages.redirect", async ({
      page,
    }) => {
      await page.goto("/");
      await expect(page).toHaveURL("/es/");
      await expect(page.locator("html")).toHaveAttribute("lang", "es");
    });

    test("once English is chosen, the English home page stays English @browser.language @languages.redirect", async ({
      page,
    }) => {
      await page.goto("/es/");
      await page.getByRole("link", { name: "English" }).click();
      await expect(page).toHaveURL("/");

      // A fresh visit, with no page of the site before it.
      await page.goto("about:blank");
      await page.goto("/");
      await expect(page).toHaveURL("/");
    });

    test("moving around the site never changes the language on its own @browser.language @languages.redirect", async ({
      page,
    }) => {
      await page.goto("/about/");
      await page.getByRole("banner").getByRole("link", { name: "zxxdev" }).click();
      await expect(page).toHaveURL("/");
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
    });
  });
});
