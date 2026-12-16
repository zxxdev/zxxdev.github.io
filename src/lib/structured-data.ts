/**
 * Structured data (schema.org, written as JSON-LD): what a page is about, in a
 * form search engines read without guessing. Each page passes its list to
 * BaseLayout, which writes them in one <script type="application/ld+json">.
 *
 * Only what the page itself says, nothing more: the person is the alias and
 * the GitHub profile (the profile is pseudonymous), and a project is its name,
 * its summary, its repository and its stack.
 */
import { profileUrl } from "../data/navigation";
import { technologyGroups, type Technology } from "../data/technologies";
import type { Locale } from "../i18n/locales";
import { pagePaths } from "../i18n/routes";

export const siteUrl = "https://zxxdev.github.io";

/** A schema.org node: a plain object, turned into JSON as it is. */
export type StructuredData = Readonly<Record<string, unknown>>;

const personId = `${siteUrl}/#person`;
const websiteId = `${siteUrl}/#website`;

const jobTitle: Readonly<Record<Locale, string>> = {
  en: "Systems engineer",
  es: "Ingeniero de sistemas",
};

const languages: readonly string[] =
  technologyGroups.find((group) => group.id === "languages")?.items ?? [];

function absolute(path: string): string {
  return new URL(path, siteUrl).href;
}

/** The person behind the site: the alias, never a real name. */
export function person(locale: Locale): StructuredData {
  return {
    "@type": "Person",
    "@id": personId,
    name: "zxxdev",
    url: absolute("/"),
    jobTitle: jobTitle[locale],
    sameAs: [profileUrl],
  };
}

/** The home page: the site and its author. */
export function homeData(locale: Locale): StructuredData[] {
  return [
    {
      "@type": "WebSite",
      "@id": websiteId,
      name: "zxxdev",
      url: absolute(pagePaths[locale].home),
      inLanguage: locale,
      author: { "@id": personId },
    },
    person(locale),
  ];
}

/** The About page: a profile page about the person. */
export function aboutData(locale: Locale): StructuredData[] {
  return [
    {
      "@type": "ProfilePage",
      url: absolute(pagePaths[locale].about),
      inLanguage: locale,
      mainEntity: person(locale),
    },
  ];
}

/** The Contact page. */
export function contactData(locale: Locale): StructuredData[] {
  return [
    {
      "@type": "ContactPage",
      url: absolute(pagePaths[locale].contact),
      inLanguage: locale,
      about: { "@id": personId },
    },
  ];
}

export interface ProjectFacts {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  /** owner/name on GitHub. */
  readonly repo: string;
  readonly stack: readonly Technology[];
  readonly path: string;
  /** The language its summary is in: English for a description taken from GitHub. */
  readonly lang: Locale;
}

/** A project's page: its source code, and where the page sits in the site. */
export function projectData(
  locale: Locale,
  project: ProjectFacts,
  names: { readonly home: string; readonly projects: string },
): StructuredData[] {
  const programmingLanguage = project.stack.filter((item) => languages.includes(item));
  return [
    {
      "@type": "SoftwareSourceCode",
      name: project.title,
      description: project.summary,
      url: absolute(project.path),
      codeRepository: `https://github.com/${project.repo}`,
      ...(programmingLanguage.length > 0 && { programmingLanguage }),
      keywords: project.stack.join(", "),
      inLanguage: project.lang,
      author: { "@id": personId },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { name: names.home, path: pagePaths[locale].home },
        { name: names.projects, path: pagePaths[locale].projects },
        { name: project.title, path: project.path },
      ].map((step, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: step.name,
        item: absolute(step.path),
      })),
    },
  ];
}

/**
 * The text of the <script type="application/ld+json"> element. Every "<" is
 * written as its Unicode escape, which JSON reads as the same character: a summary
 * that contained "</script>" could otherwise end the element early.
 */
export function structuredDataScript(nodes: readonly StructuredData[]): string {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": nodes });
  return json.replace(/</g, "\\u003c");
}
