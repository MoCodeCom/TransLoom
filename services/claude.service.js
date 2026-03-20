'use strict';

const Anthropic = require('@anthropic-ai/sdk');
const env = require('../config/environment');

const client = new Anthropic({ apiKey: env.anthropic.apiKey });

// ── Valid document types (matches DB ENUM) ────────────────────────────────────
const VALID_DOC_TYPES = ['HMRC', 'Council Tax', 'NHS', 'DWP', 'Universal Credit', 'Legal', 'Utilities', 'Other'];

// ── Image mime types that support Claude Vision validation ────────────────────
const IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

/**
 * Validate that an image is actually an official document before running the
 * expensive full analysis pipeline.  Only called for image uploads (not PDFs).
 *
 * Returns { valid: true }  if the image looks like a real document.
 * Returns { valid: false, reason: string } if it does not.
 *
 * On any Claude error the function returns { valid: true } so genuine documents
 * are never incorrectly blocked due to a transient API failure.
 *
 * @param {Buffer} buffer
 * @param {string} mimeType   e.g. 'image/jpeg'
 * @returns {Promise<{ valid: boolean, reason?: string }>}
 */
const validateDocument = async (buffer, mimeType) => {
  // PDFs are almost always documents — skip the vision check
  if (!IMAGE_MIMES.has((mimeType || '').toLowerCase())) {
    return { valid: true };
  }

  try {
    const base64 = buffer.toString('base64');

    const message = await client.messages.create({
      model:      env.anthropic.model,
      max_tokens: 80,
      messages: [{
        role: 'user',
        content: [
          {
            type:   'image',
            source: { type: 'base64', media_type: mimeType, data: base64 },
          },
          {
            type: 'text',
            text:
              'Is this image a real official document such as a letter, bill, tax notice, government form, medical letter, bank statement, or legal notice?\n' +
              'Reply with ONLY a JSON object — no other text:\n' +
              '{"is_document": true, "reason": "brief reason"}\n' +
              'or\n' +
              '{"is_document": false, "reason": "brief reason e.g. selfie, food photo, blank page"}',
          },
        ],
      }],
    });

    const raw = message.content[0]?.text || '{}';
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Claude returned unexpected text — fail open so real docs aren't blocked
      return { valid: true };
    }

    if (parsed.is_document === false) {
      return { valid: false, reason: parsed.reason || 'Not a recognised document' };
    }

    return { valid: true };
  } catch (err) {
    // Network / API error — fail open
    console.warn('[VALIDATE DOC] Skipping validation due to error:', err.message);
    return { valid: true };
  }
};

/**
 * Full document analysis — OCR text → structured JSON result.
 * Returns everything needed to populate: analyses, analysis_actions,
 * analysis_key_dates, analysis_key_info, and document.document_type.
 *
 * @param {string} extractedText   Raw OCR text from the document
 * @param {string} sourceLang      ISO code or 'auto'
 * @param {string} targetLang      ISO code e.g. 'en'
 * @returns {Promise<AnalysisResult>}
 */
const analyseDocument = async (extractedText, sourceLang = 'auto', targetLang = 'en') => {
  const langInstruction = sourceLang === 'auto'
    ? 'Detect the language automatically.'
    : `The document is written in language code "${sourceLang}".`;

  const systemPrompt = `You are TransLoom, an expert AI assistant that helps people understand official documents.
Your job is to analyse a document, translate it, and return a structured JSON response.
${langInstruction}
Translate and explain everything in language code "${targetLang}".

You MUST return ONLY a valid JSON object — no markdown, no code fences, no extra text.

The JSON must follow this exact structure:
{
  "document_type": "<one of: HMRC | Council Tax | NHS | DWP | Universal Credit | Legal | Utilities | Other>",
  "source_language": "<detected ISO 639-1 code>",
  "ai_summary": "<full translated prose of the document — write it as if you are translating the letter naturally for the user>",
  "insight": "<2-4 sentences of expert advice: what this means for the user and what they should do>",
  "actions": [
    { "text": "<clear action the user must take>", "priority": "<critical|high|medium|low>", "sort_order": 0 }
  ],
  "dates": [
    { "label": "<date label in targetLang e.g. Payment Deadline>", "value": "<ALWAYS English date e.g. 31 January 2026 — never translate this>", "sort_order": 0 }
  ],
  "key_info": [
    { "label": "<info label e.g. Amount Owed>", "value": "<info value e.g. £1,240.00>", "sort_order": 0 }
  ],
  "contact": {
    "name": "<organisation or sender name>",
    "phone": "<phone number or empty string>",
    "website": "<website URL or empty string>"
  }
}

Rules:
- actions, dates, key_info must be arrays (can be empty []).
- contact fields must be strings (use "" if not found).
- document_type must exactly match one of the allowed values.
- ai_summary must be in "${targetLang}" language.
- insight must be in "${targetLang}" language.
- actions and key_info labels and values must be in "${targetLang}" language.
- dates "label" must be in "${targetLang}" language.
- dates "value" MUST ALWAYS be written in English (e.g. "31 January 2026", "April 2026", "13 April 2026") — never translate date values into another language. The app uses the value to display dates on a calendar.`;

  const message = await client.messages.create({
    model: env.anthropic.model,
    max_tokens: 8192,
    system: systemPrompt,
    messages: [{ role: 'user', content: extractedText }],
  });

  const raw = message.content[0]?.text || '{}';

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // Claude occasionally adds backticks — strip them and retry
    const cleaned = raw.replace(/```json|```/g, '').trim();
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error('[CLAUDE] Failed to parse JSON response:', raw.slice(0, 500));
      parsed = {};
    }
  }

  // ── Sanitise and apply defaults ───────────────────────────────────────────
  const documentType = VALID_DOC_TYPES.includes(parsed.document_type)
    ? parsed.document_type
    : 'Other';

  return {
    document_type:   documentType,
    source_language: parsed.source_language || sourceLang,
    ai_summary:      parsed.ai_summary      || '',
    insight:         parsed.insight         || '',
    actions:         Array.isArray(parsed.actions)  ? parsed.actions  : [],
    dates:           Array.isArray(parsed.dates)    ? parsed.dates    : [],
    key_info:        Array.isArray(parsed.key_info) ? parsed.key_info : [],
    contact: {
      name:    parsed.contact?.name    || '',
      phone:   parsed.contact?.phone   || '',
      website: parsed.contact?.website || '',
    },
    input_tokens:  message.usage?.input_tokens  || 0,
    output_tokens: message.usage?.output_tokens || 0,
    model_used:    message.model || env.anthropic.model,
  };
};

/**
 * OCR — extract text from an image buffer using Claude Vision.
 * @param {Buffer} buffer
 * @param {string} mimeType  'image/jpeg' | 'image/png' | 'image/webp'
 * @returns {Promise<string>}
 */
const extractTextFromImage = async (buffer, mimeType) => {
  const base64 = buffer.toString('base64');

  const message = await client.messages.create({
    model: env.anthropic.model,
    max_tokens: 4096,
    messages: [{
      role: 'user',
      content: [
        {
          type: 'image',
          source: { type: 'base64', media_type: mimeType, data: base64 },
        },
        {
          type: 'text',
          text: 'Extract all text from this document image exactly as it appears. Preserve paragraph breaks and structure. Return ONLY the extracted text — no commentary.',
        },
      ],
    }],
  });

  return message.content[0]?.text || '';
};

/**
 * Detect the language of a text snippet.
 * @param {string} text
 * @returns {Promise<string>} ISO 639-1 code e.g. 'ar'
 */
const detectLanguage = async (text) => {
  const snippet = text.slice(0, 500);
  const message = await client.messages.create({
    model: env.anthropic.model,
    max_tokens: 10,
    messages: [{
      role: 'user',
      content: `Detect the language of the following text and respond with ONLY the ISO 639-1 code (e.g. "ar", "en", "fr"):\n\n${snippet}`,
    }],
  });
  return (message.content[0]?.text || 'und').trim().toLowerCase();
};

module.exports = { validateDocument, analyseDocument, extractTextFromImage, detectLanguage };
