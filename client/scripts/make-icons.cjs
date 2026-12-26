const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const T = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const b of buf) c = T[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function makePng(size) {
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  const c = size / 2, R = size * 0.3, seam = size * 0.018;
  for (let y = 0; y < size; y++) {
    raw[y * stride] = 0;                                  // filter: none
    for (let x = 0; x < size; x++) {
      let rgb = [11, 61, 30];                             // dark green background
      if ((x - c) ** 2 + (y - c) ** 2 <= R * R) {
        rgb = Math.abs(x - c) < seam ? [255, 255, 255] : [205, 32, 44];  // ball + seam
      }
      const i = y * stride + 1 + x * 4;
      raw[i] = rgb[0]; raw[i + 1] = rgb[1]; raw[i + 2] = rgb[2]; raw[i + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6;                               // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = path.join(__dirname, '..', 'public');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'icon-192.png'), makePng(192));
fs.writeFileSync(path.join(out, 'icon-512.png'), makePng(512));
fs.writeFileSync(path.join(out, 'apple-touch-icon.png'), makePng(180));
console.log('icons written to client/public');