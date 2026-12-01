// Renders the Mochi sprite into PNG app icons. Run: npm run icons
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { PALETTE, SPRITES } from "../components/mochi/sprites.ts";

const BG = "#ffb3d1";

function hex(c: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** Square RGB PNG: sprite centred on a pink background with `pad` sprite-pixels of margin. */
function renderIcon(size: number, pad: number): Buffer {
  const grid = SPRITES.happy;
  const cells = 16 + pad * 2;
  const bg = hex(BG);
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const gx = Math.floor((x * cells) / size) - pad;
      const gy = Math.floor((y * cells) / size) - pad;
      const ch = gy >= 0 && gy < 16 && gx >= 0 && gx < 16 ? grid[gy][gx] : ".";
      const rgb = PALETTE[ch] ? hex(PALETTE[ch]) : bg;
      raw.set(rgb, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Windows .ico holding PNG frames (Vista+ format). */
function renderIco(frames: { size: number; pad: number }[]): Buffer {
  const pngs = frames.map(({ size, pad }) => renderIcon(size, pad));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(pngs.length, 4);
  let offset = 6 + 16 * pngs.length;
  const entries = pngs.map((png, i) => {
    const e = Buffer.alloc(16);
    const s = frames[i].size;
    e[0] = s >= 256 ? 0 : s; // width (0 means 256)
    e[1] = s >= 256 ? 0 : s; // height
    e.writeUInt16LE(1, 4); // color planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(png.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += png.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...pngs]);
}

mkdirSync("public/icons", { recursive: true });
writeFileSync("public/icons/icon-192.png", renderIcon(192, 4)); // 24 cells → 8px per pixel
writeFileSync("public/icons/icon-512.png", renderIcon(512, 8)); // 32 cells → 16px per pixel
writeFileSync("app/icon.png", renderIcon(64, 0));
// Desktop shortcut icon: sizes are multiples of 16 so every sprite pixel stays crisp.
writeFileSync(
  "desktop/mochi.ico",
  renderIco([
    { size: 16, pad: 0 },
    { size: 32, pad: 0 },
    { size: 48, pad: 0 },
    { size: 64, pad: 0 },
    { size: 256, pad: 0 },
  ]),
);
console.log("icons written");
