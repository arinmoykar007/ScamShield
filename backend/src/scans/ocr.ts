import { record } from './providers';
import multer from 'multer';
import sharp from 'sharp';
import { fork } from 'node:child_process';
import { join } from 'node:path';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import {
  authenticated,
  limit,
  parseInput,
  Problem,
  requireThat,
  state,
  type Routes,
} from '../core';
import { log } from '../config';
import { language } from './engine';
import { liveUploadBytes } from '../../../frontend/src/features/scans/analysis';
import type { RequestHandler, Response } from 'express';
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: liveUploadBytes + 1, fields: 2, fieldSize: 32, parts: 4 },
}).single('file');
const body = z.strictObject({ language, consent: z.literal('true') });
const extracted = z.strictObject({
  text: z.string().max(5000),
  confidence: z.number().min(0).max(100),
  partial: z.boolean(),
  filtered: z.literal(true).optional(),
});
const workerFailure = z.object({
  failure: z.enum([
    'too_long',
    'models_missing',
    'initialization',
    'decode',
    'recognition',
    'resource',
  ]),
});
let busy = false;
let workerActive = false;
const slot: RequestHandler = (req, res, next) => {
  if (busy || workerActive) {
    log.info({ id: res.locals.id, outcome: 'busy' }, 'ocr');
    throw new Problem(429, 'ocr_busy');
  }
  busy = true;
  const timer = setTimeout(() => {
    log.warn({ id: res.locals.id, outcome: 'upload_timeout' }, 'ocr');
    req.destroy();
  }, 30000);
  res.once('close', () => {
    busy = false;
    clearTimeout(timer);
  });
  upload(req, res, (err) => {
    clearTimeout(timer);
    if (err) next(new Problem(err.code === 'LIMIT_FILE_SIZE' ? 413 : 422, 'invalid_upload'));
    else next();
  });
};
export function cancellation(res: Response) {
  const controller = new AbortController();
  res.once('close', () => controller.abort());
  if (res.destroyed) controller.abort();
  return controller.signal;
}
export function recognize(image: Buffer, language: string, signal: AbortSignal, id?: string) {
  return new Promise<z.infer<typeof extracted>>((resolve, reject) => {
    requireThat(!workerActive, 429, 'ocr_busy');
    requireThat(!signal.aborted, 503, 'ocr_failed');
    const start = Date.now();
    const child = fork(join(__dirname, 'ocr-worker.cjs'), [], {
      serialization: 'advanced',
      silent: true,
      execArgv: ['--max-old-space-size=256'],
      env: {
        SystemRoot: process.env.SystemRoot,
        TEMP: process.env.TEMP,
        TMP: process.env.TMP,
        PATH: process.env.PATH,
      },
    });
    // A disconnected request can close before its child has actually exited.
    workerActive = true;
    let finished = false;
    let response: unknown;
    const done = (output?: unknown) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      if (child.exitCode === null && child.signalCode === null) child.kill();
      response = output;
    };
    let failure = 'worker_exit';
    function stop(reason: string) {
      if (finished) return;
      failure = reason;
      done();
    }
    const abort = () => stop('cancelled');
    const timer = setTimeout(() => stop('timeout'), 20000);
    signal.addEventListener('abort', abort, { once: true });
    child.stdout?.resume();
    child.stderr?.resume();
    child.once('error', (error: NodeJS.ErrnoException) =>
      stop(['ENOMEM', 'EAGAIN'].includes(error.code ?? '') ? 'resource' : 'spawn'),
    );
    child.once('close', (_code, exitSignal) => {
      workerActive = false;
      if (!finished)
        stop(
          exitSignal === 'SIGKILL' || exitSignal === 'SIGABRT'
            ? 'resource_suspected'
            : 'worker_exit',
        );
      const result = extracted.safeParse(response);
      const elapsedMs = Date.now() - start;
      if (result.success) {
        const outcome = result.data.text
          ? 'extracted'
          : result.data.filtered
            ? 'low_confidence'
            : 'empty';
        record('ocr', 'operational', start);
        log.info({ id, outcome, elapsedMs }, 'ocr');
        resolve(result.data);
      } else {
        const known = workerFailure.safeParse(response);
        log.warn({ id, outcome: known.success ? known.data.failure : failure, elapsedMs }, 'ocr');
        const resource =
          failure === 'resource' ||
          failure === 'resource_suspected' ||
          (known.success && known.data.failure === 'resource');
        if (known.success && known.data.failure === 'too_long') {
          record('ocr', 'operational', start);
          reject(new Problem(422, 'ocr_too_long'));
          return;
        }
        record(
          'ocr',
          resource ? 'resource' : failure === 'timeout' ? 'timeout' : 'unavailable',
          start,
        );
        reject(
          new Problem(
            failure === 'timeout' ? 504 : 503,
            resource ? 'ocr_failed_resource' : 'ocr_failed',
          ),
        );
      }
    });
    child.once('message', done);
    if (signal.aborted) abort();
    else
      child.send({ image, language }, (err) => {
        if (err) stop('ipc');
      });
  });
}
function signature(key: string, owner: string, text: string, expiry: string) {
  return createHmac('sha256', key)
    .update(JSON.stringify(['ocr', owner, text, expiry]))
    .digest('hex');
}
export function reviewed(key: string, owner: string, text: string, id: string) {
  const [expiry, mac] = id.split('.');
  return (
    /^\d{13}\.[0-9a-f]{64}$/.test(id) &&
    Number(expiry) > Date.now() &&
    timingSafeEqual(Buffer.from(mac), Buffer.from(signature(key, owner, text, expiry)))
  );
}
export function ocrRoutes({ add, c }: Routes) {
  log.info({ enabled: c.ocrEnabled !== false }, 'ocr_configuration');
  add(
    'post',
    '/scans/ocr',
    'Extract text locally and review before scanning',
    body,
    authenticated,
    limit(5),
    // Reuse the existing manual review path without buffering uploads on small instances.
    (_req, res, next) => {
      if (c.ocrEnabled === false) {
        log.info({ id: res.locals.id, outcome: 'disabled' }, 'ocr');
        return res.json({ status: 'unavailable', reason: 'disabled' });
      }
      next();
    },
    slot,
    async (req, res) => {
      const { user } = state(req);
      const { language } = parseInput(body, req.body);
      const file = req.file;
      requireThat(file, 422, 'file_required');
      const image = file.buffer;
      requireThat(image.length <= liveUploadBytes, 413, 'invalid_upload');
      const png = image.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
      const jpeg = image.subarray(0, 3).toString('hex') === 'ffd8ff';
      requireThat(
        (png && file.mimetype === 'image/png') || (jpeg && file.mimetype === 'image/jpeg'),
        415,
        'unsupported_image',
      );
      const info = await sharp(image, { limitInputPixels: 8000000, failOn: 'warning' })
        .metadata()
        .catch((error: unknown) => {
          if (error instanceof Error && /pixel limit/i.test(error.message))
            throw new Problem(422, 'image_too_large');
          return null;
        });
      requireThat(info, 422, 'invalid_image');
      requireThat(
        info.width <= 5000 && info.height <= 5000 && info.width * info.height <= 8000000,
        422,
        'image_too_large',
      );
      requireThat(
        info.format === (png ? 'png' : 'jpeg') && (info.pages ?? 1) === 1,
        422,
        'invalid_image',
      );
      const output = await recognize(image, language, cancellation(res), res.locals.id);
      if (!output.text) {
        res.json({ status: 'unavailable', reason: output.filtered ? 'low_confidence' : 'empty' });
        return;
      }
      const expiry = String(Date.now() + 600000);
      res.json({
        status: output.partial || output.confidence < 70 ? 'partial' : 'complete',
        text: output.text,
        confidence: output.confidence,
        attachmentId: expiry + '.' + signature(c.key, user.id, output.text, expiry),
      });
    },
  );
}
