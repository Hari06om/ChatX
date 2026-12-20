import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import ApiError from '../utils/ApiError.js';

export const UPLOAD_DIR = path.resolve('uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const FILE_TYPES = [
  ...IMAGE_TYPES,
  'application/pdf',
  'text/plain',
  'application/zip',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'audio/mpeg',
  'video/mp4',
];

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`);
  },
});

const make = (types, maxMb) =>
  multer({
    storage,
    limits: { fileSize: maxMb * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) =>
      types.includes(file.mimetype) ? cb(null, true) : cb(new ApiError(400, `Unsupported file type: ${file.mimetype}`)),
  });

export const avatarUpload = make(IMAGE_TYPES, 5);
export const attachmentUpload = make(FILE_TYPES, 10);
export const isImage = (mime) => IMAGE_TYPES.includes(mime);
