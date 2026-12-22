interface Env {
  ASSETS: Fetcher;
}

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    if (url.hostname.startsWith("www.")) {
      url.hostname = url.hostname.slice("www.".length);
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === "/health") {
      return Response.json({ service: "portfolio", status: "ok" });
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
