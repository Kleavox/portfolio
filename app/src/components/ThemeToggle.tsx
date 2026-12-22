import { useEffect, useState } from "react";

type Theme = "light" | "dark";

const DARK = "(prefers-color-scheme: dark)";
const CHANGED = "kvx-theme";

function systemTheme(): Theme {
  return window.matchMedia(DARK).matches ? "dark" : "light";
}

function shownTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  return chosen === "light" || chosen === "dark" ? chosen : systemTheme();
}

function chooseTheme(next: Theme): void {
  const root = document.documentElement;
  const followsSystem = next === systemTheme();
  if (followsSystem) delete root.dataset.theme;
  else root.dataset.theme = next;
  try {
    if (followsSystem) localStorage.removeItem("theme");
    else localStorage.setItem("theme", next);
  } catch {
    return;
  }
}

const LOOK = "flex min-h-11 items-center rounded-md px-2 text-sm text-muted transition-colors hover:text-ink";

export default function ThemeToggle({ className = LOOK }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>(shownTheme);

  useEffect(() => {
    const query = window.matchMedia(DARK);
    const follow = () => setTheme(shownTheme());
    query.addEventListener("change", follow);
    window.addEventListener(CHANGED, follow);
    return () => {
      query.removeEventListener("change", follow);
      window.removeEventListener(CHANGED, follow);
    };
  }, []);

  const next: Theme = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => {
        chooseTheme(next);
        setTheme(next);
        window.dispatchEvent(new Event(CHANGED));
      }}
      className={className}
    >
      {next === "dark" ? "Dark theme" : "Light theme"}
    </button>
  );
}
