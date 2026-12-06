/**
 * Writes the four Lighthouse badges from the results of `pnpm lighthouse`:
 *
 *   pnpm lighthouse:badges [manifest] [output folder]
 *
 * Defaults: reports/lighthouse/manifest.json and reports/badges. Each badge is
 * a small JSON file (lighthouse-<category>.json) that shields.io draws: the
 * deployment publishes them with the site, so the README's badges show the
 * scores of the last deployment. With GITHUB_STEP_SUMMARY set (in CI), it also
 * adds a table of every page's scores to the job summary.
 *
 * Node runs this TypeScript file directly (type stripping), with no build step.
 */
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { badgeFor, lowestScores, parseManifest, summaryTable } from "./lighthouse-summary.ts";

const manifestPath = process.argv[2] ?? "reports/lighthouse/manifest.json";
const outDir = process.argv[3] ?? "reports/badges";

const runs = parseManifest(JSON.parse(await readFile(manifestPath, "utf8")));
await mkdir(outDir, { recursive: true });
for (const lowest of lowestScores(runs)) {
  const file = join(outDir, `lighthouse-${lowest.category}.json`);
  await writeFile(file, `${JSON.stringify(badgeFor(lowest), null, 2)}\n`);
  console.log(`${file}: ${String(lowest.score)} (lowest on ${lowest.url})`);
}

const summaryFile = process.env["GITHUB_STEP_SUMMARY"];
if (summaryFile) {
  const origin = new URL(runs[0]?.url ?? "http://localhost").origin;
  await appendFile(
    summaryFile,
    `## Lighthouse (median of the runs)\n\n${summaryTable(runs, origin)}\n`,
  );
}
