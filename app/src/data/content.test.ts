import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { groups, modelOf, projectBySlug, projects, repoLabel, selected } from "./content";

const HERE = dirname(fileURLToPath(import.meta.url));

describe("content", () => {
  it("gives every project a unique slug", () => {
    expect(new Set(projects.map((project) => project.slug)).size).toBe(projects.length);
  });

  it("selects deltaT32, Pawl and dnsea, in that order", () => {
    expect(selected.map((project) => project.name)).toEqual(["deltaT32", "Pawl", "dnsea"]);
  });

  it("lists infrastructure, then apps", () => {
    expect(groups.map((group) => group.projects.map((project) => project.slug))).toEqual([
      ["pawl", "dnsea", "homelab"],
      ["kleavox-monorepo", "doswall", "dogoes"],
    ]);
  });

  it("puts every project on the page at least once", () => {
    const shown = new Set([...selected, ...groups.flatMap((group) => group.projects)]);
    expect(projects.filter((project) => !shown.has(project))).toEqual([]);
  });

  it("gives every project text for its own page", () => {
    expect(projects.filter((project) => !(project.description ?? project.summary))).toEqual([]);
  });

  it("shows the 3D board on deltaT32 only", () => {
    expect(projects.filter((project) => modelOf(project)).map((project) => project.slug)).toEqual([
      "deltat32",
    ]);
  });

  it("finds a project by slug", () => {
    expect(projectBySlug("pawl")?.name).toBe("Pawl");
    expect(projectBySlug("keel")).toBeUndefined();
  });

  it("labels a repository by its address", () => {
    expect(repoLabel("https://github.com/Kleavox/deltaT32")).toBe("github.com/Kleavox/deltaT32");
  });
});

describe("old /hardware addresses", () => {
  const rules = readFileSync(resolve(HERE, "../../public/_redirects"), "utf8")
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => line.trim().split(/\s+/));

  it("send deltaT32 to its new page and everything else home, permanently", () => {
    expect(rules).toContainEqual(["/hardware/deltat32", "/work/deltat32/", "301"]);
    for (const [from, to, status] of rules) {
      expect(from).toMatch(/^\/hardware/);
      expect(status).toBe("301");
      const slug = to?.match(/^\/work\/([^/]+)\/$/)?.[1];
      if (slug) expect(projectBySlug(slug)).toBeDefined();
      else expect(to).toBe("/#work");
    }
  });

  it("checks the specific address before the catch-all", () => {
    const catchAll = rules.findIndex(([from]) => from === "/hardware/*");
    const specific = rules.findIndex(([from]) => from === "/hardware/deltat32");
    expect(specific).toBeLessThan(catchAll);
  });
});

describe("link previews", () => {
  const cards = readdirSync(resolve(HERE, "../../public/og")).sort();

  it("has a card for every project and one for the home page, and no stale card", () => {
    expect(cards).toEqual([...projects.map((project) => `${project.slug}.png`), "default.png"].sort());
  });
});
