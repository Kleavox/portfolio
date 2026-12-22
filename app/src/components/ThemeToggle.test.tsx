import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ThemeToggle from "./ThemeToggle";

function systemPrefersDark(dark: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
    matches: query === "(prefers-color-scheme: dark)" ? dark : false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }));
}

function memoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

beforeEach(() => {
  delete document.documentElement.dataset.theme;
  vi.stubGlobal("localStorage", memoryStorage());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("ThemeToggle", () => {
  it("follows the system until the reader chooses", () => {
    systemPrefersDark(true);
    render(<ThemeToggle />);
    expect(screen.getByRole("button", { name: "Light theme" })).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it("remembers a choice that differs from the system", async () => {
    systemPrefersDark(false);
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole("button", { name: "Dark theme" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(screen.getByRole("button", { name: "Light theme" })).toBeInTheDocument();
  });

  it("goes back to following the system when the choice matches it again", async () => {
    systemPrefersDark(false);
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole("button", { name: "Dark theme" }));
    await userEvent.click(screen.getByRole("button", { name: "Light theme" }));
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(localStorage.getItem("theme")).toBeNull();
  });

  it("starts from a choice made on an earlier visit", () => {
    systemPrefersDark(false);
    document.documentElement.dataset.theme = "dark";
    render(<ThemeToggle />);
    expect(screen.getByRole("button", { name: "Light theme" })).toBeInTheDocument();
  });
});

describe("two toggles on one page", () => {
  it("keep the same label when either is pressed", async () => {
    systemPrefersDark(false);
    vi.stubGlobal("localStorage", memoryStorage());
    render(
      <>
        <ThemeToggle />
        <ThemeToggle />
      </>,
    );
    const [first] = screen.getAllByRole("button", { name: "Dark theme" });
    await userEvent.click(first as HTMLElement);
    expect(screen.getAllByRole("button", { name: "Light theme" })).toHaveLength(2);
    delete document.documentElement.dataset.theme;
    vi.unstubAllGlobals();
  });
});
