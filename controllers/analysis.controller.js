'use strict';

const { Analysis }        = require('../models/Analysis');
const { AnalysisAction }  = require('../models/AnalysisAction');
const { AnalysisKeyDate } = require('../models/AnalysisKeyDate');
const { AnalysisKeyInfo } = require('../models/AnalysisKeyInfo');
const { Document }        = require('../models/Document');
const { UsageLog }        = require('../models/UsageLog');
const claudeService       = require('../services/claude.service');
const { sendSuccess, sendError } = require('../utils/response.utils');

// ── Default eager-load include for a complete analysis payload ─────────────
// NOTE: `separate: true` is required for every hasMany include when the parent
// query uses `limit`/`offset` (findAndCountAll).  Without it Sequelize 6 may
// emit `order` inside the JOIN clause which is invalid for MySQL, resulting in
// empty association arrays even when rows exist in the child tables.
const ANALYSIS_INCLUDE = [
  { model: AnalysisAction,  as: 'actions', separate: true, order: [['sort_order', 'ASC']] },
  { model: AnalysisKeyDate, as: 'dates',   separate: true, order: [['sort_order', 'ASC']] },
  { model: AnalysisKeyInfo, as: 'keyInfo', separate: true, order: [['sort_order', 'ASC']] },
];

// ── Get analysis by its own ID ─────────────────────────────────────────────
const getById = async (req, res, next) => {
  try {
    const analysis = await Analysis.findByPk(req.params.id, { include: ANALYSIS_INCLUDE });
    if (!analysis) return sendError(res, 404, 'Analysis not found');
    if (analysis.user_id !== req.user.id && req.user.role !== 'admin') {
      return sendError(res, 403, 'Forbidden');
    }
    return sendSuccess(res, 200, 'Analysis retrieved', analysis);
  } catch (err) { next(err); }
};

// ── Get analysis by document ID ────────────────────────────────────────────
const getByDocumentId = async (req, res, next) => {
  try {
    const analysis = await Analysis.findOne({
      where:   { document_id: req.params.documentId },
      include: ANALYSIS_INCLUDE,
    });
    if (!analysis) return sendError(res, 404, 'Analysis not found for this document');
    if (analysis.user_id !== req.user.id && req.user.role !== 'admin') {
      return sendError(res, 403, 'Forbidden');
    }
    return sendSuccess(res, 200, 'Analysis retrieved', analysis);
  } catch (err) { next(err); }
};

// ── List all analyses for the authenticated user ───────────────────────────
const list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { rows: analyses, count } = await Analysis.findAndCountAll({
      where:   { user_id: req.user.id },
      include: ANALYSIS_INCLUDE,
      order:   [['created_at', 'DESC']],
      limit:   parseInt(limit),
      offset,
    });

    return sendSuccess(res, 200, 'Analyses retrieved', {
      analyses,
      total: count,
      page:  parseInt(page),
      limit: parseInt(limit),
    });
  } catch (err) { next(err); }
};

// ── Trigger a re-analysis of an existing document ─────────────────────────
const create = async (req, res, next) => {
  try {
    const { document_id, target_language = 'en' } = req.body;
    if (!document_id) return sendError(res, 400, 'document_id is required');

    const document = await Document.findByPk(document_id);
    if (!document) return sendError(res, 404, 'Document not found');
    if (document.user_id !== req.user.id) return sendError(res, 403, 'Forbidden');
    if (!document.extracted_text) {
      return sendError(res, 422, 'Document has no extracted text to analyse');
    }

    const analysis = await Analysis.create({
      document_id,
      user_id: req.user.id,
      status:  'processing',
    });

    await UsageLog.create({
      user_id:    req.user.id,
      action:     'analysis_request',
      metadata:   { analysis_id: analysis.id },
      ip_address: req.ip,
    });

    // Fire-and-forget
    (async () => {
      try {
        const result = await claudeService.analyseDocument(
          document.extracted_text,
          document.source_language || 'auto',
          target_language,
        );

        await document.update({ document_type: result.document_type });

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
      } catch (e) {
        await analysis.update({ status: 'failed', error_message: e.message });
      }
    })();

    return sendSuccess(res, 202, 'Analysis started', { analysis_id: analysis.id });
  } catch (err) { next(err); }
};

module.exports = { getById, getByDocumentId, list, create };
