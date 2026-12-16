/**
 * What search engines and social networks read from the built site: the
 * sitemap, robots.txt, the structured data and each page's preview image.
 * Pages come from dist/ (sitePages), so a new page is checked without
 * touching this file.
 */
import { expect, test } from "@playwright/test";
import { sitePages } from "./site";

const site = "https://zxxdev.github.io";
// The page-not-found page answers every missing address, so it has no address, image or entry of its own.
const pages = sitePages().filter((path) => path !== "/404.html");

test.describe("search engines", () => {
  test("the sitemap lists every page, and only pages that exist @search.sitemap", async ({
    request,
  }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.ok()).toBe(true);
    const xml = await response.text();
    const listed = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) =>
      (match[1] ?? "").replace(site, ""),
    );
    expect(listed.toSorted()).toEqual(pages);
  });

  test("robots.txt lets every page be indexed and points to the sitemap @search.sitemap", async ({
    request,
  }) => {
    const text = await (await request.get("/robots.txt")).text();
    expect(text).toContain("Allow: /");
    expect(text).toContain(`Sitemap: ${site}/sitemap.xml`);
  });

  for (const path of ["/", "/es/", "/about/", "/contact/", "/projects/trailmate/"]) {
    test(`${path} describes itself in structured data that parses @search.sitemap`, async ({
      page,
    }) => {
      await page.goto(path);
      const scripts = await page
        .locator('script[type="application/ld+json"]')
        .evaluateAll((all) => all.map((script) => script.textContent ?? ""));
      expect(scripts).toHaveLength(1);
      const data = JSON.parse(scripts[0] ?? "") as { "@context": string; "@graph": unknown[] };
      expect(data["@context"]).toBe("https://schema.org");
      expect(data["@graph"].length).toBeGreaterThan(0);
    });
  }
});

test.describe("sharing a link", () => {
  for (const path of pages) {
    test(`${path} has a 1200 × 630 preview image of its own @search.social-images`, async ({
      page,
      request,
    }) => {
      await page.goto(path);
      const image = await page.locator('meta[property="og:image"]').getAttribute("content");
      // Compared as text: built into a RegExp, the dots of the address would match anything.
      expect(image?.startsWith(`${site}/og/`)).toBe(true);
      expect(image).toMatch(/\.png$/);
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /.+/);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
        "content",
        `${site}${path}`,
      );

      const response = await request.get((image ?? "").replace(site, ""));
      expect(response.ok()).toBe(true);
      const png = await response.body();
      // A PNG starts with an 8-byte signature; its width and height follow in the IHDR chunk.
      expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    });
  }
});
