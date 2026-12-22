import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SiteHeader from "./SiteHeader";

beforeEach(() => {
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }));
});

function menu() {
  return screen.getByText("Menu").closest("details") as HTMLDetailsElement;
}

describe("SiteHeader", () => {
  it("offers the four sections in a menu for small screens", () => {
    render(
      <MemoryRouter>
        <SiteHeader />
      </MemoryRouter>,
    );
    const links = within(menu()).getAllByRole("link", { hidden: true });
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/#work",
      "/#projects",
      "/#about",
      "/#contact",
    ]);
  });

  it("closes the menu after a section is chosen, on Escape and on a press outside", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <SiteHeader />
      </MemoryRouter>,
    );
    menu().open = true;
    await user.click(within(menu()).getByRole("link", { name: "About" }));
    expect(menu().open).toBe(false);

    menu().open = true;
    within(menu()).getByRole("link", { name: "Work" }).focus();
    await user.keyboard("{Escape}");
    expect(menu().open).toBe(false);

    menu().open = true;
    await user.click(document.body);
    expect(menu().open).toBe(false);
  });
});
