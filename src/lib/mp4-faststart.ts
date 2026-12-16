/**
 * Phones record MP4s with the index (moov) at the end, so a browser must download the
 * whole file before the first frame. Moving it to the front lets playback start at once.
 * Returns null when the file is already fast-start or its layout is not understood.
 */
type Box = { type: string; start: number; size: number; header: number };

const CONTAINERS = new Set(["moov", "trak", "mdia", "minf", "stbl"]);

function readBoxes(view: DataView, start: number, end: number): Box[] {
  const boxes: Box[] = [];
  let at = start;
  while (at + 8 <= end) {
    let size = view.getUint32(at);
    let header = 8;
    if (size === 1) {
      size = Number(view.getBigUint64(at + 8));
      header = 16;
    } else if (size === 0) size = end - at;
    if (size < header || at + size > end) throw new Error("bad box");
    const type = String.fromCharCode(
      view.getUint8(at + 4),
      view.getUint8(at + 5),
      view.getUint8(at + 6),
      view.getUint8(at + 7),
    );
    boxes.push({ type, start: at, size, header });
    at += size;
  }
  if (at !== end) throw new Error("bad box");
  return boxes;
}

function shiftChunkOffsets(view: DataView, start: number, end: number, shift: number) {
  for (const box of readBoxes(view, start, end)) {
    const body = box.start + box.header;
    if (CONTAINERS.has(box.type)) shiftChunkOffsets(view, body, box.start + box.size, shift);
    if (box.type !== "stco" && box.type !== "co64") continue;
    const count = view.getUint32(body + 4);
    const width = box.type === "stco" ? 4 : 8;
    if (body + 8 + count * width > box.start + box.size) throw new Error("bad table");
    for (let i = 0; i < count; i++) {
      const at = body + 8 + i * width;
      if (width === 8) view.setBigUint64(at, view.getBigUint64(at) + BigInt(shift));
      else {
        const value = view.getUint32(at) + shift;
        if (value > 0xffffffff) throw new Error("offset overflow");
        view.setUint32(at, value);
      }
    }
  }
}

export function mp4FastStart(input: Uint8Array): Uint8Array<ArrayBuffer> | null {
  try {
    const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
    const top = readBoxes(view, 0, input.byteLength);
    const ftyp = top[0];
    const moov = top.find((b) => b.type === "moov");
    const media = top.filter((b) => b.type === "mdat");
    if (!ftyp || ftyp.type !== "ftyp" || !moov || media.length === 0) return null;
    // Only the plain "index after all media" layout is rewritten.
    if (media.some((b) => b.start > moov.start)) return null;
    const insertAt = ftyp.size;
    const moovEnd = moov.start + moov.size;
    const out = new Uint8Array(input.byteLength);
    out.set(input.subarray(0, insertAt), 0);
    out.set(input.subarray(moov.start, moovEnd), insertAt);
    out.set(input.subarray(insertAt, moov.start), insertAt + moov.size);
    out.set(input.subarray(moovEnd), moovEnd);
    shiftChunkOffsets(
      new DataView(out.buffer),
      insertAt + moov.header,
      insertAt + moov.size,
      moov.size,
    );
    return out;
  } catch {
    return null;
  }
}
