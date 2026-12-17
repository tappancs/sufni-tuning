import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// 5x7 pixel font
const FONT = {
  S: ['.###.', '#....', '#....', '.###.', '....#', '....#', '.###.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
};

const BG_TOP = [15, 23, 42];
const BG_BOTTOM = [2, 6, 17];
const ORANGE = [245, 158, 11];
const WHITE = [248, 250, 252];

function hex(x) {
  return Math.max(0, Math.min(1, x));
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function drawIcon(size, { maskable = false } = {}) {
  const S = 4; // supersampling
  const W = size * S;
  const buf = Buffer.alloc(W * W * 4);
  const scale = maskable ? 0.74 : 1;
  const cx = W / 2;
  const cy = W / 2;
  const ringR = W * 0.415 * scale;
  const ringW = W * 0.045 * scale;

  const cell = Math.round(W * 0.078 * scale);
  const text = ['S', 'T'];
  const textW = text.length * 5 + (text.length - 1);
  const textH = 7;
  const tx0 = Math.round(cx - (textW * cell) / 2);
  const ty0 = Math.round(cy - (textH * cell) / 2);

  const stripeY = Math.round(W * 0.815 * scale);
  const stripeH = Math.round(W * 0.032 * scale);
  const stripeW = Math.round(W * 0.5 * scale);

  const radius = maskable ? 0 : W * 0.2;

  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      let r, g, b, a;

      // rounded-corner mask
      const dx = Math.max(radius - x, x - (W - 1 - radius), 0);
      const dy = Math.max(radius - y, y - (W - 1 - radius), 0);
      const corner = Math.sqrt(dx * dx + dy * dy);
      const inCorner = corner <= radius;

      if (!inCorner) {
        a = 0;
        r = g = b = 0;
      } else {
        const t = y / W;
        r = mix(BG_TOP[0], BG_BOTTOM[0], t);
        g = mix(BG_TOP[1], BG_BOTTOM[1], t);
        b = mix(BG_TOP[2], BG_BOTTOM[2], t);

        const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
        if (Math.abs(d - ringR) < ringW / 2) {
          r = ORANGE[0]; g = ORANGE[1]; b = ORANGE[2];
        }

        // ST text
        const gx = Math.floor((x - tx0) / cell);
        const gy = Math.floor((y - ty0) / cell);
        if (gx >= 0 && gy >= 0 && gy < textH) {
          const ch = text[Math.floor(gx / 6)];
          const col = gx % 6;
          if (ch && col < 5 && FONT[ch][gy][col] === '#') {
            r = WHITE[0]; g = WHITE[1]; b = WHITE[2];
          }
        }

        // speed stripes
        if (Math.abs(y - stripeY) < stripeH / 2 && Math.abs(x - cx) < stripeW / 2) {
          r = ORANGE[0]; g = ORANGE[1]; b = ORANGE[2];
        }
        if (Math.abs(y - stripeY - stripeH * 1.6) < stripeH / 2 && Math.abs(x - cx) < stripeW * 0.7) {
          r = ORANGE[0]; g = ORANGE[1]; b = ORANGE[2];
        }
        a = 255;
      }

      const i = (y * W + x) * 4;
      buf[i] = Math.round(r); buf[i + 1] = Math.round(g); buf[i + 2] = Math.round(b); buf[i + 3] = a;
    }
  }

  // downsample S x S -> size
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const i = ((y * S + sy) * W + (x * S + sx)) * 4;
          const al = buf[i + 3] / 255;
          r += buf[i] * al; g += buf[i + 1] * al; b += buf[i + 2] * al; a += buf[i + 3];
        }
      }
      const n = S * S;
      const o = (y * size + x) * 4;
      const av = a / n;
      if (av > 0) {
        out[o] = Math.round((r / a) * 255);
        out[o + 1] = Math.round((g / a) * 255);
        out[o + 2] = Math.round((b / a) * 255);
      }
      out[o + 3] = Math.round(av);
    }
  }
  return encodePNG(size, size, out);
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', drawIcon(192));
writeFileSync('public/icons/icon-512.png', drawIcon(512));
writeFileSync('public/icons/maskable-512.png', drawIcon(512, { maskable: true }));
writeFileSync('public/icons/apple-touch-icon.png', drawIcon(180));
console.log('icons generated');
