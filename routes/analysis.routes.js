'use strict';

const router             = require('express').Router();
const analysisController = require('../controllers/analysis.controller');
const { verifyToken }    = require('../middleware/auth.middleware');
const { apiLimiter }     = require('../middleware/rateLimit.middleware');

router.use(verifyToken);

// GET  /analyses                         → list user's analyses
router.get('/',                           analysisController.list);

// GET  /analyses/:id                     → get by analysis UUID
router.get('/:id',                        analysisController.getById);

// GET  /analyses/document/:documentId    → get by parent document UUID
router.get('/document/:documentId',       analysisController.getByDocumentId);

// POST /analyses                         → trigger re-analysis of a document
router.post('/', apiLimiter,              analysisController.create);

module.exports = router;
