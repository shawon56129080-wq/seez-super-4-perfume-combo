import { describe, expect, it } from "vitest";
import { mp4FastStart } from "@/lib/mp4-faststart";

function box(type: string, ...parts: Uint8Array[]) {
  const size = 8 + parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(size);
  new DataView(out.buffer).setUint32(0, size);
  out.set(new TextEncoder().encode(type), 4);
  let at = 8;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
function join(...parts: Uint8Array[]) {
  return box("skip", ...parts).subarray(8);
}
function stco(offset: number) {
  const body = new Uint8Array(12);
  const view = new DataView(body.buffer);
  view.setUint32(4, 1);
  view.setUint32(8, offset);
  return box("stco", body);
}
const position = (file: Uint8Array, type: string) =>
  new TextDecoder("latin1").decode(file).indexOf(type);

describe("mp4 fast start", () => {
  const ftyp = box("ftyp", new Uint8Array(8));
  const frame = new TextEncoder().encode("FRAME");
  const mdat = box("mdat", frame);
  const moov = (offset: number) =>
    box("moov", box("trak", box("mdia", box("minf", box("stbl", stco(offset))))));

  it("moves the index before the media and keeps chunk offsets pointing at the same bytes", () => {
    const slow = join(ftyp, mdat, moov(ftyp.length + 8));
    const fast = mp4FastStart(slow);
    expect(fast).not.toBeNull();
    if (!fast) return;
    expect(fast.length).toBe(slow.length);
    expect(position(fast, "moov")).toBeLessThan(position(fast, "mdat"));
    const offset = new DataView(fast.buffer).getUint32(position(fast, "stco") + 12);
    expect(new TextDecoder().decode(fast.subarray(offset, offset + 5))).toBe("FRAME");
  });

  it("leaves a file alone when the index is already first or the data is not a valid MP4", () => {
    expect(mp4FastStart(join(ftyp, moov(0), mdat))).toBeNull();
    expect(mp4FastStart(new TextEncoder().encode("not a video file"))).toBeNull();
  });
});
