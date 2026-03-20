'use strict';

const twilio = require('twilio');
const env    = require('../config/environment');

const client = twilio(env.twilio.accountSid, env.twilio.authToken);

/**
 * Send an OTP via Twilio Verify.
 * @param {string} phoneNumber  E.164 format e.g. +1234567890
 * @returns {Promise<object>} Twilio Verification object
 */
const sendOtp = async (phoneNumber) => {
  return client.verify.v2
    .services(env.twilio.verifySid)
    .verifications.create({ to: phoneNumber, channel: 'sms' });
};

/**
 * Verify an OTP code via Twilio Verify.
 * @param {string} phoneNumber  E.164 format
 * @param {string} code         6-digit code
 * @returns {Promise<object>} Twilio VerificationCheck object (status: 'approved' | 'pending')
 */
const verifyOtp = async (phoneNumber, code) => {
  return client.verify.v2
    .services(env.twilio.verifySid)
    .verificationChecks.create({ to: phoneNumber, code });
};

module.exports = { sendOtp, verifyOtp };
