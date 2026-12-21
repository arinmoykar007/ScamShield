/* global __dirname */
// Killable child isolates image decoding and WASM initialization.

const {
  copyFileSync,
  mkdirSync,
  existsSync,
  accessSync,
  constants,
  readFileSync,
} = require('node:fs');
const { join } = require('node:path');

// Build packs the models alongside the worker. Development can run before a build.
const codes = ['eng', 'hin', 'ben'];
const langPath = join(
  __dirname,
  existsSync(join(__dirname, '../../package.json'))
    ? '../../dist/ocr-models'
    : '../../../ocr-models',
);
function checkModels() {
  for (const code of codes) accessSync(join(langPath, code + '.traineddata.gz'), constants.R_OK);
}
if (process.argv[2] === '--pack') {
  mkdirSync(langPath, { recursive: true });
  for (const code of codes) {
    const name = code + '.traineddata.gz';
    copyFileSync(
      join(require('@tesseract.js-data/' + code).langPath, '..', '4.0.0_best_int', name),
      join(langPath, name),
    );
  }
  checkModels();
  for (const code of codes) {
    const bytes = require('node:zlib').gunzipSync(
      readFileSync(join(langPath, code + '.traineddata.gz')),
    );
    if (!bytes.length) throw Error('Empty OCR model');
  }
  process.stdout.write('OCR models verified: eng hin ben\n');
  process.exit(0);
}
process.once('message', async ({ image, language }) => {
  const lang = { en: 'eng', hi: 'hin', bn: 'ben' }[language];
  let worker;
  let stage = 'models_missing';
  let sent = false;
  function fail(error) {
    if (sent) return;
    sent = true;
    const resource = ['ENOMEM', 'EAGAIN', 'ERR_WORKER_OUT_OF_MEMORY'].includes(error?.code);
    process.send({ failure: resource ? 'resource' : stage });
  }
  try {
    checkModels();
    stage = 'initialization';
    const sharp = require('sharp');
    const { createWorker } = require('tesseract.js');
    sharp.cache(false);
    sharp.concurrency(1);
    if (!codes.includes(lang)) throw Error('Invalid language');
    const models = [lang, ...codes.filter((code) => code !== lang)];
    stage = 'decode';
    const source = sharp(image, { limitInputPixels: 8000000, failOn: 'warning' })
      .rotate()
      .toColourspace('srgb');
    const meta = await source.metadata();
    const { width, height } = meta.autoOrient ?? meta;
    const tall = height > 1800 && height > width * 1.8;
    // Preserve more vertical resolution within the existing 3.24 MP working budget.
    // Small Indic glyphs benefit from a modest enlargement before recognition.
    const enlarge = Math.max(width, height) < (lang === 'eng' ? 950 : 1300);
    const side = enlarge
      ? Math.min(1800, Math.ceil(Math.max(width, height) * (lang === 'eng' ? 1.6 : 1.25)))
      : 1800;
    source.resize(tall ? 1200 : side, tall ? 2700 : side, {
      fit: 'inside',
      withoutEnlargement: !enlarge,
    });
    // Preserve light text on transparent backgrounds without decoding twice.
    let background = '#fff';
    let pixels = source;
    if (meta.hasAlpha) {
      const { data, info } = await source.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      let transparent = false;
      let dark = false;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] === 0) transparent = true;
        else if (data[i] + data[i + 1] + data[i + 2] < 3 * 200) {
          dark = true;
          break;
        }
      }
      if (transparent && !dark) background = '#000';
      pixels = sharp(data, {
        raw: { width: info.width, height: info.height, channels: info.channels },
      });
    }
    const { data: gray, info } = await pixels
      .flatten({ background })
      .grayscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    // Stretch muted foregrounds without amplifying nearly blank noise.
    const levels = new Uint32Array(256);
    for (const value of gray) levels[value]++;
    let low = 0,
      high = 255,
      lower = 0,
      upper = 0;
    while (low < 255 && lower + levels[low] < gray.length * 0.005) lower += levels[low++];
    while (high > 0 && upper + levels[high] < gray.length * 0.005) upper += levels[high--];
    if (high - low >= 28 && high - low < 170)
      for (let i = 0; i < gray.length; i++)
        gray[i] = Math.max(0, Math.min(255, Math.round(((gray[i] - low) * 255) / (high - low))));
    let darkSamples = 0;
    for (let i = 0; i < gray.length; i += 31) if (gray[i] < 100) darkSamples++;
    if (darkSamples * 31 > gray.length * 0.6) {
      for (let i = 0; i < gray.length; i++) gray[i] = 255 - gray[i];
    }
    // Inverted light frames can touch text and defeat both gap detection
    // and recognition. Clear only near-solid dark strips at the outer edges.
    const clearBorder = (length, span, step, stride) => {
      for (const direction of [1, -1]) {
        for (let n = 0; n < Math.floor(length / 10); n++) {
          const start = (direction === 1 ? n : length - 1 - n) * step;
          let ink = 0;
          for (let k = 0; k < span; k++) if (gray[start + k * stride] < 55) ink++;
          if (ink < span * 0.97) break;
          for (let k = 0; k < span; k++) gray[start + k * stride] = 255;
        }
      }
    };
    clearBorder(info.height, info.width, info.width, 1);
    clearBorder(info.width, info.height, 1, info.width);
    // Split only at a clear inter-line gap. Disjoint bands preserve repeated
    // lines and reading order without clipping or duplicating overlap text.
    const ends = [info.height];
    if (tall || (info.height > 1450 && info.height > info.width)) {
      const middle = Math.floor(info.height / 2);
      for (let d = 0; d < info.height / 8 && ends.length === 1; d++) {
        for (const y of [middle - d, middle + d]) {
          if (gray.subarray((y - 2) * info.width, (y + 2) * info.width).every((v) => v >= 210)) {
            ends.unshift(y);
            break;
          }
        }
      }
    }
    stage = 'initialization';
    worker = await createWorker(models, 1, {
      langPath,
      gzip: true,
      cacheMethod: 'none',
      errorHandler: fail,
    });
    stage = 'recognition';
    let top = 0;
    const parts = [];
    let confidence = 100;
    for (const bottom of ends) {
      const band = sharp(gray.subarray(top * info.width, bottom * info.width), {
        raw: { width: info.width, height: bottom - top, channels: 1 },
      });
      // Give the first and last baselines of each segment a white margin.
      if (ends.length > 1)
        band.extend({ top: 24, bottom: 24, left: 16, right: 16, background: 'white' });
      const clean = await band.png().toBuffer();
      const { data } = await worker.recognize(clean);
      if (data.text.trim()) {
        parts.push(data.text.trim());
        confidence = Math.min(confidence, data.confidence);
      }
      top = bottom;
    }
    const text = parts.join('\n');
    if (!text) confidence = 0;
    // Borders on blank cards can yield isolated, low-confidence glyphs.
    const cleanText = confidence < 50 && !/\p{L}\p{M}*\p{L}/u.test(text) ? '' : text.trim();
    if (cleanText.length > 5000) {
      sent = true;
      process.send({ failure: 'too_long' });
      return;
    }
    if (!sent)
      process.send({
        text: cleanText,
        confidence,
        partial: false,
        ...(text.trim() && !cleanText ? { filtered: true } : {}),
      });
  } catch (error) {
    fail(error);
  } finally {
    await worker?.terminate();
  }
});
