-- ═══════════════════════════════════════════════════════════════════════════
-- TransLoom — Full Database Schema
-- Database : transloomdb  (matches DB_NAME in .env)
-- Engine   : InnoDB  |  Charset: utf8mb4 / utf8mb4_unicode_ci
-- Note     : NO foreign-key constraints — all referential integrity is
--            enforced at the application layer (Sequelize constraints:false)
-- Tables   : 18 (17 from DDL + usage_logs required by backend)
-- Generated: 2026-03-16
-- ═══════════════════════════════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS `transloomdb`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `transloomdb`;

SET FOREIGN_KEY_CHECKS = 0;

-- ─────────────────────────────────────────────────────────────────────────────
-- 01. users
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id`                CHAR(36)         NOT NULL,

  -- Auth
  `firstname`         VARCHAR(100)     NOT NULL,
  `lastname`          VARCHAR(100)     NOT NULL,
  `name`              VARCHAR(255)     NOT NULL,
  `email`             VARCHAR(255)     NOT NULL,
  `phone`             VARCHAR(30)      NOT NULL,
  `password_hash`     VARCHAR(255)     DEFAULT NULL              COMMENT 'bcrypt hashed',
  `role`              ENUM('user','admin') NOT NULL DEFAULT 'user',
  `is_verified`       TINYINT(1)       NOT NULL DEFAULT 0,

  -- App preferences
  `language`          VARCHAR(5)       NOT NULL DEFAULT 'en'     COMMENT 'ISO 639-1: en|ar|ku|ur|fa|tr|bn|pl|ro',
  `expo_push_token`   VARCHAR(255)     DEFAULT NULL,

  -- Consents
  `terms_accepted`    TINYINT(1)       NOT NULL DEFAULT 0,
  `privacy_accepted`  TINYINT(1)       NOT NULL DEFAULT 0,
  `marketing_consent` TINYINT(1)       NOT NULL DEFAULT 0,

  -- Optional personal / address profile
  `address_line_1`    VARCHAR(255)     DEFAULT NULL,
  `address_line_2`    VARCHAR(255)     DEFAULT NULL,
  `city`              VARCHAR(100)     DEFAULT NULL,
  `postcode`          VARCHAR(20)      DEFAULT NULL,
  `state`             VARCHAR(100)     DEFAULT NULL,
  `country`           VARCHAR(100)     DEFAULT NULL,
  `date_of_birth`     DATE             DEFAULT NULL,
  `gender`            ENUM('male','female','non_binary','prefer_not_to_say') DEFAULT NULL,
  `nationality`       VARCHAR(100)     DEFAULT NULL,
  `occupation`        VARCHAR(255)     DEFAULT NULL,

  -- Timestamps
  `created_at`        DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`        DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email`  (`email`),
  UNIQUE KEY `uq_users_phone`  (`phone`),
  KEY `idx_users_role`         (`role`),
  KEY `idx_users_language`     (`language`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 02. otp_codes
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `otp_codes`;
CREATE TABLE `otp_codes` (
  `id`         CHAR(36)     NOT NULL,
  `phone`      VARCHAR(30)  NOT NULL,
  `type`       ENUM('registration','password_reset') NOT NULL,
  `expires_at` DATETIME     NOT NULL,
  `used`       TINYINT(1)   NOT NULL DEFAULT 0,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  KEY `idx_otp_phone`      (`phone`),
  KEY `idx_otp_type`       (`type`),
  KEY `idx_otp_expires_at` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 03. refresh_tokens
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `refresh_tokens`;
CREATE TABLE `refresh_tokens` (
  `id`         CHAR(36)   NOT NULL,
  `user_id`    CHAR(36)   NOT NULL,
  `token`      TEXT       NOT NULL  COMMENT 'JWT or hashed token value',
  `expires_at` DATETIME   NOT NULL,
  `revoked_at` DATETIME   DEFAULT NULL  COMMENT 'Set on logout',
  `created_at` DATETIME   NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  KEY `idx_rt_user_id`    (`user_id`),
  KEY `idx_rt_expires_at` (`expires_at`),
  KEY `idx_rt_revoked_at` (`revoked_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 04. documents
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `documents`;
CREATE TABLE `documents` (
  `id`               CHAR(36)      NOT NULL,
  `user_id`          CHAR(36)      NOT NULL,

  -- File metadata
  `original_name`    VARCHAR(255)  NOT NULL  COMMENT 'Filename as uploaded',
  `file_path`        TEXT          NOT NULL  COMMENT 'DO Spaces storage key / cloud path',
  `file_size`        INT UNSIGNED  DEFAULT NULL  COMMENT 'Size in bytes',
  `mime_type`        VARCHAR(100)  NOT NULL  COMMENT 'application/pdf | image/jpeg | image/png',
  `image_uri`        TEXT          DEFAULT NULL  COMMENT 'URI for displaying the original scan in-app',

  -- Processing state
  `status`           ENUM('pending','processing','done','failed') NOT NULL DEFAULT 'pending',
  `document_type`    ENUM('HMRC','Council Tax','NHS','DWP','Universal Credit','Legal','Utilities','Other')
                     NOT NULL DEFAULT 'Other'  COMMENT 'Classified by AI during analysis',

  -- Language
  `source_language`  VARCHAR(10)   DEFAULT NULL  COMMENT 'ISO code — auto-detected by AI',
  `target_language`  VARCHAR(10)   NOT NULL DEFAULT 'en',

  -- Extracted content
  `extracted_text`   LONGTEXT      DEFAULT NULL  COMMENT 'Raw OCR / vision output',
  `translated_text`  LONGTEXT      DEFAULT NULL  COMMENT 'AI translated full text',

  -- Timestamps
  `created_at`       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  KEY `idx_docs_user_id`       (`user_id`),
  KEY `idx_docs_status`        (`status`),
  KEY `idx_docs_document_type` (`document_type`),
  KEY `idx_docs_created_at`    (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 05. analyses
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `analyses`;
CREATE TABLE `analyses` (
  `id`               CHAR(36)      NOT NULL,
  `document_id`      CHAR(36)      NOT NULL  COMMENT '1-to-1 with documents',
  `user_id`          CHAR(36)      NOT NULL  COMMENT 'Denormalised for faster queries',

  -- Processing state
  `status`           ENUM('pending','processing','done','failed') NOT NULL DEFAULT 'pending',

  -- Claude AI structured output
  `ai_summary`       LONGTEXT      DEFAULT NULL  COMMENT 'Full translated prose summary from Claude',
  `insight`          LONGTEXT      DEFAULT NULL  COMMENT 'Expert AI insight / advice',

  -- Contact info extracted by AI
  `contact_name`     VARCHAR(255)  DEFAULT NULL  COMMENT 'e.g. HMRC Self Assessment',
  `contact_phone`    VARCHAR(50)   DEFAULT NULL,
  `contact_website`  VARCHAR(255)  DEFAULT NULL,

  -- AI usage tracking (added — required by backend)
  `input_tokens`     INT UNSIGNED  DEFAULT NULL,
  `output_tokens`    INT UNSIGNED  DEFAULT NULL,
  `model_used`       VARCHAR(80)   DEFAULT NULL,

  -- Error tracking (added — required by backend)
  `error_message`    TEXT          DEFAULT NULL,

  -- Timestamps
  `created_at`       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_analyses_document_id` (`document_id`),
  KEY `idx_analyses_user_id`    (`user_id`),
  KEY `idx_analyses_status`     (`status`),
  KEY `idx_analyses_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 06. analysis_actions
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `analysis_actions`;
CREATE TABLE `analysis_actions` (
  `id`          CHAR(36)         NOT NULL,
  `analysis_id` CHAR(36)         NOT NULL,
  `text`        TEXT             NOT NULL  COMMENT 'Action description',
  `priority`    ENUM('critical','high','medium','low') NOT NULL DEFAULT 'medium',
  `sort_order`  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `created_at`  DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  KEY `idx_aa_analysis_id` (`analysis_id`),
  KEY `idx_aa_priority`    (`priority`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 07. analysis_key_dates
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `analysis_key_dates`;
CREATE TABLE `analysis_key_dates` (
  `id`          CHAR(36)         NOT NULL,
  `analysis_id` CHAR(36)         NOT NULL,
  `label`       VARCHAR(255)     NOT NULL  COMMENT 'e.g. "Filing Deadline"',
  `value`       VARCHAR(255)     NOT NULL  COMMENT 'e.g. "31 January 2026"',
  `sort_order`  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `created_at`  DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  KEY `idx_akd_analysis_id` (`analysis_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 08. analysis_key_info
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `analysis_key_info`;
CREATE TABLE `analysis_key_info` (
  `id`          CHAR(36)         NOT NULL,
  `analysis_id` CHAR(36)         NOT NULL,
  `label`       VARCHAR(255)     NOT NULL  COMMENT 'e.g. "Amount Owed"',
  `value`       VARCHAR(255)     NOT NULL  COMMENT 'e.g. "£1,240.00"',
  `sort_order`  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `created_at`  DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  KEY `idx_aki_analysis_id` (`analysis_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 09. plans
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `plans`;
CREATE TABLE `plans` (
  `id`              CHAR(36)         NOT NULL,
  `plan_key`        VARCHAR(50)      NOT NULL  COMMENT 'free|starter|basic|pro|family|community',
  `label`           VARCHAR(100)     NOT NULL  COMMENT 'Display name',
  `price`           DECIMAL(8,2)     NOT NULL DEFAULT 0.00  COMMENT 'Monthly price in GBP',
  `docs_per_month`  SMALLINT UNSIGNED DEFAULT NULL  COMMENT 'NULL = unlimited',
  `features`        JSON             DEFAULT NULL  COMMENT 'Array of feature strings',
  `is_active`       TINYINT(1)       NOT NULL DEFAULT 1,
  `created_at`      DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_plans_plan_key` (`plan_key`),
  KEY `idx_plans_is_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed plans data
INSERT INTO `plans` (`id`, `plan_key`, `label`, `price`, `docs_per_month`, `features`, `is_active`) VALUES
  (UUID(), 'free',      'Free',          0.00,   3,    '["3 documents/month","Basic AI translation","Email support"]',                       1),
  (UUID(), 'starter',   'Starter',       4.99,   15,   '["15 documents/month","Priority AI translation","Email support"]',                   1),
  (UUID(), 'basic',     'Basic',         9.99,   40,   '["40 documents/month","Priority AI translation","Chat support","Document history"]',  1),
  (UUID(), 'pro',       'Pro',           19.99,  NULL, '["Unlimited documents","Priority AI","24/7 support","Full history","Insights"]',      1),
  (UUID(), 'family',    'Family',        29.99,  NULL, '["Up to 5 users","Unlimited documents","Priority AI","24/7 support","Full history"]', 1),
  (UUID(), 'community', 'Community/NGO', 0.00,   NULL, '["Unlimited documents","NGO verified accounts","Priority support","Full history"]',   1);


-- ─────────────────────────────────────────────────────────────────────────────
-- 10. user_subscriptions
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `user_subscriptions`;
CREATE TABLE `user_subscriptions` (
  `id`                      CHAR(36)         NOT NULL,
  `user_id`                 CHAR(36)         NOT NULL,
  `plan_id`                 CHAR(36)         NOT NULL  COMMENT 'ref → plans.id',

  `status`                  ENUM('active','cancelled','expired','trial') NOT NULL DEFAULT 'active',

  -- Usage tracking (required by subscription middleware)
  `docs_used_this_month`    SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `monthly_reset_date`      DATE             DEFAULT NULL  COMMENT 'Day of month usage counter resets',

  -- Stripe integration (added — required by backend)
  `stripe_customer_id`      VARCHAR(100)     DEFAULT NULL,
  `stripe_subscription_id`  VARCHAR(100)     DEFAULT NULL,
  `cancel_at_period_end`    TINYINT(1)       NOT NULL DEFAULT 0,

  -- Period
  `started_at`              DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at`              DATETIME         DEFAULT NULL,
  `cancelled_at`            DATETIME         DEFAULT NULL,

  -- Timestamps
  `created_at`              DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`              DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_usub_user_id` (`user_id`),
  KEY `idx_usub_plan_id` (`plan_id`),
  KEY `idx_usub_status`  (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 11. billing_history
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `billing_history`;
CREATE TABLE `billing_history` (
  `id`               CHAR(36)      NOT NULL,
  `user_id`          CHAR(36)      NOT NULL,
  `subscription_id`  CHAR(36)      DEFAULT NULL,
  `invoice_id`       VARCHAR(50)   NOT NULL  COMMENT 'e.g. INV-2026-003',
  `plan_label`       VARCHAR(100)  NOT NULL  COMMENT 'Snapshot of plan name at payment time',
  `amount`           DECIMAL(8,2)  NOT NULL,
  `currency`         VARCHAR(5)    NOT NULL DEFAULT 'GBP',
  `status`           ENUM('paid','pending','refunded','failed') NOT NULL DEFAULT 'pending',
  `paid_at`          DATETIME      DEFAULT NULL,
  `created_at`       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bh_invoice_id`    (`invoice_id`),
  KEY `idx_bh_user_id`             (`user_id`),
  KEY `idx_bh_subscription_id`     (`subscription_id`),
  KEY `idx_bh_status`              (`status`),
  KEY `idx_bh_created_at`          (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 12. promo_codes
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `promo_codes`;
CREATE TABLE `promo_codes` (
  `id`               CHAR(36)         NOT NULL,
  `code`             VARCHAR(50)      NOT NULL  COMMENT 'e.g. TRANSLOOM2026',
  `plan_id`          CHAR(36)         NOT NULL  COMMENT 'Which plan it unlocks',
  `duration_months`  TINYINT UNSIGNED DEFAULT NULL  COMMENT 'NULL = permanent',
  `max_uses`         SMALLINT UNSIGNED DEFAULT NULL  COMMENT 'NULL = unlimited',
  `uses_count`       SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `is_active`        TINYINT(1)       NOT NULL DEFAULT 1,
  `expires_at`       DATETIME         DEFAULT NULL,
  `created_at`       DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pc_code`      (`code`),
  KEY `idx_pc_plan_id`         (`plan_id`),
  KEY `idx_pc_is_active`       (`is_active`),
  KEY `idx_pc_expires_at`      (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 13. promo_code_redemptions
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `promo_code_redemptions`;
CREATE TABLE `promo_code_redemptions` (
  `id`             CHAR(36)  NOT NULL,
  `promo_code_id`  CHAR(36)  NOT NULL,
  `user_id`        CHAR(36)  NOT NULL,
  `redeemed_at`    DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pcr_user_code`   (`user_id`, `promo_code_id`),
  KEY `idx_pcr_promo_code_id`     (`promo_code_id`),
  KEY `idx_pcr_user_id`           (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 14. user_ratings
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `user_ratings`;
CREATE TABLE `user_ratings` (
  `id`         CHAR(36)  NOT NULL,
  `user_id`    CHAR(36)  NOT NULL,
  `stars`      TINYINT   NOT NULL  COMMENT '1=Terrible … 5=Excellent',
  `created_at` DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ur_user_id` (`user_id`),
  KEY `idx_ur_stars`         (`stars`),
  CONSTRAINT `chk_ur_stars` CHECK (`stars` BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 15. user_feedback
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `user_feedback`;
CREATE TABLE `user_feedback` (
  `id`         CHAR(36)  NOT NULL,
  `user_id`    CHAR(36)  NOT NULL,
  `comment`    TEXT      NOT NULL,
  `created_at` DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  KEY `idx_uf_user_id`    (`user_id`),
  KEY `idx_uf_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 16. user_identity_documents
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `user_identity_documents`;
CREATE TABLE `user_identity_documents` (
  `id`              CHAR(36)     NOT NULL,
  `user_id`         CHAR(36)     NOT NULL,
  `doc_type`        ENUM('passport','national_id','driving_licence','residence_permit','other') NOT NULL,
  `doc_number`      VARCHAR(100) DEFAULT NULL,
  `country_issued`  VARCHAR(100) DEFAULT NULL,
  `expiry_date`     DATE         DEFAULT NULL,
  `verified`        TINYINT(1)   NOT NULL DEFAULT 0,
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  KEY `idx_uid_user_id`  (`user_id`),
  KEY `idx_uid_doc_type` (`doc_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 17. user_security_questions
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `user_security_questions`;
CREATE TABLE `user_security_questions` (
  `id`           CHAR(36)     NOT NULL,
  `user_id`      CHAR(36)     NOT NULL,
  `question`     VARCHAR(255) NOT NULL,
  `answer_hash`  VARCHAR(255) NOT NULL  COMMENT 'bcrypt hashed',
  `created_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  KEY `idx_usq_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
-- 18. usage_logs  ← NEW: required by the backend (not in original DDL)
-- ─────────────────────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `usage_logs`;
CREATE TABLE `usage_logs` (
  `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`    CHAR(36)        NOT NULL,
  `action`     ENUM(
                 'document_upload',
                 'analysis_request',
                 'otp_send',
                 'login',
                 'plan_change',
                 'promo_redeem'
               ) NOT NULL,
  `metadata`   JSON            DEFAULT NULL  COMMENT 'Arbitrary event data',
  `ip_address` VARCHAR(45)     DEFAULT NULL,
  `created_at` DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),
  KEY `idx_ul_user_id`    (`user_id`),
  KEY `idx_ul_action`     (`action`),
  KEY `idx_ul_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


SET FOREIGN_KEY_CHECKS = 1;

-- ═══════════════════════════════════════════════════════════════════════════
-- End of schema
-- ═══════════════════════════════════════════════════════════════════════════
