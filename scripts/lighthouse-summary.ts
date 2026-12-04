/**
 * Turns the Lighthouse CI results into the four score badges. Kept apart from
 * the script that reads and writes files, so the unit tests can check it.
 *
 * Input: the manifest.json that `lhci upload --target=filesystem` writes, with
 * one entry per run. Lighthouse CI marks one run per page as representative:
 * the median of the runs. Each badge shows the lowest representative score
 * among the pages measured, so it never looks better than the worst page.
 */

export const categories = ["performance", "accessibility", "best-practices", "seo"] as const;
export type Category = (typeof categories)[number];

const names: Record<Category, string> = {
  performance: "performance",
  accessibility: "accessibility",
  "best-practices": "best practices",
  seo: "SEO",
};

/** One run of Lighthouse on one page, as the manifest lists it. */
export interface Run {
  readonly url: string;
  readonly isRepresentativeRun: boolean;
  /** Scores from 0 to 1. */
  readonly summary: Readonly<Record<Category, number>>;
}

/** A category's lowest score, from 0 to 100, and the page it comes from. */
export interface Lowest {
  readonly category: Category;
  readonly score: number;
  readonly url: string;
}

/** Badge data for shields.io's endpoint badge: https://shields.io/badges/endpoint-badge */
export interface EndpointBadge {
  readonly schemaVersion: 1;
  readonly label: string;
  readonly message: string;
  readonly color: string;
}

/**
 * A 0–1 score as a whole percentage, rounded down, so a badge never shows 95
 * for a page that the 0.95 budget would fail. The tiny addition absorbs
 * floating point: 0.29 * 100 is 28.999…, which must still show 29.
 */
export function toPercent(score: number): number {
  return Math.floor(score * 100 + 1e-9);
}

function isScore(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

/** Reads the manifest, refusing anything that is not a list of runs with every score. */
export function parseManifest(data: unknown): Run[] {
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error("the Lighthouse manifest has no runs");
  }
  return data.map((entry: unknown, index) => {
    if (typeof entry !== "object" || entry === null) {
      throw new Error(`run ${String(index)}: not an object`);
    }
    const { url, isRepresentativeRun, summary } = entry as Record<string, unknown>;
    if (typeof url !== "string" || typeof isRepresentativeRun !== "boolean") {
      throw new Error(`run ${String(index)}: missing url or isRepresentativeRun`);
    }
    if (typeof summary !== "object" || summary === null) {
      throw new Error(`run ${String(index)} (${url}): missing summary`);
    }
    const scores = summary as Record<string, unknown>;
    for (const category of categories) {
      // A category Lighthouse could not score (null) would otherwise pass unnoticed.
      if (!isScore(scores[category])) {
        throw new Error(`run ${String(index)} (${url}): no ${category} score`);
      }
    }
    return { url, isRepresentativeRun, summary: scores as Record<Category, number> };
  });
}

/**
 * The lowest representative score of each category. Scores are rounded down,
 * so a badge never shows 95 for a page that the 0.95 budget would fail.
 */
export function lowestScores(runs: readonly Run[]): Lowest[] {
  const representative = runs.filter((run) => run.isRepresentativeRun);
  const pages = new Set(runs.map((run) => run.url));
  for (const url of pages) {
    if (!representative.some((run) => run.url === url)) {
      throw new Error(`${url} has no representative run`);
    }
  }
  return categories.map((category) => {
    let lowest = representative[0];
    for (const run of representative) {
      if (lowest === undefined || run.summary[category] < lowest.summary[category]) lowest = run;
    }
    if (lowest === undefined) throw new Error("no representative runs");
    return {
      category,
      score: toPercent(lowest.summary[category]),
      url: lowest.url,
    };
  });
}

/** Lighthouse's own colours: 90 to 100 good, 50 to 89 needs work, below 50 poor. */
export function badgeFor({ category, score }: Lowest): EndpointBadge {
  const color = score >= 90 ? "brightgreen" : score >= 50 ? "orange" : "red";
  return {
    schemaVersion: 1,
    label: `Lighthouse ${names[category]}`,
    message: String(score),
    color,
  };
}

/** A Markdown table of every page's representative scores, for the job summary. */
export function summaryTable(runs: readonly Run[], origin: string): string {
  const rows = runs
    .filter((run) => run.isRepresentativeRun)
    .map((run) => {
      const path = run.url.startsWith(origin) ? run.url.slice(origin.length) || "/" : run.url;
      const cells = categories.map((category) =>
        String(toPercent(run.summary[category])),
      );
      return `| \`${path}\` | ${cells.join(" | ")} |`;
    });
  return [
    `| Page | ${categories.map((category) => names[category]).join(" | ")} |`,
    `| --- | ${categories.map(() => "---:").join(" | ")} |`,
    ...rows,
  ].join("\n");
}
