/**
 * The parts of the search page's script that do not need a browser, so the
 * unit tests can check them: the message over the results and how an excerpt
 * becomes text.
 */

/** What the search page uses of Pagefind's own script (dist/pagefind/pagefind.js). */
export interface PagefindApi {
  search(query: string): Promise<{
    results: { data(): Promise<PagefindResult> }[];
  }>;
}

export interface PagefindResult {
  readonly url: string;
  readonly meta: { readonly title?: string };
  /** The text around the words found, HTML-escaped, with each word found in <mark>. */
  readonly excerpt: string;
}

/**
 * The sentence over the results, from the page's own texts ({count}, {shown}
 * and {query}). `count` is every page found, `shown` the ones listed: when
 * fewer are listed, the sentence says so instead of a number nobody can see.
 */
export function searchMessage(
  texts: {
    readonly one: string;
    readonly many: string;
    readonly some: string;
    readonly none: string;
  },
  count: number,
  shown: number,
  query: string,
): string {
  const template =
    count === 0 ? texts.none : count === 1 ? texts.one : shown < count ? texts.some : texts.many;
  return template
    .replace("{count}", String(count))
    .replace("{shown}", String(shown))
    .replace("{query}", () => query); // "$&" typed by a visitor stays as typed
}

const entities: Readonly<Record<string, string>> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#x27;": "'",
};

/**
 * An excerpt split into plain text and the words found. Only <mark> is kept:
 * any other tag stays as text, so nothing in an excerpt can become markup on
 * the page, whatever the indexed pages contain.
 */
export function excerptParts(excerpt: string): { text: string; marked: boolean }[] {
  const parts: { text: string; marked: boolean }[] = [];
  let marked = false;
  for (const piece of excerpt.split(/(<mark>|<\/mark>)/)) {
    if (piece === "<mark>") marked = true;
    else if (piece === "</mark>") marked = false;
    else if (piece !== "") {
      parts.push({
        text: piece.replace(/&(?:amp|lt|gt|quot|#39|#x27);/g, (e) => entities[e] ?? e),
        marked,
      });
    }
  }
  return parts;
}

/** The excerpt as DOM nodes: text, and <mark> around the words found. */
export function safeExcerpt(excerpt: string): Node[] {
  return excerptParts(excerpt).map((part) => {
    if (!part.marked) return document.createTextNode(part.text);
    const mark = document.createElement("mark");
    mark.textContent = part.text;
    return mark;
  });
}
