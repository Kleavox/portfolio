import { describe, expect, it } from "vitest";
import { BOARD_CLUSTERS } from "../data/clusters.generated";
import { BOARD_MODELS, type BoardModelId } from "../data/models.generated";
import { BOARD_PARTS } from "../data/parts";
import { beatsFor, designatorRange, movingGroups } from "./reveal";

const ids = Object.keys(BOARD_MODELS) as BoardModelId[];

describe.each(ids)("beats for %s", (id) => {
  const beats = beatsFor(id);
  const known = new Set<string>([...BOARD_MODELS[id].components, ...BOARD_MODELS[id].extras]);

  it("never moves a component that is not in the model", () => {
    const strangers = beats.flatMap((beat) => beat.members).filter((ref) => !known.has(ref));
    expect(strangers).toEqual([]);
  });

  it("never moves the same component in two beats", () => {
    const seen = new Map<string, number>();
    const doubled: string[] = [];
    beats.forEach((beat, index) => {
      for (const ref of beat.members) {
        if (seen.has(ref)) doubled.push(`${ref}: beat ${seen.get(ref)} and ${index}`);
        else seen.set(ref, index);
      }
    });
    expect(doubled).toEqual([]);
  });

  it("leads every named beat with the part the caption names", () => {
    const wrong = beats
      .filter((beat) => beat.group !== "passive" && known.has(beat.part.ref))
      .filter((beat) => beat.members[0] !== beat.part.ref)
      .map((beat) => beat.part.ref);
    expect(wrong).toEqual([]);
  });

  it("anchors every callout on a component the model actually has", () => {
    const dangling = beats.filter((beat) => !known.has(beat.anchor)).map((beat) => beat.part.ref);
    expect(dangling).toEqual([]);
  });

  it("hands the rig one group per beat", () => {
    expect(movingGroups(beats)).toHaveLength(beats.length);
  });
});

describe("supporting passives", () => {
  it("lifts an IC together with the passives its netlist ties to it", () => {
    const u3 = beatsFor("deltat32").find((beat) => beat.part.ref === "U3");
    expect(u3?.members).toEqual(["U3", ...BOARD_CLUSTERS.deltat32.support.U3]);
    expect(u3?.members.length).toBeGreaterThan(1);
  });

  it("still names only the IC in the caption", () => {
    const u3 = beatsFor("deltat32").find((beat) => beat.part.ref === "U3");
    expect(u3?.part.part).toBe("MCP73831");
    expect(u3?.part.role).toBe("LiPo Charger");
  });

  it("never lifts a named part as another part's passive", () => {
    const u4 = beatsFor("deltat32").find((beat) => beat.part.ref === "U4");
    expect(BOARD_CLUSTERS.deltat32.support.U4).toContain("L1");
    expect(u4?.members).not.toContain("L1");
  });

  it("never says a passive is tied to nothing", () => {
    const said = beatsFor("deltat32")
      .flatMap((beat) => [beat.part.ref, beat.part.part, beat.part.role])
      .join(" ");
    expect(said).not.toMatch(/not tied|unattached|orphan|belongs to no|no ic/i);
  });

  it("gives each leftover role its own beat, named for what the topology is", () => {
    const passive = beatsFor("deltat32").filter((beat) => beat.group === "passive");
    expect(passive.map((beat) => beat.part.part)).toEqual(
      BOARD_CLUSTERS.deltat32.roles.map((entry) => entry.role),
    );
    expect(passive.map((beat) => beat.part.part)).toContain("Decoupling");
  });

  it("counts the parts in each role beat", () => {
    const passive = beatsFor("deltat32").filter((beat) => beat.group === "passive");
    for (const beat of passive) {
      expect(beat.part.role).toBe(
        `${beat.members.length} ${beat.members.length === 1 ? "Part" : "Parts"}`,
      );
    }
  });

  it("labels a role beat with the designator range it covers", () => {
    const decoupling = beatsFor("deltat32").find((beat) => beat.part.part === "Decoupling");
    expect(decoupling?.part.ref).toBe("C1–C45");
    const pullUp = beatsFor("deltat32").find((beat) => beat.part.part === "Pull-Up");
    expect(pullUp?.part.ref).toBe("R21");
  });
});

describe("designatorRange", () => {
  it("collapses a run to first and last in designator order", () => {
    expect(designatorRange(["C40", "C36", "C9"])).toBe("C9–C40");
  });

  it("returns the single reference unchanged", () => {
    expect(designatorRange(["R7"])).toBe("R7");
  });

  it("sorts by number, not by string", () => {
    expect(designatorRange(["R10", "R2"])).toBe("R2–R10");
  });
});

describe("walk order", () => {
  const GROUPS = ["power", "data", "sensing", "protection", "interface"] as const;

  function rotationTravel(refs: readonly string[], id: BoardModelId): number {
    const place = BOARD_CLUSTERS[id].place as Record<string, readonly [number, number]>;
    const points = Object.values(place);
    const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
    const cy = points.reduce((sum, p) => sum + p[1], 0) / points.length;
    const angle = (ref: string) => {
      const at = place[ref];
      return at ? Math.atan2(at[1] - cy, at[0] - cx) : null;
    };
    let total = 0;
    for (let i = 1; i < refs.length; i += 1) {
      const a = angle(refs[i - 1] ?? "");
      const b = angle(refs[i] ?? "");
      if (a === null || b === null) continue;
      total += Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
    }
    return total;
  }

  it.each(ids)("turns the board less than the hand-written order would on %s", (id) => {
    const authored: string[] = [];
    for (const group of GROUPS) {
      for (const part of BOARD_PARTS[id]) if (part.group === group) authored.push(part.ref);
    }
    const walked = beatsFor(id).map((beat) => beat.part.ref);

    expect(rotationTravel(walked, id)).toBeLessThan(rotationTravel(authored, id));
  });

  it.each(ids)("keeps every part of a group together on %s", (id) => {
    const seen = new Set<string>();
    const broken: string[] = [];
    let previous = "";
    for (const beat of beatsFor(id)) {
      if (beat.group !== previous) {
        if (seen.has(beat.group)) broken.push(beat.group);
        seen.add(beat.group);
        previous = beat.group;
      }
    }
    expect(broken).toEqual([]);
  });

  it.each(ids)("loses no part when reordering %s", (id) => {
    const authored = new Set(BOARD_PARTS[id].map((part) => part.ref));
    const walked = beatsFor(id)
      .filter((beat) => beat.group !== "passive")
      .map((beat) => beat.part.ref);
    expect(new Set(walked)).toEqual(authored);
  });

  it.each(ids)("puts a part with no board position last in its group on %s", (id) => {
    const place = BOARD_CLUSTERS[id].place as Record<string, unknown>;
    for (const group of GROUPS) {
      const positioned = beatsFor(id)
        .filter((beat) => beat.group === group)
        .map((beat) => beat.part.ref in place);
      expect(positioned).toEqual([...positioned].sort((a, b) => Number(b) - Number(a)));
    }
  });
});
