import { describe, expect, it } from "vitest";
import worker from "./index";

const assets = {
  fetch: async (request: Request) => new Response(`asset ${new URL(request.url).pathname}`),
} as unknown as Fetcher;

const call = (url: string) => worker.fetch(new Request(url), { ASSETS: assets });

describe("worker", () => {
  it("sends www to the root with a 301, keeping the path and the query", async () => {
    const response = await call("https://www.kleavox.xyz/work/pawl/?from=card");
    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe("https://kleavox.xyz/work/pawl/?from=card");
  });

  it("sends the bare www root to the root", async () => {
    const response = await call("https://www.kleavox.xyz/");
    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe("https://kleavox.xyz/");
  });

  it("serves the site from the assets on the root domain", async () => {
    const response = await call("https://kleavox.xyz/work/deltat32/");
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("asset /work/deltat32/");
  });

  it("answers /health itself", async () => {
    const response = await call("https://kleavox.xyz/health");
    expect(await response.json()).toEqual({ service: "portfolio", status: "ok" });
  });
});
