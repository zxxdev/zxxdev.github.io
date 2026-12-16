/**
 * The site's search: Pagefind's index, made by `pnpm build`, asked from the
 * search page in a real browser. And the Contact page, which sits next to it
 * in the menu.
 */
import { expect, test } from "@playwright/test";

test.describe("search", () => {
  test("finds a project by its name and opens it @search.pagefind", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("banner").getByRole("link", { name: "Search" }).click();
    await expect(page).toHaveURL("/search/");

    await page.getByRole("searchbox", { name: "Search the site" }).fill("TrailMate");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL("/search/?q=TrailMate");
    await expect(page.getByRole("status")).toContainText("for “TrailMate”");

    const results = page.locator("[data-search-results] li");
    await expect(results.first()).toBeVisible();
    await results.getByRole("link", { name: "TrailMate" }).first().click();
    await expect(page).toHaveURL("/projects/trailmate/");
  });

  test("searches as you type, and a link with ?q= searches on arrival @search.pagefind", async ({
    page,
  }) => {
    await page.goto("/search/?q=Astro");
    await expect(page.getByRole("searchbox")).toHaveValue("Astro");
    await expect(page.locator("[data-search-results] li").first()).toBeVisible();

    await page.getByRole("searchbox").fill("zqxjv");
    await expect(page.getByRole("status")).toHaveText(
      "Nothing found for “zqxjv”. Try another word, or browse the projects.",
    );
    await expect(page.locator("[data-search-results] li")).toHaveCount(0);
  });

  test("finds only pages in the language of the search page @search.pagefind", async ({ page }) => {
    await page.goto("/es/buscar/?q=TrailMate");
    const links = page.locator("[data-search-results] a");
    await expect(links.first()).toBeVisible();
    for (const href of await links.evaluateAll((all) => all.map((a) => a.getAttribute("href"))))
      expect(href).toMatch(/^\/es\//);
  });

  test("leaves out the search page itself and the page-not-found page @search.pagefind", async ({
    page,
  }) => {
    await page.goto("/search/?q=search");
    // Wait for the answer itself: the status starts empty, before the script has run.
    await expect(page.getByRole("status")).toContainText("for “search”");
    const hrefs = await page
      .locator("[data-search-results] a")
      .evaluateAll((all) => all.map((a) => a.getAttribute("href")));
    expect(hrefs).not.toContain("/search/");
    expect(hrefs).not.toContain("/404.html");
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("search hides its form and points to the projects, and the header has no search link @search.pagefind", async ({
    page,
  }) => {
    await page.goto("/search/");
    await expect(page.getByRole("searchbox")).toBeHidden();
    await expect(page.getByRole("main").getByRole("link", { name: "All projects" })).toBeVisible();
    await expect(page.getByRole("banner").getByRole("link", { name: "Search" })).toBeHidden();
  });
});

test.describe("contact", () => {
  test("is in the menu and gives each way to reach me its link @search.contact", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Contact" })
      .click();
    await expect(page).toHaveURL("/contact/");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText("Contact");
    await expect(main.getByRole("link", { name: "See the projects" })).toHaveAttribute(
      "href",
      "/projects/",
    );
    await expect(main.getByRole("link", { name: "Report one for this site" })).toHaveAttribute(
      "href",
      "https://github.com/zxxdev/zxxdev.github.io/security/advisories/new",
    );
    await expect(main.getByRole("link", { name: "Profile on GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/zxxdev",
    );
  });

  test("has a Spanish version, reached from the language switch @search.contact", async ({
    page,
  }) => {
    await page.goto("/contact/");
    await page.getByRole("link", { name: "Español" }).click();
    await expect(page).toHaveURL("/es/contacto/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contacto");
  });
});
