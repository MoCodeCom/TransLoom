'use strict';

const { S3Client } = require('@aws-sdk/client-s3');
const env = require('./environment');

const s3Client = new S3Client({
  endpoint: `https://${env.spaces.endpoint}`,
  region: env.spaces.region,
  credentials: {
    accessKeyId: env.spaces.key,
    secretAccessKey: env.spaces.secret,
  },
  forcePathStyle: false,
});

module.exports = { s3Client };
