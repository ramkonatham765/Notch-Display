/**
 * Generates binary Windows icon (.ico), tray PNG (.png), and alarm chime (.wav)
 * using pure Node.js (zero external image-magick or ffmpeg dependencies).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ASSETS_DIR = __dirname;

/**
 * CRC32 lookup table for PNG chunk encoding.
 */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/**
 * Encode an RGBA pixel buffer into a valid PNG buffer.
 */
function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0; // Filter type 0 (None)
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function insideRoundedRect(x, y, rx, ry, rw, rh, rad) {
  if (x < rx || x >= rx + rw || y < ry || y >= ry + rh) return false;
  const cx =
    x < rx + rad ? rx + rad : x > rx + rw - rad ? rx + rw - rad : x;
  const cy =
    y < ry + rad ? ry + rad : y > ry + rh - rad ? ry + rh - rad : y;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= rad * rad;
}

/**
 * Draw NotchBar app icon: rounded pure-black tile with glowing white eye capsules.
 */
function renderAppIconPng(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const pad = Math.round(size * 0.06);
  const corner = Math.round(size * 0.24);
  const eyeW = Math.max(2, Math.round(size * 0.14));
  const eyeH = Math.max(4, Math.round(size * 0.34));
  const eyeGap = Math.max(2, Math.round(size * 0.14));
  const leftEyeX = Math.round(size / 2 - eyeGap / 2 - eyeW);
  const rightEyeX = Math.round(size / 2 + eyeGap / 2);
  const eyeY = Math.round((size - eyeH) / 2);
  const eyeRad = Math.max(1, Math.floor(eyeW / 2));

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const inTile = insideRoundedRect(
        x,
        y,
        pad,
        pad,
        size - pad * 2,
        size - pad * 2,
        corner
      );
      if (!inTile) {
        rgba[idx + 3] = 0;
        continue;
      }
      const inLeftEye = insideRoundedRect(x, y, leftEyeX, eyeY, eyeW, eyeH, eyeRad);
      const inRightEye = insideRoundedRect(x, y, rightEyeX, eyeY, eyeW, eyeH, eyeRad);
      if (inLeftEye || inRightEye) {
        rgba[idx] = 255;
        rgba[idx + 1] = 255;
        rgba[idx + 2] = 255;
        rgba[idx + 3] = 255;
      } else {
        // Pure #08080A tile with subtle top rim highlight
        const isRim =
          !insideRoundedRect(
            x,
            y,
            pad + 1,
            pad + 1,
            size - (pad + 1) * 2,
            size - (pad + 1) * 2,
            Math.max(1, corner - 1)
          );
        rgba[idx] = isRim ? 52 : 6;
        rgba[idx + 1] = isRim ? 56 : 6;
        rgba[idx + 2] = isRim ? 68 : 8;
        rgba[idx + 3] = 255;
      }
    }
  }
  return encodePng(size, size, rgba);
}

/**
 * Bundle multiple PNG sizes into a single valid Windows .ico file.
 */
function buildIcoFromPngs(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // icon type
  header.writeUInt16LE(entries.length, 4);

  const dirBuffers = [];
  const dataBuffers = [];
  let offset = 6 + entries.length * 16;

  for (const { size, png } of entries) {
    const dir = Buffer.alloc(16);
    dir[0] = size >= 256 ? 0 : size;
    dir[1] = size >= 256 ? 0 : size;
    dir[2] = 0;
    dir[3] = 0;
    dir.writeUInt16LE(1, 4); // planes
    dir.writeUInt16LE(32, 6); // bpp
    dir.writeUInt32LE(png.length, 8);
    dir.writeUInt32LE(offset, 12);
    dirBuffers.push(dir);
    dataBuffers.push(png);
    offset += png.length;
  }

  return Buffer.concat([header, ...dirBuffers, ...dataBuffers]);
}

/**
 * Generate a clean harmonic chime WAV (44.1 kHz, 16-bit mono PCM) for offline alarms.
 */
function buildAlarmWav() {
  const sampleRate = 44100;
  const durationSec = 1.6;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    // Two-note gentle electronic bell (880Hz then 1174.66Hz D6)
    const note1 = t < 0.45 ? Math.exp(-t * 6.5) * Math.sin(2 * Math.PI * 880 * t) : 0;
    const t2 = t - 0.25;
    const note2 =
      t2 > 0
        ? Math.exp(-t2 * 4.2) *
          (0.75 * Math.sin(2 * Math.PI * 1174.66 * t2) +
            0.25 * Math.sin(2 * Math.PI * 2349.32 * t2))
        : 0;
    const sample = Math.max(-0.95, Math.min(0.95, (note1 + note2) * 0.55));
    buf.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }
  return buf;
}

function main() {
  if (!fs.existsSync(ASSETS_DIR)) {
    fs.mkdirSync(ASSETS_DIR, { recursive: true });
  }
  const sizes = [16, 32, 48, 256];
  const pngs = sizes.map((size) => ({ size, png: renderAppIconPng(size) }));
  fs.writeFileSync(path.join(ASSETS_DIR, 'icon.ico'), buildIcoFromPngs(pngs));
  fs.writeFileSync(path.join(ASSETS_DIR, 'tray-icon.png'), renderAppIconPng(32));
  fs.writeFileSync(path.join(ASSETS_DIR, 'alarm.wav'), buildAlarmWav());
  console.log('Generated icon.ico, tray-icon.png, and alarm.wav in assets/');
}

if (require.main === module) {
  main();
}

module.exports = { main };
