'use strict';

const sharp = require('sharp');

/**
 * Pre-process an image buffer for better OCR accuracy.
 * - Converts to grayscale
 * - Normalises & sharpens
 * @param {Buffer} buffer
 * @param {string} mimeType
 * @returns {Promise<Buffer>}
 */
const preprocess = async (buffer, mimeType) => {
  if (mimeType === 'application/pdf') return buffer; // PDF handled directly

  const processed = await sharp(buffer)
    .grayscale()
    .normalise()
    .sharpen()
    .toBuffer();

  return processed;
};

/**
 * Extract text from an image or PDF buffer.
 *
 * - Images  → Claude Vision (base64 image block)
 * - PDFs    → Claude native PDF document block (no conversion required)
 *
 * @param {Buffer} buffer
 * @param {string} mimeType
 * @returns {Promise<string>}
 */
const extract = async (buffer, mimeType) => {
  const Anthropic = require('@anthropic-ai/sdk');
  const env       = require('../config/environment');
  const client    = new Anthropic({ apiKey: env.anthropic.apiKey });

  const base64 = buffer.toString('base64');

  let contentBlock;

  if (mimeType === 'application/pdf') {
    // ── Native PDF extraction ────────────────────────────────────────────
    // Anthropic's API accepts PDF files directly as a 'document' content
    // block – no conversion to images required.
    contentBlock = {
      type: 'document',
      source: {
        type:       'base64',
        media_type: 'application/pdf',
        data:       base64,
      },
    };
  } else {
    // ── Image OCR via Claude Vision ──────────────────────────────────────
    contentBlock = {
      type: 'image',
      source: {
        type:       'base64',
        media_type: mimeType, // 'image/jpeg' | 'image/png' | etc.
        data:       base64,
      },
    };
  }

  const message = await client.messages.create({
    model:      env.anthropic.model,
    max_tokens: 4096,
    messages: [{
      role:    'user',
      content: [
        contentBlock,
        {
          type: 'text',
          text: 'Extract all text from this document. Return ONLY the extracted text, preserving the original structure as closely as possible.',
        },
      ],
    }],
  });

  return message.content[0]?.text || '';
};

module.exports = { preprocess, extract };
