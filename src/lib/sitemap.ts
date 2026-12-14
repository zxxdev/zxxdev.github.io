/**
 * The sitemap: every page, with its version in the other language, so search
 * engines find all of them and know which page answers which language. Written
 * by src/pages/sitemap.xml.ts from the same routes the menus use, so a new
 * page or project is listed without touching this file.
 *
 * No <lastmod>: the site is rebuilt every day, and a date that changes every
 * day without the page changing teaches search engines to ignore it.
 */
import { defaultLocale, locales } from "../i18n/locales";
import { alternates, routePath, type Route } from "../i18n/routes";

/** Characters that cannot appear as they are in XML text or attributes. */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** The XML of the sitemap for `routes`, one <url> per page and language. */
export function sitemapXml(routes: readonly Route[], site: string | URL): string {
  const absolute = (path: string): string => escapeXml(new URL(path, site).href);
  const entries = routes.flatMap((route) => {
    const versions = alternates(route);
    return locales.map((locale) => {
      const own = versions.find((version) => version.locale === locale);
      if (!own) throw new Error(`No ${locale} address for ${JSON.stringify(route)}`);
      // The same list as the page's own <link rel="alternate">: each language, and
      // English (the default) for a language the site does not have.
      const links = [
        ...versions.map((version) => ({ hreflang: version.locale, path: version.path })),
        { hreflang: "x-default", path: routePath(defaultLocale, route) },
      ].map(
        (link) =>
          `    <xhtml:link rel="alternate" hreflang="${link.hreflang}" href="${absolute(link.path)}"/>`,
      );
      return ["  <url>", `    <loc>${absolute(own.path)}</loc>`, ...links, "  </url>"].join("\n");
    });
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");
}
