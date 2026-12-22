import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import Landing from "./Landing";

function renderLanding() {
  return render(
    <MemoryRouter>
      <Landing />
    </MemoryRouter>,
  );
}

describe("Landing", () => {
  it("opens with the name and the headline", () => {
    renderLanding();
    expect(screen.getByRole("heading", { level: 1, name: "Hafidh Musyafa" })).toBeInTheDocument();
    const headline =
      "Computer engineer working across hardware, software and self-hosted infrastructure.";
    expect(
      screen.getByText((_, element) => element?.tagName === "P" && element.textContent === headline),
    ).toBeInTheDocument();
    expect(screen.getByText("self-hosted")).toHaveClass("whitespace-nowrap");
  });

  it("puts email first among the hero's links", () => {
    renderLanding();
    expect(screen.getByRole("link", { name: "Email me" })).toHaveAttribute(
      "href",
      "mailto:hello@kleavox.xyz",
    );
  });

  it("has the five sections in order", () => {
    renderLanding();
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "Selected work",
      "All projects",
      "About",
      "Contact",
    ]);
  });

  it("links each selected project to its page and its repository", () => {
    renderLanding();
    const work = within(screen.getByRole("region", { name: "Selected work" }));
    expect(work.getByRole("link", { name: "Pawl" })).toHaveAttribute("href", "/work/pawl");
    expect(work.getByRole("link", { name: "github.com/Kleavox/deltaT32" })).toHaveAttribute(
      "href",
      "https://github.com/Kleavox/deltaT32",
    );
    expect(work.getByText("in daily use")).toBeInTheDocument();
  });

  it("lists the homelab, which has no repository, without a repository link", () => {
    renderLanding();
    const all = within(screen.getByRole("region", { name: "All projects" }));
    const homelab = all.getByRole("link", { name: "Homelab" });
    expect(homelab).toHaveAttribute("href", "/work/homelab");
    const item = within(homelab.closest("li") as HTMLElement);
    expect(item.getAllByRole("link")).toHaveLength(1);
    expect(all.getAllByText("archived")).toHaveLength(2);
  });

  it("offers email first in the contact section, and no form", () => {
    renderLanding();
    const contact = within(screen.getByRole("region", { name: "Contact" }));
    expect(contact.getByRole("link", { name: "hello@kleavox.xyz" })).toHaveAttribute(
      "href",
      "mailto:hello@kleavox.xyz",
    );
    expect(contact.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "hello@kleavox.xyz",
      "GitHub",
      "LinkedIn",
    ]);
    expect(document.querySelector("form")).toBeNull();
  });
});
