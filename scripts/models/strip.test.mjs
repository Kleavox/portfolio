import { Document, NodeIO } from "@gltf-transform/core";
import { describe, expect, it } from "vitest";
import { readGlbJson, stripMetadata } from "./strip.mjs";

async function board() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const position = doc
    .createAccessor()
    .setType("VEC3")
    .setArray(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]))
    .setBuffer(buffer);
  const material = doc.createMaterial("mat_0").setBaseColorFactor([0.2, 0.4, 0.6, 1]);
  const prim = doc.createPrimitive().setAttribute("POSITION", position).setMaterial(material);
  const mesh = doc.createMesh("project-v3_PCB").addPrimitive(prim).setExtras({ from: "x" });
  doc.createScene("sheet").addChild(doc.createNode("U1").setMesh(mesh));
  doc.getRoot().getAsset().extras = { pcb_name: "project-v3" };
  return Buffer.from(await new NodeIO().writeBinary(doc));
}

describe("stripMetadata", () => {
  it("keeps node names, materials and geometry, and drops the rest", async () => {
    const before = await board();
    const after = stripMetadata(before);
    const json = readGlbJson(after);

    expect(JSON.stringify(json)).not.toMatch(/project-v3|mat_0|sheet|extras|generator/);
    expect(json.nodes[0].name).toBe("U1");
    expect(json.materials).toEqual(
      readGlbJson(before).materials.map(({ name: _name, ...rest }) => rest),
    );
    const bin = (glb) => glb.subarray(20 + glb.readUInt32LE(12));
    expect(bin(after).equals(bin(before))).toBe(true);
  });

  it("writes a GLB that reads back, with the lengths in its header", async () => {
    const after = stripMetadata(await board());
    expect(after.readUInt32LE(8)).toBe(after.length);
    expect(after.length % 4).toBe(0);
    const doc = await new NodeIO().readBinary(after);
    expect(doc.getRoot().listNodes()[0].getName()).toBe("U1");
  });
});
