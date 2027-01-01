// Zero-dependency Node script to generate a crisp 256x256 PNG-embedded Windows .ico for TDOCUT Studio
import fs from "fs";
import path from "path";
import zlib from "zlib";

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function renderIconPNG(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2;
  const cy = size / 2;
  const rCorner = size * 0.22;
  const half = size * 0.46;

  function sdRoundedBox(x, y, bx, by, r) {
    const qx = Math.abs(x) - bx + r;
    const qy = Math.abs(y) - by + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  }

  for (let y = 0; y < size; y++) {
    const rowOff = y * (size * 4 + 1);
    raw[rowOff] = 0; // filter None
    for (let x = 0; x < size; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const dBox = sdRoundedBox(dx, dy, half, half, rCorner);

      let R = 0, G = 0, B = 0, A = 0;
      if (dBox < 1.0) {
        const edgeAlpha = Math.max(0, Math.min(1, 0.5 - dBox));
        // Deep obsidian gradient background (#0B0F17 -> #132238)
        const t = (x + y) / (size * 2);
        R = 11 + t * 14;
        G = 15 + t * 26;
        B = 25 + t * 38;

        // Subtle cyan inner border glow
        if (dBox > -size * 0.032) {
          R = 0; G = 202; B = 224;
        }

        // Stylized Play / Cut Clapper emblem in electric cyan -> teal gradient
        const nx = dx / size;
        const ny = dy / size;

        // Play triangle: x in [-0.15, 0.22], |y| <= (0.22 - x) * 0.62
        const inPlay =
          nx >= -0.15 &&
          nx <= 0.22 &&
          Math.abs(ny) <= (0.22 - nx) * 0.64;

        // Diagonal razor cut slash through top-right
        const slashDist = Math.abs((nx - 0.02) * 0.7 - (ny + 0.02) * 0.7);
        const inSlash = slashDist < 0.024 && nx > -0.24 && nx < 0.26 && ny > -0.24 && ny < 0.24;

        // Outer glowing cyan ring arc
        const distC = Math.hypot(nx, ny);
        const inRing = distC >= 0.30 && distC <= 0.345;

        if (inRing) {
          const ringGrad = Math.max(0, Math.min(1, (nx + 0.35) / 0.7));
          R = 0 * (1 - ringGrad) + 56 * ringGrad;
          G = 202 * (1 - ringGrad) + 189 * ringGrad;
          B = 224 * (1 - ringGrad) + 248 * ringGrad;
        }

        if (inPlay && !inSlash) {
          const g = Math.max(0, Math.min(1, (ny + 0.22) / 0.44));
          R = 0 + g * 18;
          G = 235 - g * 35;
          B = 255 - g * 20;
        }

        A = Math.round(edgeAlpha * 255);
      }

      const p = rowOff + 1 + x * 4;
      raw[p] = Math.max(0, Math.min(255, Math.round(R)));
      raw[p + 1] = Math.max(0, Math.min(255, Math.round(G)));
      raw[p + 2] = Math.max(0, Math.min(255, Math.round(B)));
      raw[p + 3] = A;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", Buffer.alloc(0))]);
}

function buildIco(pngBuffers, sizes) {
  const count = pngBuffers.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // ICO
  header.writeUInt16LE(count, 4);

  const entries = [];
  let offset = 6 + count * 16;
  for (let i = 0; i < count; i++) {
    const s = sizes[i];
    const buf = pngBuffers[i];
    const entry = Buffer.alloc(16);
    entry[0] = s >= 256 ? 0 : s;
    entry[1] = s >= 256 ? 0 : s;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(buf.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += buf.length;
  }
  return Buffer.concat([header, ...entries, ...pngBuffers]);
}

const outDir = path.resolve("build");
fs.mkdirSync(outDir, { recursive: true });
const sizes = [16, 32, 48, 64, 128, 256];
const pngs = sizes.map(renderIconPNG);
fs.writeFileSync(path.join(outDir, "icon.png"), pngs[pngs.length - 1]);
fs.writeFileSync(path.join(outDir, "icon.ico"), buildIco(pngs, sizes));
console.log("Generated build/icon.png and build/icon.ico successfully.");
