import { expect, test } from "@playwright/test";

test.describe("moving around the site", () => {
  test("the main menu opens each page and marks the one shown @browser.navigation", async ({
    page,
  }) => {
    await page.goto("/");
    const menu = page.getByRole("navigation", { name: "Main" });

    await menu.getByRole("link", { name: "Projects" }).click();
    await expect(page).toHaveURL("/projects/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await menu.getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL("/about/");
    await expect(menu.getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");

    await page.getByRole("banner").getByRole("link", { name: "zxxdev" }).click();
    await expect(page).toHaveURL("/");
  });

  test("a project card opens the project's page, inside Projects @browser.navigation", async ({
    page,
  }) => {
    await page.goto("/projects/");
    const card = page.locator("[data-project-list] h3 a").first();
    const title = (await card.textContent())?.trim() ?? "";
    await card.click();

    await expect(page).toHaveURL(/\/projects\/[a-z0-9-]+\/$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    // Inside its section: marked, but not as the page itself.
    await expect(
      page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Projects" }),
    ).toHaveAttribute("aria-current", "true");
  });

  test("the skip link moves the keyboard straight to the content @browser.navigation", async ({
    page,
  }) => {
    await page.goto("/about/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();

    await page.keyboard.press("Enter");
    await expect(page.locator("main#content")).toBeFocused();
  });

  test("an address that does not exist shows the page-not-found page @browser.navigation", async ({
    page,
  }) => {
    const response = await page.goto("/no-such-page/");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page doesn't exist.");
  });
});

test.describe("the project filter", () => {
  test("shows only the projects that use a technology, and can be linked @browser.filter", async ({
    page,
  }) => {
    await page.goto("/projects/");
    const filter = page.getByRole("group", { name: "Filter by technology" });
    const cards = page.locator("[data-project-list] > [data-technologies]");
    const total = await cards.count();

    const choice = filter.locator("button[data-technology]:not([data-technology=''])").first();
    const technology = (await choice.getAttribute("data-technology")) ?? "";
    await choice.click();

    await expect(choice).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(`/projects/?tech=${technology}`);
    const visible = cards.locator("visible=true");
    const shown = await visible.count();
    expect(shown).toBeGreaterThan(0);
    for (const card of await visible.all()) {
      expect((await card.getAttribute("data-technologies"))?.split(" ")).toContain(technology);
    }
    await expect(page.locator("[data-filter-status]")).toHaveText(
      `Showing ${String(shown)} of ${String(total)} projects.`,
    );

    // The same address opens the same list.
    await page.reload();
    await expect(choice).toHaveAttribute("aria-pressed", "true");
    await expect(visible).toHaveCount(shown);

    await filter.getByRole("button", { name: "All" }).click();
    await expect(cards.locator("visible=true")).toHaveCount(total);
    await expect(page).toHaveURL("/projects/");
  });

  test("an unknown technology in the address shows every project @browser.filter", async ({
    page,
  }) => {
    await page.goto("/projects/?tech=no-such-technology");
    const cards = page.locator("[data-project-list] > [data-technologies]");
    await expect(cards.locator("visible=true")).toHaveCount(await cards.count());
    await expect(
      page
        .getByRole("group", { name: "Filter by technology" })
        .getByRole("button", { name: "All" }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});
