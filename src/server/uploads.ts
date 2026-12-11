import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Request, Response } from 'express';
import multer from 'multer';

export const UPLOAD_ROOT = path.resolve(process.cwd(), 'public', 'uploads');

if (!fs.existsSync(UPLOAD_ROOT)) {
  fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
}

const IMAGE_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const INQUIRY_MIME_EXT: Record<string, string> = {
  ...IMAGE_MIME_EXT,
  'application/pdf': '.pdf',
  'text/plain': '.txt',
};

const mediaStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_ROOT),
  filename: (_req, file, cb) => {
    const ext = IMAGE_MIME_EXT[file.mimetype] || '.bin';
    cb(null, `media_${crypto.randomUUID()}${ext}`);
  },
});

const inquiryStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_ROOT),
  filename: (_req, file, cb) => {
    const ext = INQUIRY_MIME_EXT[file.mimetype] || '.bin';
    cb(null, `inquiry_${crypto.randomUUID()}${ext}`);
  },
});

export const mediaUploadMiddleware = multer({
  storage: mediaStorage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!IMAGE_MIME_EXT[file.mimetype]) {
      cb(new Error('Only PNG, JPG, WEBP, and GIF image uploads are permitted.'));
      return;
    }
    cb(null, true);
  },
}).single('file');

export const inquiryUploadMiddleware = multer({
  storage: inquiryStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!INQUIRY_MIME_EXT[file.mimetype]) {
      cb(new Error('Allowed attachments: PDF, PNG, JPG, WEBP, GIF, or TXT (max 5MB).'));
      return;
    }
    cb(null, true);
  },
}).single('attachment');

export function handleUploadResult(req: Request, res: Response) {
  if (!req.file) {
    res.status(400).json({ error: 'No file received.' });
    return;
  }

  const safeOriginal = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  res.status(201).json({
    filename: req.file.filename,
    originalName: safeOriginal,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
    url: `/uploads/${req.file.filename}`,
  });
}

export function deleteUploadedFile(req: Request, res: Response) {
  const filename = typeof req.params.filename === 'string' ? req.params.filename : '';
  if (!/^[a-zA-Z0-9_.\-]+$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }

  const resolved = path.resolve(UPLOAD_ROOT, filename);
  if (!resolved.startsWith(UPLOAD_ROOT + path.sep)) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }

  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
  res.json({ deleted: true, filename });
}
