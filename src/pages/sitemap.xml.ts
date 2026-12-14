/**
 * /sitemap.xml: every fixed page and every project, in both languages. Built
 * with the site (a static file on GitHub Pages); robots.txt points to it.
 */
import type { APIRoute } from "astro";
import type { PageKey, Route } from "../i18n/routes";
import { pagePaths } from "../i18n/routes";
import { sitemapXml } from "../lib/sitemap";
import { getProjects } from "../lib/site-projects";

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error("astro.config.mjs must set `site` for the sitemap's addresses.");
  const pages = (Object.keys(pagePaths.en) as PageKey[]).map((page): Route => ({ page }));
  const projects = (await getProjects("en")).map((project): Route => ({
    page: "project",
    id: project.id,
  }));
  return new Response(sitemapXml([...pages, ...projects], site), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
