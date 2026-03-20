'use strict';

// ── Import all models ──────────────────────────────────────────────────────────
const { User }                = require('./User');
const { Document }            = require('./Document');
const { Analysis }            = require('./Analysis');
const { AnalysisAction }      = require('./AnalysisAction');
const { AnalysisKeyDate }     = require('./AnalysisKeyDate');
const { AnalysisKeyInfo }     = require('./AnalysisKeyInfo');
const { Plan }                = require('./Plan');
const { Subscription }        = require('./Subscription');
const { BillingHistory }      = require('./BillingHistory');
const { PromoCode }           = require('./PromoCode');
const { PromoCodeRedemption } = require('./PromoCodeRedemption');
const { UserRating }          = require('./UserRating');
const { UserFeedback }        = require('./UserFeedback');
const { OtpCode }                   = require('./OtpCode');
const { RefreshToken }              = require('./RefreshToken');
const { UsageLog }                  = require('./UsageLog');
const { PushToken }                 = require('./PushToken');
const { Notification }              = require('./Notification');
const { NotificationPreference }    = require('./NotificationPreference');

// ══════════════════════════════════════════════════════════════════════════════
// ASSOCIATIONS  (constraints: false → no FK constraints in the DB)
// All referential integrity is enforced at the application layer only.
// ══════════════════════════════════════════════════════════════════════════════

const NO_FK = { constraints: false };

// ── User ↔ Documents ───────────────────────────────────────────────────────
User.hasMany(Document,   { foreignKey: 'user_id', as: 'documents',  onDelete: 'CASCADE', ...NO_FK });
Document.belongsTo(User, { foreignKey: 'user_id', as: 'user',                            ...NO_FK });

// ── Document ↔ Analysis (1-to-1) ──────────────────────────────────────────
Document.hasOne(Analysis,    { foreignKey: 'document_id', as: 'analysis', onDelete: 'CASCADE', ...NO_FK });
Analysis.belongsTo(Document, { foreignKey: 'document_id', as: 'document',                      ...NO_FK });

// ── User ↔ Analyses ────────────────────────────────────────────────────────
User.hasMany(Analysis,   { foreignKey: 'user_id', as: 'analyses', onDelete: 'CASCADE', ...NO_FK });
Analysis.belongsTo(User, { foreignKey: 'user_id', as: 'user',                          ...NO_FK });

// ── Analysis ↔ AnalysisActions ─────────────────────────────────────────────
Analysis.hasMany(AnalysisAction,   { foreignKey: 'analysis_id', as: 'actions',  onDelete: 'CASCADE', ...NO_FK });
AnalysisAction.belongsTo(Analysis, { foreignKey: 'analysis_id', as: 'analysis',                      ...NO_FK });

// ── Analysis ↔ AnalysisKeyDates ────────────────────────────────────────────
Analysis.hasMany(AnalysisKeyDate,   { foreignKey: 'analysis_id', as: 'dates',   onDelete: 'CASCADE', ...NO_FK });
AnalysisKeyDate.belongsTo(Analysis, { foreignKey: 'analysis_id', as: 'analysis',                     ...NO_FK });

// ── Analysis ↔ AnalysisKeyInfo ─────────────────────────────────────────────
Analysis.hasMany(AnalysisKeyInfo,   { foreignKey: 'analysis_id', as: 'keyInfo', onDelete: 'CASCADE', ...NO_FK });
AnalysisKeyInfo.belongsTo(Analysis, { foreignKey: 'analysis_id', as: 'analysis',                     ...NO_FK });

// ── Plan ↔ Subscriptions ───────────────────────────────────────────────────
Plan.hasMany(Subscription,    { foreignKey: 'plan_id', as: 'subscriptions', ...NO_FK });
Subscription.belongsTo(Plan,  { foreignKey: 'plan_id', as: 'plan',          ...NO_FK });

// ── User ↔ Subscription (1-to-1) ──────────────────────────────────────────
User.hasOne(Subscription,    { foreignKey: 'user_id', as: 'subscription', onDelete: 'CASCADE', ...NO_FK });
Subscription.belongsTo(User, { foreignKey: 'user_id', as: 'user',                              ...NO_FK });

// ── User ↔ BillingHistory ──────────────────────────────────────────────────
User.hasMany(BillingHistory,   { foreignKey: 'user_id', as: 'billingHistory', onDelete: 'CASCADE', ...NO_FK });
BillingHistory.belongsTo(User, { foreignKey: 'user_id', as: 'user',                                ...NO_FK });

// ── Subscription ↔ BillingHistory ─────────────────────────────────────────
Subscription.hasMany(BillingHistory,   { foreignKey: 'subscription_id', as: 'payments',     onDelete: 'SET NULL', ...NO_FK });
BillingHistory.belongsTo(Subscription, { foreignKey: 'subscription_id', as: 'subscription',                       ...NO_FK });

// ── Plan ↔ PromoCodes ──────────────────────────────────────────────────────
Plan.hasMany(PromoCode,   { foreignKey: 'plan_id', as: 'promoCodes', ...NO_FK });
PromoCode.belongsTo(Plan, { foreignKey: 'plan_id', as: 'plan',       ...NO_FK });

// ── PromoCode ↔ PromoCodeRedemptions ──────────────────────────────────────
PromoCode.hasMany(PromoCodeRedemption,   { foreignKey: 'promo_code_id', as: 'redemptions', onDelete: 'CASCADE', ...NO_FK });
PromoCodeRedemption.belongsTo(PromoCode, { foreignKey: 'promo_code_id', as: 'promoCode',                        ...NO_FK });

// ── User ↔ PromoCodeRedemptions ────────────────────────────────────────────
User.hasMany(PromoCodeRedemption,   { foreignKey: 'user_id', as: 'redemptions', onDelete: 'CASCADE', ...NO_FK });
PromoCodeRedemption.belongsTo(User, { foreignKey: 'user_id', as: 'user',                             ...NO_FK });

// ── User ↔ UserRating (1-to-1) ─────────────────────────────────────────────
User.hasOne(UserRating,    { foreignKey: 'user_id', as: 'rating',  onDelete: 'CASCADE', ...NO_FK });
UserRating.belongsTo(User, { foreignKey: 'user_id', as: 'user',                         ...NO_FK });

// ── User ↔ UserFeedback ────────────────────────────────────────────────────
User.hasMany(UserFeedback,   { foreignKey: 'user_id', as: 'feedback', onDelete: 'CASCADE', ...NO_FK });
UserFeedback.belongsTo(User, { foreignKey: 'user_id', as: 'user',                          ...NO_FK });

// ── User ↔ RefreshTokens ───────────────────────────────────────────────────
User.hasMany(RefreshToken,   { foreignKey: 'user_id', as: 'refreshTokens', onDelete: 'CASCADE', ...NO_FK });
RefreshToken.belongsTo(User, { foreignKey: 'user_id', as: 'user',                               ...NO_FK });

// ── User ↔ UsageLogs ───────────────────────────────────────────────────────
User.hasMany(UsageLog,   { foreignKey: 'user_id', as: 'usageLogs', onDelete: 'CASCADE', ...NO_FK });
UsageLog.belongsTo(User, { foreignKey: 'user_id', as: 'user',                           ...NO_FK });

// ── User ↔ PushTokens ──────────────────────────────────────────────────────
User.hasMany(PushToken,   { foreignKey: 'user_id', as: 'pushTokens', onDelete: 'CASCADE', ...NO_FK });
PushToken.belongsTo(User, { foreignKey: 'user_id', as: 'user',                            ...NO_FK });

// ── User ↔ Notifications ───────────────────────────────────────────────────
User.hasMany(Notification,   { foreignKey: 'user_id', as: 'notifications', onDelete: 'CASCADE', ...NO_FK });
Notification.belongsTo(User, { foreignKey: 'user_id', as: 'user',                               ...NO_FK });

// ── User ↔ NotificationPreference (1-to-1) ────────────────────────────────
User.hasOne(NotificationPreference,    { foreignKey: 'user_id', as: 'notificationPreference', onDelete: 'CASCADE', ...NO_FK });
NotificationPreference.belongsTo(User, { foreignKey: 'user_id', as: 'user',                                        ...NO_FK });

// ── Export all models ──────────────────────────────────────────────────────
module.exports = {
  User, Document, Analysis,
  AnalysisAction, AnalysisKeyDate, AnalysisKeyInfo,
  Plan, Subscription, BillingHistory,
  PromoCode, PromoCodeRedemption,
  UserRating, UserFeedback,
  OtpCode, RefreshToken, UsageLog,
  PushToken, Notification, NotificationPreference,
};
