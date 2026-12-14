/**
 * The image a link to a page shows when it is shared (Open Graph). Every page
 * with an address of its own gets one, made after the build by
 * scripts/social-images.ts from the page's own title and description: the
 * page names the file, the script draws it.
 */
import { normalisePath } from "../i18n/routes";

/** The size the big preview cards of the social networks expect (1.91 : 1). */
export const socialImageSize = { width: 1200, height: 630 } as const;

/**
 * Where a page's image is: "/" is /og/index.png, "/projects/trailmate/" is
 * /og/projects/trailmate.png and "/es/" is /og/es.png. One file per page, and
 * none of them is a page, so the images never clash with an address.
 */
export function socialImagePath(pagePath: string): string {
  const inside = normalisePath(pagePath).slice(1, -1);
  return `/og/${inside === "" ? "index" : inside}.png`;
}

/** The Open Graph name of a language: en_GB, es_ES. */
export function openGraphLocale(locale: "en" | "es"): string {
  return locale === "en" ? "en_GB" : "es_ES";
}
