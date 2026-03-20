'use strict';

const { Document }        = require('../models/Document');
const { Analysis }        = require('../models/Analysis');
const { AnalysisAction }  = require('../models/AnalysisAction');
const { AnalysisKeyDate } = require('../models/AnalysisKeyDate');
const { AnalysisKeyInfo } = require('../models/AnalysisKeyInfo');
const { UsageLog }        = require('../models/UsageLog');
const storageService          = require('../services/storage.service');
const ocrService              = require('../services/ocr.service');
const claudeService           = require('../services/claude.service');
const notificationService     = require('../services/notification.service');
const { sendSuccess, sendError } = require('../utils/response.utils');

// ── Upload document ────────────────────────────────────────────────────────
const upload = async (req, res, next) => {
  try {
    if (!req.file) return sendError(res, 400, 'No file provided');

    const { source_language = 'auto', target_language = 'en' } = req.body;
    const userId = req.user.id;

    // 1. Upload raw file to DO Spaces
    const storageKey = await storageService.upload(req.file, userId);

    // 2. Create document record
    const document = await Document.create({
      user_id:       userId,
      original_name: req.file.originalname,
      mime_type:     req.file.mimetype,
      file_size:     req.file.size,
      file_path:     storageKey,
      status:        'processing',
      source_language,
      target_language,
    });

    // 3. Log usage
    await UsageLog.create({
      user_id:    userId,
      action:     'document_upload',
      metadata:   { document_id: document.id },
      ip_address: req.ip,
    });

    // 4. Increment docs_used_this_month on subscription (attached by checkQuota middleware)
    if (req.subscription) {
      await req.subscription.increment('docs_used_this_month');
    }

    // 5. Kick off async analysis pipeline (fire-and-forget)
    processDocument(document, req.file.buffer, source_language, target_language).catch(console.error);

    return sendSuccess(res, 201, 'Document uploaded – analysis in progress', {
      document_id: document.id,
    });
  } catch (err) { next(err); }
};

// ── Async analysis pipeline ────────────────────────────────────────────────
const processDocument = async (document, buffer, sourceLang, targetLang) => {
  let analysis;
  try {
    // 0. Validate the image is actually a document (images only, not PDFs)
    const validation = await claudeService.validateDocument(buffer, document.mime_type);
    if (!validation.valid) {
      // Use a sentinel prefix so the frontend can show a specific message
      const err = new Error(`NOT_A_DOCUMENT: ${validation.reason || 'The image does not appear to be an official document'}`);
      err.code = 'NOT_A_DOCUMENT';
      throw err;
    }

    // 1. Pre-process image for better OCR quality
    const preprocessed  = await ocrService.preprocess(buffer, document.mime_type);

    // 2. Extract raw text via Claude Vision
    const extractedText = await ocrService.extract(preprocessed, document.mime_type);

    // 3. Persist extracted text and mark document as processing
    await document.update({ extracted_text: extractedText, status: 'processing' });

    // 4. Create a pending Analysis record
    analysis = await Analysis.create({
      document_id: document.id,
      user_id:     document.user_id,
      status:      'processing',
    });

    // 5. Full structured analysis with Claude
    const result = await claudeService.analyseDocument(extractedText, sourceLang, targetLang);

    // 6. Update Document with detected type and mark done
    await document.update({ document_type: result.document_type, status: 'done' });

    // 7. Update Analysis record with all structured fields
    await analysis.update({
      status:          'done',
      ai_summary:      result.ai_summary,
      insight:         result.insight,
      contact_name:    result.contact.name,
      contact_phone:   result.contact.phone,
      contact_website: result.contact.website,
      input_tokens:    result.input_tokens,
      output_tokens:   result.output_tokens,
      model_used:      result.model_used,
    });

    // ── Notify user: document is ready ────────────────────────────────────
    notificationService.createNotification(document.user_id, {
      title: '✅ Document Analysed',
      body:  `"${document.original_name}" has been fully analysed. Open Documents or Calendar to review the results.`,
      type:  'document_ready',
      data:  { document_id: document.id, document_name: document.original_name },
    }).catch(() => {});

    // 8. Bulk-insert child records (actions, dates, key_info)
    if (result.actions?.length) {
      await AnalysisAction.bulkCreate(
        result.actions.map((a, i) => ({
          analysis_id: analysis.id,
          text:        a.text,
          priority:    a.priority || 'medium',
          sort_order:  a.sort_order ?? i,
        }))
      );
    }

    if (result.dates?.length) {
      await AnalysisKeyDate.bulkCreate(
        result.dates.map((d, i) => ({
          analysis_id: analysis.id,
          label:       d.label,
          value:       d.value,
          sort_order:  d.sort_order ?? i,
        }))
      );
    }

    if (result.key_info?.length) {
      await AnalysisKeyInfo.bulkCreate(
        result.key_info.map((k, i) => ({
          analysis_id: analysis.id,
          label:       k.label,
          value:       k.value,
          sort_order:  k.sort_order ?? i,
        }))
      );
    }

  } catch (err) {
    const isNotDocument = err.code === 'NOT_A_DOCUMENT';
    console.error(isNotDocument ? '[DOC VALIDATE]' : '[DOC PROCESS ERROR]', err.message);

    if (isNotDocument) {
      // ── "Not a Document" path: notify + hard-delete everything ─────────────

      // 1. Notify the user first (fire-and-forget)
      notificationService.createNotification(document.user_id, {
        title: '📷 Not a Document',
        body:  `The image you uploaded doesn't appear to be an official document. Please upload a photo of a letter, bill, or form.`,
        type:  'analysis_failed',
        data:  { is_not_document: true },
      }).catch(() => {});

      // 2. Delete any analysis record that may have been created before
      //    validation threw (shouldn't exist at this stage, but be defensive)
      if (analysis) {
        await AnalysisAction.destroy({ where: { analysis_id: analysis.id } }).catch(() => {});
        await AnalysisKeyDate.destroy({ where: { analysis_id: analysis.id } }).catch(() => {});
        await AnalysisKeyInfo.destroy({ where: { analysis_id: analysis.id } }).catch(() => {});
        await analysis.destroy().catch(() => {});
      }

      // 3. Remove the uploaded file from storage (DO Spaces / local disk)
      await storageService.remove(document.file_path).catch(() => {});

      // 4. Hard-delete the document record — leaves no trace in the DB
      await document.destroy().catch(() => {});

    } else {
      // ── Generic failure path: keep records, mark as failed ──────────────────

      await document.update({ status: 'failed' }).catch(() => {});

      if (analysis) {
        await analysis.update({ status: 'failed', error_message: err.message }).catch(() => {});
      }

      // Notify user about the generic failure
      notificationService.createNotification(document.user_id, {
        title: '⚠️ Analysis Failed',
        body:  `We couldn't analyse "${document.original_name}". Please try uploading a clearer image or a different file.`,
        type:  'analysis_failed',
        data:  { document_id: document.id, document_name: document.original_name },
      }).catch(() => {});
    }
  }
};

// ── List user documents ────────────────────────────────────────────────────
const list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { rows: documents, count } = await Document.findAndCountAll({
      where:  { user_id: req.user.id },
      order:  [['created_at', 'DESC']],
      limit:  parseInt(limit),
      offset,
    });

    return sendSuccess(res, 200, 'Documents retrieved', {
      documents,
      total: count,
      page:  parseInt(page),
      limit: parseInt(limit),
    });
  } catch (err) { next(err); }
};

// ── Get single document (with full analysis) ───────────────────────────────
const getOne = async (req, res, next) => {
  try {
    const document = await Document.findByPk(req.params.id, {
      include: [{
        model:   Analysis,
        as:      'analysis',
        include: [
          { model: AnalysisAction,  as: 'actions', order: [['sort_order', 'ASC']] },
          { model: AnalysisKeyDate, as: 'dates',   order: [['sort_order', 'ASC']] },
          { model: AnalysisKeyInfo, as: 'keyInfo', order: [['sort_order', 'ASC']] },
        ],
      }],
    });

    if (!document) return sendError(res, 404, 'Document not found');
    if (document.user_id !== req.user.id && req.user.role !== 'admin') {
      return sendError(res, 403, 'Forbidden');
    }

    return sendSuccess(res, 200, 'Document retrieved', document);
  } catch (err) { next(err); }
};

// ── Delete document ────────────────────────────────────────────────────────
const remove = async (req, res, next) => {
  try {
    const document = await Document.findByPk(req.params.id);
    if (!document) return sendError(res, 404, 'Document not found');
    if (document.user_id !== req.user.id && req.user.role !== 'admin') {
      return sendError(res, 403, 'Forbidden');
    }

    // 1. Cascade-delete all analysis child rows.
    //    Models use `constraints: false` (no DB-level FK), so we must do this
    //    manually: analysis → actions, key_dates, key_info → analysis itself.
    const analysis = await Analysis.findOne({ where: { document_id: document.id } });
    if (analysis) {
      await AnalysisAction.destroy({ where: { analysis_id: analysis.id } });
      await AnalysisKeyDate.destroy({ where: { analysis_id: analysis.id } });
      await AnalysisKeyInfo.destroy({ where: { analysis_id: analysis.id } });
      await analysis.destroy();
    }

    // 2. Remove file from storage (DO Spaces or local disk)
    await storageService.remove(document.file_path);

    // 3. Delete the document record itself
    await document.destroy();

    // 4. Log the deletion (non-critical — swallow errors)
    UsageLog.create({
      user_id:    req.user.id,
      action:     'document_delete',
      metadata:   { document_id: req.params.id },
      ip_address: req.ip,
    }).catch(() => {});

    return sendSuccess(res, 200, 'Document deleted');
  } catch (err) { next(err); }
};

module.exports = { upload, list, getOne, remove };
