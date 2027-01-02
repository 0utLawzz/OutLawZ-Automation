import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { Request, Response } from 'express';
import multer from 'multer';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

const IMAGE_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif',
};
const INQUIRY_MIME_EXT = { ...IMAGE_MIME_EXT, 'application/pdf': '.pdf', 'text/plain': '.txt' };
const mimeByExtension = Object.fromEntries(Object.entries(INQUIRY_MIME_EXT).map(([mime, ext]) => [ext, mime]));
const safeName = /^(media|inquiry)_[0-9a-f-]{36}\.(jpg|png|webp|gif|pdf|txt)$/i;
const isHosted = () => process.env.VERCEL === '1';
const usesFirebase = () => isHosted() || process.env.UPLOAD_STORAGE === 'firebase';
const localRoot = () => path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), 'data', 'uploads'));

function storageBucket() {
  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!json) throw new Error('Persistent storage is not configured.');
  const app = getApps().find((candidate) => candidate.name === 'outlawz-storage') ||
    initializeApp({ credential: cert(JSON.parse(json)), projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket }, 'outlawz-storage');
  return getStorage(app).bucket();
}

async function save(name: string, bytes: Buffer, mime: string) {
  if (usesFirebase()) {
    // No public ACLs and no guest-accessible Firebase download tokens.
    await storageBucket().file('outlawz-uploads/' + name).save(bytes, {
      resumable: false, metadata: { contentType: mime, cacheControl: 'private, no-store' },
    });
  } else {
    const dir = localRoot();
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, name), bytes, { flag: 'wx' });
  }
}

async function read(name: string): Promise<Buffer> {
  if (usesFirebase()) {
    const [bytes] = await storageBucket().file('outlawz-uploads/' + name).download();
    return bytes;
  }
  try {
    return await fs.readFile(path.join(localRoot(), name));
  } catch (e: any) {
    if (e?.code !== 'ENOENT') throw e;
    // Existing local files are readable without relocation; new writes stay outside public/.
    return fs.readFile(path.join(process.cwd(), 'public', 'uploads', name));
  }
}

function createUpload(kind: 'media' | 'inquiry') {
  const accepted: Record<string, string> = kind === 'media' ? IMAGE_MIME_EXT : INQUIRY_MIME_EXT;
  return (req: Request, res: Response, next: (err?: any) => void) => multer({
    storage: multer.memoryStorage(),
    // Vercel allows 4.5 MB total including form encoding.
    limits: { fileSize: (isHosted() ? 4 : kind === 'media' ? 8 : 5) * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (!accepted[file.mimetype]) return cb(new Error('Unsupported file type.'));
      cb(null, true);
    },
  }).single(kind === 'media' ? 'file' : 'attachment')(req, res, next);
}

export const mediaUploadMiddleware = createUpload('media');
export const inquiryUploadMiddleware = createUpload('inquiry');

export async function handleUploadResult(req: Request, res: Response) {
  const file = req.file;
  if (!file) { res.status(400).json({ error: 'No file received.' }); return; }
  const kind = req.path === '/api/uploads/inquiry' ? 'inquiry' : 'media';
  const ext = (kind === 'media' ? IMAGE_MIME_EXT : INQUIRY_MIME_EXT as Record<string, string>)[file.mimetype];
  if (!ext) { res.status(400).json({ error: 'Unsupported file type.' }); return; }
  const filename = kind + '_' + crypto.randomUUID() + ext;
  try {
    await save(filename, file.buffer, file.mimetype);
    const safeOriginal = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
    res.status(201).json({ filename, originalName: safeOriginal, mimeType: file.mimetype,
      sizeBytes: file.size, url: kind === 'media' ? '/uploads/' + filename : '/api/admin/inquiries/file/' + filename });
  } catch {
    res.status(503).json({ error: 'File storage is unavailable. Please try again or submit without the attachment.' });
  }
}

function readFilename(req: Request, kind: 'media' | 'inquiry'): string | null {
  const name = typeof req.params.filename === 'string' ? req.params.filename : '';
  return safeName.test(name) && name.startsWith(kind + '_') ? name : null;
}

async function sendFile(req: Request, res: Response, kind: 'media' | 'inquiry') {
  const name = readFilename(req, kind);
  if (!name) { res.status(404).json({ error: 'File not found.' }); return; }
  try {
    const bytes = await read(name);
    res.set('X-Content-Type-Options', 'nosniff');
    if (kind === 'inquiry') {
      res.set('Cache-Control', 'private, no-store');
      res.attachment(name);
    } else {
      res.set('Cache-Control', 'public, max-age=3600');
      res.type(mimeByExtension[path.extname(name)] || 'application/octet-stream');
    }
    res.send(bytes);
  } catch (e: any) {
    res.status(e?.code === 'ENOENT' || e?.code === 404 ? 404 : 503).json({ error: 'File unavailable.' });
  }
}
export const servePublicMedia = (req: Request, res: Response) => sendFile(req, res, 'media');
export const downloadInquiryAttachment = (req: Request, res: Response) => sendFile(req, res, 'inquiry');

export async function deleteUploadedFile(req: Request, res: Response) {
  const filename = readFilename(req, 'media');
  if (!filename) { res.status(400).json({ error: 'Invalid media filename.' }); return; }
  try {
    if (usesFirebase()) {
      await storageBucket().file('outlawz-uploads/' + filename).delete({ ignoreNotFound: true });
    } else {
      try { await fs.unlink(path.join(localRoot(), filename)); }
      catch (e: any) { if (e?.code !== 'ENOENT') throw e; }
    }
    res.json({ deleted: true, filename });
  } catch {
    res.status(503).json({ error: 'Media storage unavailable.' });
  }
}
