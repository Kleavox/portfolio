const JSON_CHUNK = 0x4e4f534a;

export function readGlbJson(glb) {
  if (glb.readUInt32LE(0) !== 0x46546c67 || glb.readUInt32LE(16) !== JSON_CHUNK) {
    throw new Error("not a GLB that starts with a JSON chunk");
  }
  return JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
}

// Drops what the exporters say about themselves and the KiCad project: the
// asset block down to its version, every `extras`, and the names of everything
// but nodes, which the viewer looks parts up by. Only the JSON chunk is
// rewritten; the geometry after it is copied byte for byte.
export function stripMetadata(glb) {
  const json = readGlbJson(glb);
  json.asset = { version: json.asset.version };

  const dropExtras = (value) => {
    if (value === null || typeof value !== "object") return;
    if (!Array.isArray(value)) delete value.extras;
    Object.values(value).forEach(dropExtras);
  };
  dropExtras(json);

  for (const [kind, items] of Object.entries(json)) {
    if (kind === "nodes" || !Array.isArray(items)) continue;
    for (const item of items) if (item && typeof item === "object") delete item.name;
  }

  const text = Buffer.from(JSON.stringify(json), "utf8");
  const chunk = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, " ")]);
  const rest = glb.subarray(20 + glb.readUInt32LE(12));
  const header = Buffer.from(glb.subarray(0, 20));
  header.writeUInt32LE(20 + chunk.length + rest.length, 8);
  header.writeUInt32LE(chunk.length, 12);
  return Buffer.concat([header, chunk, rest]);
}
