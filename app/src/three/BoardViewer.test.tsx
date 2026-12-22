import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./ExplodedBoard", () => ({ default: () => null }));

import BoardViewer from "./BoardViewer";
import { beatsFor } from "./reveal";

const beats = beatsFor("deltat32");

function partAt(index: number) {
  const beat = beats[index];
  if (!beat) throw new Error(`beat ${index} tidak ada; deltat32 hanya punya ${beats.length}`);
  return beat.part;
}
const TRACK_HEIGHT = 4000;
let travel = 0;
let scrolled = 0;

function rectAt(progress: number): DOMRect {
  return {
    height: TRACK_HEIGHT,
    top: -progress * travel,
    bottom: 0,
    left: 0,
    right: 0,
    width: 800,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect;
}

async function scrollTo(progress: number) {
  scrolled = progress;
  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  });
}

const announcer = () => document.querySelector('[aria-live="polite"]');

beforeEach(() => {
  travel = TRACK_HEIGHT - window.innerHeight;
  scrolled = 0;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() => rectAt(scrolled));
});

afterEach(() => {
  vi.restoreAllMocks();
});

function leftAt(mark: HTMLElement, width: number): number {
  const expression = mark.style.left
    .replace(/calc\(/g, "(")
    .replace(/(-?\d*\.?\d+)%/g, (_, n: string) => `(${n} * ${width} / 100)`)
    .replace(/(-?\d*\.?\d+)rem/g, (_, n: string) => `(${n} * 16)`);
  if (!/^[\d\s.()+\-*/]+$/.test(expression)) throw new Error(`cannot read left: ${mark.style.left}`);
  return Number(new Function(`return ${expression}`)());
}

describe("BoardViewer", () => {
  it("tidak menaruh aria-live pada keterangan yang berubah tiap gulir", () => {
    render(<BoardViewer modelId="deltat32" />);
    const caption = screen.getByText(partAt(0).part);
    expect(caption.closest("[aria-live]")).toBeNull();
  });

  it("menyediakan satu live region khusus yang tersembunyi", () => {
    render(<BoardViewer modelId="deltat32" />);
    expect(document.querySelectorAll('[aria-live]')).toHaveLength(1);
    expect(announcer()).toHaveClass("sr-only");
  });

  it("menahan penanda penggaris di dalam wadahnya pada gulir penuh", async () => {
    render(<BoardViewer modelId="deltat32" />);
    const mark = document.querySelector<HTMLElement>(".inset-y-1");
    if (!mark) throw new Error("penanda penggaris tidak ditemukan");

    expect(leftAt(mark, 400)).toBeCloseTo(8);

    await scrollTo(1);

    expect(leftAt(mark, 400)).toBeCloseTo(392);
  });

  it("menggerakkan penanda sebanding dengan kemajuan gulir", async () => {
    render(<BoardViewer modelId="deltat32" />);
    const mark = document.querySelector<HTMLElement>(".inset-y-1");
    if (!mark) throw new Error("penanda penggaris tidak ditemukan");

    await scrollTo(0.25);
    expect(leftAt(mark, 400)).toBeCloseTo(8 + 0.25 * 384);
    await scrollTo(0.75);
    expect(leftAt(mark, 400)).toBeCloseTo(8 + 0.75 * 384);
  });

  it("belum mengumumkan apa pun sebelum gulir berhenti", async () => {
    render(<BoardViewer modelId="deltat32" />);
    expect(announcer()).toHaveTextContent("");

    await scrollTo((2 + 0.5) / beats.length);
    expect(announcer()).toHaveTextContent("");
  });

  it("mengumumkan sekali setelah gulir mengendap", async () => {
    render(<BoardViewer modelId="deltat32" />);
    await scrollTo((2 + 0.5) / beats.length);

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 700));
    });

    const target = partAt(2);
    expect(announcer()).toHaveTextContent(`${target.ref} ${target.part}, ${target.role}`);
  });

  it("melewati beat yang tergulir cepat dan hanya menyebut yang terakhir", async () => {
    render(<BoardViewer modelId="deltat32" />);

    for (const index of [1, 2, 3, 4]) {
      await scrollTo((index + 0.5) / beats.length);
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 80));
      });
      expect(announcer()).toHaveTextContent("");
    }

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 700));
    });

    const last = partAt(4);
    expect(announcer()).toHaveTextContent(`${last.ref} ${last.part}, ${last.role}`);
  });
});
