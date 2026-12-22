import { profile } from "../data/content";
import Mark from "./Mark";

const links = [
  { label: "Email", href: `mailto:${profile.email}` },
  { label: "GitHub", href: profile.github },
  { label: "LinkedIn", href: profile.linkedin },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="kvx-ui mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-quiet sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="flex items-center gap-2.5">
          <Mark className="size-4 text-ink" />
          {profile.name}, {new Date().getFullYear()}
        </p>
        <ul className="flex flex-wrap gap-x-5">
          {links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                className="inline-flex min-h-11 items-center transition-colors hover:text-ink"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
