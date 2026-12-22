import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { afterAll, beforeAll, expect, it } from "vitest";

const SCRIPT = resolve("scripts/build-deltat32.mjs");
const BOARDS = {
  "esp-unit-c3-v3": ["U1", "C1", "J1"],
  "sensor-bmi-v2": ["U41", "J41"],
};

let work;

async function writeExport(file, refs) {
  const doc = new Document();
  const position = doc
    .createAccessor()
    .setType("VEC3")
    .setArray(new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1]))
    .setBuffer(doc.createBuffer());
  const mesh = (name) =>
    doc.createMesh(name).addPrimitive(doc.createPrimitive().setAttribute("POSITION", position));
  const scene = doc.createScene();
  scene.addChild(doc.createNode().setMesh(mesh(`${file}_PCB`)));
  for (const ref of refs) scene.addChild(doc.createNode(ref).setMesh(mesh("part")));
  await new NodeIO().write(join(work, "exports", `${file}.glb`), doc);
}

beforeAll(async () => {
  work = mkdtempSync(join(tmpdir(), "deltat32-"));
  mkdirSync(join(work, "exports"));
  for (const [file, refs] of Object.entries(BOARDS)) {
    mkdirSync(join(work, "hardware", file), { recursive: true });
    writeFileSync(join(work, "hardware", file, `${file}.kicad_pcb`), "(kicad_pcb)");
    await writeExport(file, refs);
  }
  // KICAD_CLI is node itself, so "pcb export glb ... -o <out>" runs this file.
  writeFileSync(
    join(work, "pcb.js"),
    `const { copyFileSync } = require("node:fs");
const { basename, join } = require("node:path");
const out = process.argv[process.argv.indexOf("-o") + 1];
copyFileSync(join(__dirname, "exports", basename(out)), out);
`,
  );
});

afterAll(() => rmSync(work, { recursive: true, force: true }));

it("writes the joined model and finishes with a count of its parts", async () => {
  const run = spawnSync(process.execPath, [SCRIPT], {
    cwd: work,
    encoding: "utf8",
    env: { ...process.env, KICAD_CLI: process.execPath, DELTAT32_HARDWARE: join(work, "hardware") },
  });

  expect(run.stderr).toBe("");
  expect(run.status).toBe(0);
  expect(run.stdout).toContain("deltat32: 5 komponen, 2 lapisan");

  const out = join(work, "node_modules/.cache/deltat32/deltat32.source.glb");
  expect(existsSync(out)).toBe(true);
  const names = (await new NodeIO().read(out)).getRoot().listNodes().map((node) => node.getName());
  expect(names).toEqual(expect.arrayContaining(["U1", "J41", "c3_pcb", "bmi_pcb", "bmi_stack"]));
});
