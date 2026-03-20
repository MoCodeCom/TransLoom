'use strict';

const router = require('express').Router();
const documentController = require('../controllers/document.controller');
const { verifyToken }    = require('../middleware/auth.middleware');
const { checkQuota }     = require('../middleware/subscription.middleware');
const { uploadFile }     = require('../middleware/upload.middleware');
const { apiLimiter }     = require('../middleware/rateLimit.middleware');

// All document routes require authentication
router.use(verifyToken);

// POST /documents/upload
router.post('/upload', apiLimiter, checkQuota, uploadFile.single('file'), documentController.upload);

// GET  /documents
router.get('/', documentController.list);

// GET  /documents/:id
router.get('/:id', documentController.getOne);

// DELETE /documents/:id
router.delete('/:id', documentController.remove);

module.exports = router;
