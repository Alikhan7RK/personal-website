-- Database schema for alikhan-ryskulov.freedev.app
-- Run once in phpMyAdmin (InfinityFree control panel → MySQL Databases → phpMyAdmin → Import / SQL).
-- MySQL 5.7+ / MariaDB 10.3+. All tables use utf8mb4 so Kazakh and Russian text store correctly.

SET NAMES utf8mb4;

-- Projects shown on the site, edited from /admin
CREATE TABLE IF NOT EXISTS projects (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug          VARCHAR(60)  NOT NULL UNIQUE,          -- used in URLs, e.g. "nutriscan"
  title_en      VARCHAR(120) NOT NULL,
  title_ru      VARCHAR(120) NULL,
  title_kk      VARCHAR(120) NULL,
  summary_en    TEXT         NULL,
  summary_ru    TEXT         NULL,
  summary_kk    TEXT         NULL,
  role_en       VARCHAR(300) NULL,                     -- my part in the project
  role_ru       VARCHAR(300) NULL,
  role_kk       VARCHAR(300) NULL,
  tags          VARCHAR(255) NOT NULL DEFAULT '',     -- comma-separated: "Angular,Django REST,Web"
  url           VARCHAR(255) NULL,                     -- live demo
  repo_url      VARCHAR(255) NULL,                     -- GitHub
  image_url     VARCHAR(255) NULL,
  sort_order    INT          NOT NULL DEFAULT 0,       -- lower = shown first
  is_published  TINYINT(1)   NOT NULL DEFAULT 1,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Contact form messages (read them in /admin)
CREATE TABLE IF NOT EXISTS messages (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(80)  NOT NULL,
  email       VARCHAR(160) NOT NULL,
  body        TEXT         NOT NULL,
  is_read     TINYINT(1)   NOT NULL DEFAULT 0,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Generic rate limiter (contact form, stats, admin login)
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket        VARCHAR(40)  NOT NULL,
  visitor_hash  CHAR(64)     NOT NULL,
  window_start  DATETIME     NOT NULL,
  hits          INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, visitor_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Privacy-friendly stats: only daily totals per page and referring site. No cookies, no IPs.
CREATE TABLE IF NOT EXISTS pageviews (
  day       DATE         NOT NULL,
  path      VARCHAR(190) NOT NULL,
  ref_host  VARCHAR(190) NOT NULL DEFAULT '',
  views     INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path, ref_host)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Unique visitors per day. The hash uses a salt that changes daily, so the same person
-- cannot be followed from one day to the next. Rows older than 2 days are deleted automatically.
CREATE TABLE IF NOT EXISTS daily_visitors (
  day           DATE     NOT NULL,
  visitor_hash  CHAR(64) NOT NULL,
  PRIMARY KEY (day, visitor_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS daily_uniques (
  day      DATE PRIMARY KEY,
  visitors INT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Projects are inserted only by setup/seed-projects.sql (run it after this file).
