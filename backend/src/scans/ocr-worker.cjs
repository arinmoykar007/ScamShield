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
      .resize(1800, 1800, { fit: 'inside', withoutEnlargement: true })
      .toColourspace('srgb');
    // Preserve light text on transparent backgrounds without decoding twice.
    let background = '#fff';
    let pixels = source;
    if ((await source.metadata()).hasAlpha) {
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
    const clean = await pixels.flatten({ background }).grayscale().png().toBuffer();
    stage = 'initialization';
    worker = await createWorker(models, 1, {
      langPath,
      gzip: true,
      cacheMethod: 'none',
      errorHandler: fail,
    });
    stage = 'recognition';
    const {
      data: { text, confidence },
    } = await worker.recognize(clean);
    // Borders on blank cards can yield isolated, low-confidence glyphs.
    const cleanText = confidence < 50 && !/\p{L}\p{M}*\p{L}/u.test(text) ? '' : text.trim();
    const transcript = cleanText.slice(0, 5000).replace(/[\uD800-\uDBFF]$/, '');
    if (!sent)
      process.send({
        text: transcript,
        confidence,
        partial: cleanText.length > transcript.length,
        ...(text.trim() && !transcript ? { filtered: true } : {}),
      });
  } catch (error) {
    fail(error);
  } finally {
    await worker?.terminate();
  }
});
