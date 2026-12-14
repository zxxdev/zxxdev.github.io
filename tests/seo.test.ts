/**
 * Search and sharing, the parts that need no browser: the sitemap, the
 * structured data, where each page's social image goes, and the search page's
 * message and excerpts. The browser tests (e2e/seo.e2e.ts, e2e/search.e2e.ts)
 * check the built site.
 */
import { describe, expect, it } from "vitest";
import { excerptParts, searchMessage } from "../src/scripts/search";
import { sitemapXml } from "../src/lib/sitemap";
import { socialImagePath } from "../src/lib/social-image";
import { homeData, person, projectData, structuredDataScript } from "../src/lib/structured-data";

const site = "https://zxxdev.github.io";

describe("the sitemap @search.sitemap", () => {
  const xml = sitemapXml([{ page: "about" }, { page: "project", id: "trailmate" }], site);

  it("lists every page in each language, with its other versions and English as the default", () => {
    expect(xml.match(/<url>/g)).toHaveLength(4);
    expect(xml).toContain("<loc>https://zxxdev.github.io/about/</loc>");
    expect(xml).toContain("<loc>https://zxxdev.github.io/es/sobre-mi/</loc>");
    expect(xml).toContain("<loc>https://zxxdev.github.io/es/proyectos/trailmate/</loc>");
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="es" href="https://zxxdev.github.io/es/sobre-mi/"/>',
    );
    expect(xml).toContain(
      '<xhtml:link rel="alternate" hreflang="x-default" href="https://zxxdev.github.io/projects/trailmate/"/>',
    );
  });

  it("is XML a parser accepts, with the sitemap and XHTML namespaces", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset ')).toBe(true);
    expect(xml).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(xml.trimEnd().endsWith("</urlset>")).toBe(true);
  });

  it("escapes what XML cannot hold as it is", () => {
    expect(sitemapXml([{ page: "project", id: "a&b" }], site)).toContain(
      "<loc>https://zxxdev.github.io/projects/a&amp;b/</loc>",
    );
  });
});

describe("structured data @search.sitemap", () => {
  it("names the alias and the GitHub profile, and no real name", () => {
    expect(person("en")).toMatchObject({
      "@type": "Person",
      name: "zxxdev",
      sameAs: ["https://github.com/zxxdev"],
    });
    expect(homeData("es")[0]).toMatchObject({ "@type": "WebSite", url: `${site}/es/` });
  });

  it("describes a project as source code, with its languages and where it sits", () => {
    const [code, breadcrumbs] = projectData(
      "es",
      {
        id: "trailmate",
        title: "TrailMate",
        summary: "Addon",
        repo: "zxxdev/trailmate",
        stack: ["Lua", "GitHub Actions"],
        path: "/es/proyectos/trailmate/",
        lang: "es",
      },
      { home: "Inicio", projects: "Proyectos" },
    );
    expect(code).toMatchObject({
      "@type": "SoftwareSourceCode",
      codeRepository: "https://github.com/zxxdev/trailmate",
      programmingLanguage: ["Lua"],
      url: `${site}/es/proyectos/trailmate/`,
    });
    expect(breadcrumbs?.["itemListElement"]).toEqual([
      { "@type": "ListItem", position: 1, name: "Inicio", item: `${site}/es/` },
      { "@type": "ListItem", position: 2, name: "Proyectos", item: `${site}/es/proyectos/` },
      {
        "@type": "ListItem",
        position: 3,
        name: "TrailMate",
        item: `${site}/es/proyectos/trailmate/`,
      },
    ]);
  });

  it("cannot end its script element early, whatever the text holds", () => {
    const script = structuredDataScript([{ "@type": "Thing", name: "</script><b>" }]);
    expect(script).not.toContain("<");
    expect(JSON.parse(script)).toEqual({
      "@context": "https://schema.org",
      "@graph": [{ "@type": "Thing", name: "</script><b>" }],
    });
  });
});

describe("social images @search.social-images", () => {
  it("gives every page its own file under /og/", () => {
    expect(socialImagePath("/")).toBe("/og/index.png");
    expect(socialImagePath("/es/")).toBe("/og/es.png");
    expect(socialImagePath("/projects/trailmate/")).toBe("/og/projects/trailmate.png");
    expect(socialImagePath("/es/sobre-mi")).toBe("/og/es/sobre-mi.png");
  });
});

describe("the search page's script @search.pagefind", () => {
  const texts = {
    one: "1 result for “{query}”.",
    many: "{count} results for “{query}”.",
    some: "Showing {shown} of {count} results for “{query}”.",
    none: "Nothing for “{query}”.",
  };

  it("says how many results there are, in the page's words", () => {
    expect(searchMessage(texts, 0, 0, "go")).toBe("Nothing for “go”.");
    expect(searchMessage(texts, 1, 1, "lua")).toBe("1 result for “lua”.");
    expect(searchMessage(texts, 3, 3, "astro")).toBe("3 results for “astro”.");
  });

  it("says so when it lists fewer results than it found", () => {
    expect(searchMessage(texts, 23, 20, "lua")).toBe("Showing 20 of 23 results for “lua”.");
  });

  it("keeps the words found and turns everything else into plain text", () => {
    expect(excerptParts("an <mark>addon</mark> for &lt;b&gt; &amp; more")).toEqual([
      { text: "an ", marked: false },
      { text: "addon", marked: true },
      { text: " for <b> & more", marked: false },
    ]);
    expect(excerptParts('<img src=x onerror="alert(1)">')).toEqual([
      { text: '<img src=x onerror="alert(1)">', marked: false },
    ]);
  });
});
