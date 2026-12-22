import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const config = JSON.parse(read("../worker/wrangler.jsonc").replace(/,(\s*[}\]])/g, "$1"));
const { origin } = JSON.parse(read("../app/src/data/content.json"));
const host = new URL(origin).hostname;

describe("deploy config", () => {
  it("puts the Worker on the origin the pages name as canonical, and on its www", () => {
    expect(config.routes).toEqual([
      { pattern: host, custom_domain: true },
      { pattern: `www.${host}`, custom_domain: true },
    ]);
  });

  it("runs the Worker before the assets, so www can be redirected on every path", () => {
    expect(config.assets.run_worker_first).toBe(true);
  });

  it("names no account and no gateway", () => {
    expect(config.account_id).toBeUndefined();
    expect(config.services).toBeUndefined();
  });
});
