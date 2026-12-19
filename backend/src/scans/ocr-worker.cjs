/* global __dirname */
// Killable child isolates image decoding and WASM initialization.
const sharp = require('sharp');
const { createWorker } = require('tesseract.js');
const { copyFileSync, mkdirSync, existsSync } = require('node:fs');
const { join } = require('node:path');
sharp.cache(false);
sharp.concurrency(1);
// Build packs the models alongside the worker. Development can run before a build.
const codes = ['eng', 'hin', 'ben'];
const langPath = join(
  __dirname,
  existsSync(join(__dirname, '../../package.json'))
    ? '../../dist/ocr-models'
    : '../../../ocr-models',
);
if (process.argv[2] === '--pack') {
  mkdirSync(langPath, { recursive: true });
  for (const code of codes) {
    const name = code + '.traineddata.gz';
    copyFileSync(
      join(require('@tesseract.js-data/' + code).langPath, '..', '4.0.0_best_int', name),
      join(langPath, name),
    );
  }
  process.exit(0);
}
process.once('message', async ({ image, language }) => {
  const lang = { en: 'eng', hi: 'hin', bn: 'ben' }[language];
  let worker;
  try {
    if (!codes.includes(lang)) throw Error('Invalid language');
    const models = [lang, ...codes.filter((code) => code !== lang)];
    const clean = await sharp(image, { limitInputPixels: 8000000, failOn: 'warning' })
      .rotate()
      .resize(1800, 1800, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#fff' })
      .grayscale()
      .png()
      .toBuffer();
    worker = await createWorker(models, 1, {
      langPath,
      gzip: true,
      cacheMethod: 'none',
      errorHandler: () => process.exit(1),
    });
    const {
      data: { text, confidence },
    } = await worker.recognize(clean);
    // Borders on blank cards can yield isolated, low-confidence glyphs.
    const cleanText = confidence < 50 && !/\p{L}\p{M}*\p{L}/u.test(text) ? '' : text.trim();
    const transcript = cleanText.slice(0, 5000).replace(/[\uD800-\uDBFF]$/, '');
    process.send({ text: transcript, confidence, partial: cleanText.length > transcript.length });
  } catch {
    process.send(null);
  } finally {
    await worker?.terminate();
  }
});
