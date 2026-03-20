'use strict';

const express = require('express');
const cors    = require('cors');
const path    = require('path');
const { connectDB } = require('./config/database');

// ── Load ALL models + set up associations before syncing ───────────────────
require('./models/index');

// ── Route imports ──────────────────────────────────────────────────────────
const authRoutes         = require('./routes/auth.routes');
const documentRoutes     = require('./routes/document.routes');
const analysisRoutes     = require('./routes/analysis.routes');
const subscriptionRoutes = require('./routes/subscription.routes');
const userRoutes         = require('./routes/user.routes');
const adminRoutes        = require('./routes/admin.routes');
const planRoutes         = require('./routes/plan.routes');
const feedbackRoutes         = require('./routes/feedback.routes');
const notificationRoutes     = require('./routes/notification.routes');

const { sendError } = require('./utils/response.utils');
const env = require('./config/environment');

const app = express();

// ── Global Middleware ──────────────────────────────────────────────────────
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── Local uploads (dev only – production uses DO Spaces) ───────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ─────────────────────────────────────────────────────────────────
const API = '/apis_mobile';

app.use(`${API}/auth`,          authRoutes);
app.use(`${API}/documents`,     documentRoutes);
app.use(`${API}/analyses`,      analysisRoutes);
app.use(`${API}/subscriptions`, subscriptionRoutes);
app.use(`${API}/users`,         userRoutes);
app.use(`${API}/admin`,         adminRoutes);
app.use(`${API}/plans`,         planRoutes);
app.use(`${API}/feedback`,       feedbackRoutes);
app.use(`${API}/notifications`,  notificationRoutes);

// ── Health Check ───────────────────────────────────────────────────────────
app.get('/health',             (_req, res) => res.json({ status: 'ok', version: '2.0.0' }));
app.get(`${API}/health`,       (_req, res) => res.json({ status: 'ok', version: '2.0.0' }));

// ── 404 Handler ────────────────────────────────────────────────────────────
app.use((_req, res) => sendError(res, 404, 'Route not found'));

// ── Global Error Handler ───────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err);
  sendError(res, err.status || 500, err.message || 'Internal server error');
});

// ── Bootstrap ──────────────────────────────────────────────────────────────
const start = async () => {
  await connectDB();
  app.listen(env.port, () => {
    console.log(`[SERVER] TransLoom API v2 running on port ${env.port} (${env.nodeEnv})`);
  });
};

start().catch((err) => {
  console.error('[FATAL]', err);
  process.exit(1);
});
