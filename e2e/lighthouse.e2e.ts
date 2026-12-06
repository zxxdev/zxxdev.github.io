/**
 * Lighthouse measures a fixed list of addresses (lighthouserc.json). The site
 * is rebuilt every day from GitHub, so a project page in that list can stop
 * existing; this test says so plainly instead of letting Lighthouse fail on it.
 */
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { sitePages } from "./site";

interface LighthouseConfig {
  ci: { collect: { url: string[] } };
}

const config = JSON.parse(
  readFileSync(new URL("../lighthouserc.json", import.meta.url), "utf8"),
) as LighthouseConfig;

test("every page Lighthouse measures is a page of the build @quality.lighthouse-badges", () => {
  const pages = new Set(sitePages());
  const missing = config.ci.collect.url
    .map((url) => new URL(url).pathname)
    .filter((path) => !pages.has(path));
  expect(missing).toEqual([]);
});
