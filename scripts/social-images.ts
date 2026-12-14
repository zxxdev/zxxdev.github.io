/**
 * Draws the image each page shows when a link to it is shared (Open Graph),
 * after the build, with a real browser and the site's own fonts:
 *
 *   pnpm build && pnpm social-images
 *
 * BaseLayout names the image of every page in <meta property="og:image">
 * (src/lib/social-image.ts says where). This script reads the built pages in
 * dist/, and for each one that names an image draws it from the page's own
 * og:title, og:description and address, into dist/og/. Nothing is written by
 * hand, and a new page or project gets its image on the next build.
 *
 * The browser never reaches the internet: the card is a page served from
 * memory by page.route(), with the fonts read from node_modules, and every
 * other request is refused.
 *
 * Node runs this TypeScript file directly (type stripping), with no build step.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const siteUrl = "https://zxxdev.github.io";
const width = 1200;
const height = 630;
// A name that can never resolve: page.route() answers every request for it.
const cardOrigin = "https://card.invalid";
const fonts: Readonly<Record<string, URL>> = {
  "/geist.woff2": new URL(
    "../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
    import.meta.url,
  ),
  "/geist-mono.woff2": new URL(
    "../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
    import.meta.url,
  ),
};

interface Card {
  readonly lang: string;
  readonly title: string;
  readonly description: string;
  /** The page's address without https://, as the card prints it. */
  readonly address: string;
  /** Where the image goes, inside dist/. */
  readonly file: string;
}

/** Every built page, as a path inside dist/. */
async function builtPages(dir = dist): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await builtPages(path)));
    else if (entry.name.endsWith(".html")) found.push(path);
  }
  return found.sort();
}

function decodeHtml(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function meta(html: string, property: string): string | undefined {
  const found = new RegExp(`<meta property="${property}" content="([^"]*)"`).exec(html);
  return found?.[1] === undefined ? undefined : decodeHtml(found[1]);
}

/** The card a page asks for, or undefined when it names no image. */
function cardFor(html: string, page: string): Card | undefined {
  const image = meta(html, "og:image");
  if (image === undefined) return undefined;
  const title = meta(html, "og:title");
  const description = meta(html, "og:description");
  const url = meta(html, "og:url");
  if (!image.startsWith(`${siteUrl}/og/`) || !image.endsWith(".png")) {
    throw new Error(`${page}: og:image must be a PNG under ${siteUrl}/og/, not ${image}`);
  }
  if (!title || !description || !url) {
    throw new Error(`${page}: an image needs og:title, og:description and og:url`);
  }
  return {
    lang: /<html lang="([^"]+)"/.exec(html)?.[1] ?? "en",
    title,
    description,
    address: url.replace(/^https:\/\//, ""),
    file: join(dist, new URL(image).pathname),
  };
}

/**
 * The card, 1200 × 630, always dark: the violet line and square of the site's
 * header and avatar, the title, the description and the address. Titles of
 * up to two lines and descriptions of up to three; longer text ends in "…".
 */
function cardHtml(card: Card): string {
  return `<!doctype html>
<html lang="${escapeHtml(card.lang)}">
<head>
<meta charset="utf-8">
<style>
  @font-face { font-family: "Geist"; src: url("/geist.woff2") format("woff2"); font-weight: 100 900; }
  @font-face { font-family: "Geist Mono"; src: url("/geist-mono.woff2") format("woff2"); font-weight: 100 900; }
  * { box-sizing: border-box; }
  html, body { margin: 0; }
  body {
    width: ${String(width)}px; height: ${String(height)}px; overflow: hidden;
    display: flex; flex-direction: column;
    padding: 64px 80px 60px;
    background: #080808; color: #ededed;
    border-top: 12px solid #7c3aed;
    font-family: "Geist", sans-serif;
  }
  .brand { display: flex; align-items: center; gap: 18px; font-family: "Geist Mono", monospace; font-size: 30px; font-weight: 500; }
  .mark {
    display: grid; place-items: center; width: 64px; height: 64px; border-radius: 14px;
    background: #6d28d9; color: #fff; font-size: 23px;
  }
  .clamp { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; }
  h1 {
    margin: auto 0 0; font-size: 72px; line-height: 1.08; font-weight: 500; letter-spacing: -0.03em;
    -webkit-line-clamp: 2; text-wrap: balance;
  }
  p { margin: 24px 0 0; font-size: 30px; line-height: 1.4; color: #a3a3a3; -webkit-line-clamp: 3; }
  /* The dark theme's violet, like the @zxxdev on the home page: apart from the grey description. */
  .address { margin-top: 44px; font-family: "Geist Mono", monospace; font-size: 22px; color: #b9a2ff; }
</style>
</head>
<body>
  <div class="brand"><span class="mark">zx</span>zxxdev</div>
  <h1 class="clamp">${escapeHtml(card.title)}</h1>
  <p class="clamp">${escapeHtml(card.description)}</p>
  <div class="address">${escapeHtml(card.address)}</div>
</body>
</html>`;
}

const cards: Card[] = [];
for (const page of await builtPages()) {
  const card = cardFor(await readFile(page, "utf8"), page);
  if (card) cards.push(card);
}
if (cards.length === 0) {
  throw new Error("No page names a social image: run `pnpm build` first.");
}

const fontBytes = new Map<string, Buffer>();
for (const [path, file] of Object.entries(fonts)) fontBytes.set(path, await readFile(file));

const browser = await chromium.launch({
  // The same flags as the tests (playwright.config.ts), and no host resolves at all.
  args: [
    "--disable-quic",
    "--disable-background-networking",
    "--host-resolver-rules=MAP * ~NOTFOUND",
  ],
});
try {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  let current = "";
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== cardOrigin) return route.abort();
    const font = fontBytes.get(url.pathname);
    if (font) return route.fulfill({ body: font, contentType: "font/woff2" });
    if (url.pathname === "/") return route.fulfill({ body: current, contentType: "text/html" });
    return route.abort();
  });
  for (const card of cards) {
    current = cardHtml(card);
    await page.goto(`${cardOrigin}/`);
    await page.evaluate(() => document.fonts.ready);
    // Both faces drawn, not a fallback font: a missing file would only show as a different look.
    const loaded = await page.evaluate(
      () => [...document.fonts].filter((face) => face.status === "loaded").length,
    );
    if (loaded !== 2)
      throw new Error(`${card.file}: the card's fonts did not load (${String(loaded)} of 2)`);
    await mkdir(dirname(card.file), { recursive: true });
    await writeFile(card.file, await page.screenshot({ type: "png" }));
  }
} finally {
  await browser.close();
}
console.log(`Drew ${String(cards.length)} social images in dist/og/.`);
