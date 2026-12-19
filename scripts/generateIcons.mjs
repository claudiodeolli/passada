import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BACKGROUND = [3, 28, 36];
const BAR_HEIGHTS_AND_COLORS = [
  [0.2, [160, 196, 212]], [0.34, [101, 226, 135]], [0.6, [255, 111, 85]], [0.2, [160, 196, 212]], [0.6, [255, 111, 85]], [0.34, [101, 226, 135]],
];
const MARGIN = 0.2;
const GAP = 0.02;

function colorAt(x, y) {
  const barWidth = (1 - 2 * MARGIN) / BAR_HEIGHTS_AND_COLORS.length;
  const bar = BAR_HEIGHTS_AND_COLORS[Math.floor((x - MARGIN) / barWidth)];
  if (!bar || x < MARGIN) return BACKGROUND;
  const [height, color] = bar;
  const offset = (x - MARGIN) % barWidth;
  const isInside = offset < barWidth - GAP && y < 1 - MARGIN && y > 1 - MARGIN - height;
  return isInside ? color : BACKGROUND;
}

function crc32(bytes) {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const length = Buffer.alloc(4);
  const checksum = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

function createPng(size) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const rows = Array.from({ length: size }, (_, y) =>
    Buffer.from([0, ...Array.from({ length: size }, (_, x) => colorAt(x / size, y / size)).flat()]));
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
}

const ICONS = { 'icon-192.png': 192, 'icon-512.png': 512, 'apple-touch-icon.png': 180 };
for (const [name, size] of Object.entries(ICONS)) writeFileSync(new URL(`../public/${name}`, import.meta.url), createPng(size));
