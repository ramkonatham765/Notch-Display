/**
 * Offline image converter using sharp:
 * Supports JPG, PNG, PDF (clean JPEG-embedded PDF stream), and ICO (multi-size PNG container),
 * resize dimensions, and binary-search compression to hit target KB.
 */
'use strict';

const fs = require('fs');
const path = require('path');

let sharp = null;
try {
  sharp = require('sharp');
} catch {
  sharp = null;
}

/**
 * Wrap a JPEG buffer inside a valid single-page PDF document (offline, zero deps).
 */
function wrapJpegAsPdf(jpegBuf, width, height) {
  const wPt = Math.max(72, Math.round(width * 0.75));
  const hPt = Math.max(72, Math.round(height * 0.75));
  const streamContent = `q ${wPt} 0 0 ${hPt} 0 0 cm /Im0 Do Q\n`;

  const header = Buffer.from('%PDF-1.4\n', 'ascii');
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };

  addObj(Buffer.from('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n', 'ascii'));
  addObj(Buffer.from('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n', 'ascii'));
  addObj(
    Buffer.from(
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`,
      'ascii'
    )
  );
  addObj(
    Buffer.concat([
      Buffer.from(
        `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBuf.length} >>\nstream\n`,
        'ascii'
      ),
      jpegBuf,
      Buffer.from('\nendstream\nendobj\n', 'ascii'),
    ])
  );
  addObj(
    Buffer.from(
      `5 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream\nendobj\n`,
      'ascii'
    )
  );

  const offsets = [];
  let cursor = header.length;
  const bodyChunks = [header];
  for (const obj of objects) {
    offsets.push(cursor);
    bodyChunks.push(obj);
    cursor += obj.length;
  }
  const xrefPos = cursor;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  bodyChunks.push(Buffer.from(xref, 'ascii'));
  return Buffer.concat(bodyChunks);
}

/**
 * Wrap a 256x256 PNG inside a valid Windows .ico container.
 */
function wrapPngAsIco(pngBuf, size = 256) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);

  const dir = Buffer.alloc(16);
  dir[0] = size >= 256 ? 0 : size;
  dir[1] = size >= 256 ? 0 : size;
  dir.writeUInt16LE(1, 4);
  dir.writeUInt16LE(32, 6);
  dir.writeUInt32LE(pngBuf.length, 8);
  dir.writeUInt32LE(22, 12);

  return Buffer.concat([header, dir, pngBuf]);
}

async function convertFileBatch({ files, format, quality = 82, maxWidth, targetKb, outputDir }) {
  if (!sharp) {
    throw new Error('Native sharp module unavailable. Run "npm run rebuild" first.');
  }
  const results = [];
  if (outputDir && !fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  for (const filePath of files) {
    const stat = fs.statSync(filePath);
    const baseName = path.basename(filePath, path.extname(filePath));
    const destDir = outputDir || path.dirname(filePath);
    const outPath = path.join(destDir, `${baseName}-converted.${format}`);

    let pipeline = sharp(filePath).rotate();
    if (maxWidth && Number(maxWidth) > 0) {
      pipeline = pipeline.resize({ width: Number(maxWidth), withoutEnlargement: true });
    }

    let outBuffer;
    if (format === 'png') {
      outBuffer = await pipeline.png({ compressionLevel: 9, palette: true }).toBuffer();
    } else if (format === 'ico') {
      const icoPng = await sharp(filePath).resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
      outBuffer = wrapPngAsIco(icoPng, 256);
    } else if (format === 'pdf') {
      const { data, info } = await pipeline.jpeg({ quality: Number(quality), mozjpeg: true }).toBuffer({ resolveWithObject: true });
      outBuffer = wrapJpegAsPdf(data, info.width, info.height);
    } else {
      // JPG with optional target-KB binary search
      if (targetKb && Number(targetKb) > 0) {
        const limitBytes = Number(targetKb) * 1024;
        let low = 20;
        let high = 95;
        let best = await pipeline.clone().jpeg({ quality: 50, mozjpeg: true }).toBuffer();
        for (let iter = 0; iter < 6; iter += 1) {
          const mid = Math.round((low + high) / 2);
          const candidate = await pipeline.clone().jpeg({ quality: mid, mozjpeg: true }).toBuffer();
          if (candidate.length <= limitBytes) {
            best = candidate;
            low = mid + 1;
          } else {
            high = mid - 1;
          }
        }
        outBuffer = best;
      } else {
        outBuffer = await pipeline.jpeg({ quality: Number(quality), mozjpeg: true }).toBuffer();
      }
    }

    fs.writeFileSync(outPath, outBuffer);
    results.push({
      sourcePath: filePath,
      outputPath: outPath,
      originalBytes: stat.size,
      convertedBytes: outBuffer.length,
      savedBytes: Math.max(0, stat.size - outBuffer.length),
    });
  }

  return results;
}

module.exports = { convertFileBatch, wrapJpegAsPdf, wrapPngAsIco };
