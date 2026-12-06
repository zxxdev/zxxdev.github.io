/**
 * What the end-to-end tests need to know about the built site.
 */
import { existsSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const distDir = new URL("../dist/", import.meta.url);

/**
 * Every page of the built site, as the address a visitor opens ("/",
 * "/projects/trailmate/", "/404.html"). Read from dist/, so a new project or
 * page is tested without touching the tests.
 */
export function sitePages(): string[] {
  if (!existsSync(distDir)) {
    throw new Error("dist/ is missing: run `pnpm build` before the end-to-end tests.");
  }
  const root = fileURLToPath(distDir);
  const pages: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".html")) {
        const file = relative(root, path).split(sep).join("/");
        pages.push(file === "index.html" ? "/" : `/${file.replace(/(^|\/)index\.html$/, "$1")}`);
      }
    }
  };
  walk(root);
  return pages.sort();
}
