import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));
const CSS = readFileSync(resolve(HERE, "global.css"), "utf8");

type Pair = { light: string; dark: string };

const tokens = new Map<string, Pair>(
  [...CSS.matchAll(/^\s*--color-([a-z-]+):\s*light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\);/gim)].map(
    (match) => [match[1] ?? "", { light: match[2] ?? "", dark: match[3] ?? "" }],
  ),
);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

function token(name: string): Pair {
  const pair = tokens.get(name);
  if (!pair) throw new Error(`no --color-${name}: light-dark(...) in global.css`);
  return pair;
}

const MODES = ["light", "dark"] as const;

describe("colour tokens", () => {
  it("gives every colour a light and a dark value", () => {
    const declared = [...CSS.matchAll(/^\s*--color-([a-z-]+):/gm)].map((match) => match[1]);
    expect(declared.length).toBeGreaterThan(0);
    expect(declared.filter((name) => !tokens.has(name ?? ""))).toEqual([]);
  });
});

describe.each(MODES)("contrast floors in %s mode", (mode) => {
  const grounds = ["paper", "surface"];
  const text = ["ink", "muted", "quiet", "accent", "ok", "warn", "danger", "info"];

  it.each(grounds)("carries every text colour at 4.5:1 or better on %s", (ground) => {
    const failures = text
      .map((name) => ({ name, ratio: contrast(token(name)[mode], token(ground)[mode]) }))
      .filter((result) => result.ratio < 4.5)
      .map((result) => `${result.name} on ${ground}: ${result.ratio.toFixed(2)}:1`);
    expect(failures).toEqual([]);
  });

  it("clears 3:1 on a control boundary, which is what WCAG 1.4.11 asks", () => {
    expect(contrast(token("line-control")[mode], token("paper")[mode])).toBeGreaterThanOrEqual(3);
  });

  it("keeps the decorative hairline quieter than the control boundary", () => {
    expect(contrast(token("line")[mode], token("paper")[mode])).toBeLessThan(
      contrast(token("line-control")[mode], token("paper")[mode]),
    );
  });
});

describe("motion law", () => {
  it("declares nothing that animates forever", () => {
    const offenders = CSS.split("\n").filter(
      (line) => /\binfinite\b/.test(line) && !line.trim().startsWith("*"),
    );
    expect(offenders).toEqual([]);
  });
});

describe("theme script", () => {
  const html = readFileSync(resolve(HERE, "../../index.html"), "utf8");
  const headers = readFileSync(resolve(HERE, "../../public/_headers"), "utf8");
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1] ?? "");

  it("is the only inline script, and the CSP allows it by its hash", () => {
    expect(inline).toHaveLength(1);
    const hash = createHash("sha256").update(inline[0] ?? "").digest("base64");
    expect(headers).toContain(`'sha256-${hash}'`);
  });

  it("allows no other inline script", () => {
    expect(headers).toMatch(/script-src 'self' 'wasm-unsafe-eval' 'sha256-[^']+';/);
  });
});
