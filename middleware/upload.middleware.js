'use strict';

const multer = require('multer');
const path   = require('path');
const { sendError } = require('../utils/response.utils');

const ALLOWED_TYPES = [
  'image/jpeg', 'image/png', 'image/webp', 'image/tiff',
  'application/pdf',
];

const MAX_SIZE_MB = 20;

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${file.mimetype}`), false);
  }
};

const uploadFile = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024 },
});

// Multer error handler (attach after route handler)
const handleUploadError = (err, _req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 400, `File too large. Maximum size is ${MAX_SIZE_MB}MB.`);
    }
    return sendError(res, 400, err.message);
  }
  if (err) {
    return sendError(res, 400, err.message);
  }
  next();
};

module.exports = { uploadFile, handleUploadError };
