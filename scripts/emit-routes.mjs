#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(SCRIPT_DIR, "../app/dist");
const CONTENT = resolve(SCRIPT_DIR, "../app/src/data/content.json");
const source = join(DIST, "index.html");

const { origin, profile, projects } = JSON.parse(readFileSync(CONTENT, "utf8"));
if (!Array.isArray(projects) || projects.length === 0) {
  console.error(`no projects found in ${CONTENT}`);
  process.exit(1);
}
const name = profile.name;

const ORIGIN = String(origin ?? "").replace(/\/$/, "");
if (!/^https:\/\/[a-z0-9.-]+$/.test(ORIGIN)) {
  console.error(`content.json needs an https origin, got ${JSON.stringify(origin)}`);
  process.exit(1);
}

const escape = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function ogImageFor(slug) {
  for (const file of [slug ? `og/${slug}.png` : null, "og/default.png"]) {
    if (file && existsSync(join(DIST, file))) return `${ORIGIN}/${file}`;
  }
  return null;
}

function head({ title, description, path, slug }) {
  const image = ogImageFor(slug);
  const tags = [
    `<meta name="description" data-emitted content="${escape(description)}" />`,
    `<meta property="og:title" content="${escape(title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escape(name)}" />`,
  ];
  if (path) {
    tags.push(`<meta property="og:url" content="${escape(ORIGIN + path)}" />`);
    tags.push(`<link rel="canonical" href="${escape(ORIGIN + path)}" />`);
  }
  if (image) {
    tags.push(`<meta property="og:image" content="${escape(image)}" />`);
    tags.push(`<meta property="og:image:width" content="1200" />`);
    tags.push(`<meta property="og:image:height" content="630" />`);
    tags.push(`<meta name="twitter:card" content="summary_large_image" />`);
    tags.push(`<meta name="twitter:image" content="${escape(image)}" />`);
  } else {
    tags.push(`<meta name="twitter:card" content="summary" />`);
  }
  tags.push(`<meta name="twitter:title" content="${escape(title)}" />`);
  tags.push(`<meta name="twitter:description" content="${escape(description)}" />`);
  return tags.map((tag) => "    " + tag).join("\n");
}

const MARK_OPEN = "<!-- emit-routes:begin -->";
const MARK_CLOSE = "<!-- emit-routes:end -->";

function strip(html) {
  let out = html;
  for (;;) {
    const open = out.indexOf(MARK_OPEN);
    if (open < 0) return out;
    const close = out.indexOf(MARK_CLOSE, open);
    if (close < 0) return out;
    let start = open;
    while (start > 0 && (out[start - 1] === " " || out[start - 1] === "\t")) start -= 1;
    if (start > 0 && out[start - 1] === "\n") start -= 1;
    out = out.slice(0, start) + out.slice(close + MARK_CLOSE.length);
  }
}

function render(shell, page) {
  const block = "    " + MARK_OPEN + "\n" + head(page) + "\n    " + MARK_CLOSE + "\n  </head>";
  return strip(shell)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(page.title)}</title>`)
    .replace("</head>", block);
}

const shell = readFileSync(source, "utf8");

writeFileSync(
  source,
  render(shell, {
    title: name,
    description: profile.headline,
    path: "/",
    slug: null,
  }),
);

for (const project of projects) {
  const dir = join(DIST, "work", project.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "index.html"),
    render(shell, {
      title: `${project.name} – ${name}`,
      description: project.description ?? project.summary ?? profile.headline,
      path: `/work/${project.slug}/`,
      slug: project.slug,
    }),
  );
}

writeFileSync(
  join(DIST, "404.html"),
  render(shell, {
    title: `Not found · ${name}`,
    description: "No route to that page.",
    path: null,
    slug: null,
  }),
);

const pages = ["/", ...projects.map((project) => `/work/${project.slug}/`)];
writeFileSync(
  join(DIST, "sitemap.xml"),
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    pages.map((page) => `  <url><loc>${escape(ORIGIN + page)}</loc></url>\n`).join("") +
    "</urlset>\n",
);
writeFileSync(join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);

console.log(`emitted ${projects.length} project routes, 404.html, sitemap.xml and robots.txt for ${ORIGIN}`);
