import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { profile } from "../data/content";
import Mark from "./Mark";
import ThemeToggle from "./ThemeToggle";

const navItems = [
  { to: "/#work", label: "Work" },
  { to: "/#projects", label: "Projects" },
  { to: "/#about", label: "About" },
  { to: "/#contact", label: "Contact" },
];

function MobileMenu() {
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      const details = menu.current;
      if (details?.open && !details.contains(event.target as Node)) details.open = false;
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  const close = () => {
    if (menu.current) menu.current.open = false;
  };

  return (
    <details
      ref={menu}
      className="group relative sm:hidden"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !menu.current?.open) return;
        close();
        menu.current.querySelector("summary")?.focus();
      }}
    >
      <summary className="kvx-ui flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md px-2 text-sm text-muted transition-colors hover:text-ink [&::-webkit-details-marker]:hidden">
        Menu
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
          <path
            d="M2 5h12M2 11h12"
            className="group-open:hidden"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M3.5 3.5l9 9M12.5 3.5l-9 9"
            className="hidden group-open:block"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      </summary>
      <nav
        aria-label="Sections"
        className="kvx-drop absolute right-0 top-full mt-2 w-56 rounded-lg border border-line bg-paper p-2 shadow-[0_16px_40px_-16px_rgb(0_0_0/0.3)]"
      >
        {navItems.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            onClick={close}
            className="flex min-h-11 items-center rounded-md px-3 text-base text-ink transition-colors hover:bg-surface"
          >
            {item.label}
          </Link>
        ))}
        <div className="mt-1 border-t border-line pt-1">
          <ThemeToggle className="flex min-h-11 w-full items-center rounded-md px-3 text-base text-muted transition-colors hover:bg-surface hover:text-ink" />
        </div>
      </nav>
    </details>
  );
}

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/92 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-x-6 px-5 py-2 sm:px-8">
        <Link
          to="/"
          className="kvx-ui flex min-h-11 items-center gap-2.5 text-base font-bold tracking-tight"
        >
          <Mark />
          {profile.name}
        </Link>
        <div className="flex items-center gap-1">
          <nav aria-label="Sections" className="hidden items-center sm:flex">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex min-h-11 items-center rounded-md px-2.5 text-sm text-muted transition-colors hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
