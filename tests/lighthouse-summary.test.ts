import { describe, expect, it } from "vitest";
import {
  badgeFor,
  lowestScores,
  parseManifest,
  summaryTable,
  type Run,
} from "../scripts/lighthouse-summary";

const scores = (performance: number, accessibility = 1, bestPractices = 1, seo = 1) => ({
  performance,
  accessibility,
  "best-practices": bestPractices,
  seo,
});

const run = (url: string, representative: boolean, summary: Run["summary"]): Run => ({
  url,
  isRepresentativeRun: representative,
  summary,
});

describe("Lighthouse badges @quality.lighthouse-badges", () => {
  it("takes the representative run of each page, not the best or the worst", () => {
    const runs = [
      run("http://h/", false, scores(1)),
      run("http://h/", true, scores(0.97)),
      run("http://h/", false, scores(0.8)),
    ];
    expect(lowestScores(runs)[0]).toEqual({ category: "performance", score: 97, url: "http://h/" });
  });

  it("shows the lowest page for each category", () => {
    const runs = [
      run("http://h/", true, scores(0.99, 0.96)),
      run("http://h/about/", true, scores(0.95, 1)),
    ];
    const lowest = lowestScores(runs);
    expect(lowest.map((each) => [each.category, each.score, each.url])).toEqual([
      ["performance", 95, "http://h/about/"],
      ["accessibility", 96, "http://h/"],
      ["best-practices", 100, "http://h/"],
      ["seo", 100, "http://h/"],
    ]);
  });

  it("rounds down, so a score under the 0.95 budget never shows as 95", () => {
    expect(lowestScores([run("http://h/", true, scores(0.949))])[0]?.score).toBe(94);
    // 0.29 * 100 is 28.999… in floating point: still 29.
    expect(lowestScores([run("http://h/", true, scores(0.29))])[0]?.score).toBe(29);
  });

  it("fails when a page has no representative run", () => {
    expect(() =>
      lowestScores([run("http://h/", true, scores(1)), run("http://h/x/", false, scores(1))]),
    ).toThrow("http://h/x/ has no representative run");
  });

  it("uses Lighthouse's colours", () => {
    const badge = (score: number) =>
      badgeFor({ category: "best-practices", score, url: "" }).color;
    expect([badge(100), badge(90), badge(89), badge(50), badge(49)]).toEqual([
      "brightgreen",
      "brightgreen",
      "orange",
      "orange",
      "red",
    ]);
    expect(badgeFor({ category: "seo", score: 98, url: "" })).toEqual({
      schemaVersion: 1,
      label: "Lighthouse SEO",
      message: "98",
      color: "brightgreen",
    });
  });

  it("refuses a manifest with no runs or with a missing score", () => {
    expect(() => parseManifest([])).toThrow("no runs");
    expect(() => parseManifest({})).toThrow("no runs");
    const missing = { url: "http://h/", isRepresentativeRun: true, summary: { performance: 1 } };
    expect(() => parseManifest([missing])).toThrow("no accessibility score");
    const unscored = {
      url: "http://h/",
      isRepresentativeRun: true,
      summary: { ...scores(1), seo: null },
    };
    expect(() => parseManifest([unscored])).toThrow("no seo score");
  });

  it("reads a valid manifest, ignoring fields it does not use", () => {
    const entry = {
      url: "http://h/",
      isRepresentativeRun: true,
      htmlPath: "x.html",
      summary: scores(0.98),
    };
    expect(parseManifest([entry])).toEqual([run("http://h/", true, scores(0.98))]);
  });

  it("writes a table of every page's representative scores", () => {
    const table = summaryTable(
      [run("http://h/", true, scores(0.98)), run("http://h/", false, scores(0.5))],
      "http://h",
    );
    expect(table.split("\n")).toEqual([
      "| Page | performance | accessibility | best practices | SEO |",
      "| --- | ---: | ---: | ---: | ---: |",
      "| `/` | 98 | 100 | 100 | 100 |",
    ]);
  });
});
