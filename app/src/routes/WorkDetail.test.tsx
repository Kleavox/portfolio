import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRenderMode } from "../three/useRenderMode";
import WorkDetail from "./WorkDetail";

vi.mock("../three/useRenderMode", () => ({ useRenderMode: vi.fn() }));

const viewer = vi.hoisted(() => ({ fail: false }));

vi.mock("../three/BoardViewer", () => ({
  default: () => {
    if (viewer.fail) throw new Error("simulated WebGL failure");
    return <div>board-viewer-mounted</div>;
  },
}));

beforeEach(() => {
  viewer.fail = false;
  vi.mocked(useRenderMode).mockReturnValue("static");
});

afterEach(() => {
  vi.restoreAllMocks();
});

function renderAt(path: string, extra?: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      {extra}
      <Routes>
        <Route path="/work/:slug" element={<WorkDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe("WorkDetail", () => {
  it("shows the project, its facts and its repository", () => {
    renderAt("/work/pawl");
    expect(screen.getByRole("heading", { level: 1, name: "Pawl" })).toBeInTheDocument();
    expect(screen.getByText("in daily use")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "github.com/Kleavox/Pawl" })).toHaveAttribute(
      "href",
      "https://github.com/Kleavox/Pawl",
    );
  });

  it("shows a project that only has a one-line summary", () => {
    renderAt("/work/homelab");
    expect(screen.getByRole("heading", { level: 1, name: "Homelab" })).toBeInTheDocument();
    expect(screen.getByText(/joined over a private network/)).toBeInTheDocument();
    expect(screen.queryByText("Repository")).not.toBeInTheDocument();
  });

  it("has no board on a project without a model", async () => {
    vi.mocked(useRenderMode).mockReturnValue("full");
    renderAt("/work/dnsea");
    await settle();
    expect(screen.queryByText("board-viewer-mounted")).not.toBeInTheDocument();
    expect(screen.queryByText(/3D view disabled/i)).not.toBeInTheDocument();
  });

  it("says so for an unknown slug", () => {
    renderAt("/work/keel");
    expect(screen.getByRole("heading", { name: "No project by that name." })).toBeInTheDocument();
  });

  it("renders the text fallback and never mounts the lazy viewer when render mode is static", async () => {
    renderAt("/work/deltat32");
    await settle();
    expect(screen.getByText(/3D view disabled/i)).toBeInTheDocument();
    expect(screen.getByText(/\d+ components, \d+ board layers/i)).toBeInTheDocument();
    expect(screen.getByText("U1")).toBeInTheDocument();
    expect(screen.queryByText("board-viewer-mounted")).not.toBeInTheDocument();
  });

  it("mounts the lazy viewer instead of the fallback when render mode is full", async () => {
    vi.mocked(useRenderMode).mockReturnValue("full");
    renderAt("/work/deltat32");
    expect(await screen.findByText("board-viewer-mounted")).toBeInTheDocument();
    expect(screen.queryByText(/3D view disabled/i)).not.toBeInTheDocument();
  });

  it("falls back to the text summary when the viewer fails, and recovers on the next visit", async () => {
    vi.mocked(useRenderMode).mockReturnValue("full");
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    viewer.fail = true;
    const user = userEvent.setup({ delay: null });
    renderAt(
      "/work/deltat32",
      <>
        <Link to="/work/pawl">away</Link>
        <Link to="/work/deltat32">back</Link>
      </>,
    );

    await vi.waitFor(() =>
      expect(consoleError).toHaveBeenCalledWith(
        expect.stringContaining("3D view failed"),
        expect.anything(),
        expect.anything(),
      ),
    );
    expect(screen.getByText(/3D view disabled/i)).toBeInTheDocument();

    viewer.fail = false;
    await user.click(screen.getByRole("link", { name: "away" }));
    await user.click(screen.getByRole("link", { name: "back" }));

    expect(await screen.findByText("board-viewer-mounted")).toBeInTheDocument();
  });
});
