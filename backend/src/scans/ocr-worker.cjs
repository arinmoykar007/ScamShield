// Killable child isolates image decoding and WASM initialization.
const sharp = require('sharp');
const { createWorker } = require('tesseract.js');
process.once('message', async ({ image, language }) => {
  const lang = { en: 'eng', hi: 'hin', bn: 'ben' }[language];
  let worker;
  try {
    const data = require('@tesseract.js-data/' + lang);
    const clean = await sharp(image, { limitInputPixels: 8000000, failOn: 'warning' })
      .rotate()
      .flatten({ background: '#fff' })
      .grayscale()
      .png()
      .toBuffer();
    worker = await createWorker(lang, 1, {
      langPath: data.langPath,
      gzip: true,
      cacheMethod: 'none',
      errorHandler: () => process.exit(1),
    });
    const {
      data: { text, confidence },
    } = await worker.recognize(clean);
    process.send({ text: text.trim().slice(0, 5000), confidence, partial: text.length > 5000 });
  } catch {
    process.send(null);
  } finally {
    await worker?.terminate();
  }
});
