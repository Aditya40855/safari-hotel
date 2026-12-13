-- =============================================================================
-- Jawai Unfiltered — MySQL 8 schema, rebuilt from the backend code.
-- Apply on the VPS:   sudo mysql jawai < backend/db/schema.sql
-- Safe to re-run: only CREATE TABLE IF NOT EXISTS / INSERT IGNORE. Drops nothing.
--
-- JSON-holding columns are LONGTEXT + JSON_VALID check (not the JSON type):
-- server.js calls JSON.parse() on them, and MySQL's JSON type returns already-
-- parsed objects through mysql2, which would silently break the admin views.
-- Replaces the old PostgreSQL init.sql.
-- =============================================================================

SET NAMES utf8mb4;

-- Accounts. Signup inserts name/email/phone/password_hash; login reads by email.
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(255),
  email         VARCHAR(255) NOT NULL,
  phone         VARCHAR(50),
  password_hash VARCHAR(255) NOT NULL,
  is_admin      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- GET /api/cities -> name, slug. There is no admin screen for cities, so they are seeded below.
CREATE TABLE IF NOT EXISTS cities (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(255) NOT NULL,
  slug       VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cities_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Stays. Admin adds via POST /api/admin/hotels; prices are whole rupees.
CREATE TABLE IF NOT EXISTS hotels (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  name             VARCHAR(255) NOT NULL,
  slug             VARCHAR(255) NOT NULL,
  city_slug        VARCHAR(255),
  description      TEXT,
  price            INT,
  discount_percent INT NOT NULL DEFAULT 0,
  rating           DECIMAL(2,1),
  images           LONGTEXT CHECK (images IS NULL OR JSON_VALID(images)),
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_hotels_slug (slug),
  KEY idx_hotels_city (city_slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Safaris. Slug is generated unique by generateUniqueSlug().
CREATE TABLE IF NOT EXISTS safaris (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  name             VARCHAR(255) NOT NULL,
  slug             VARCHAR(255) NOT NULL,
  city_slug        VARCHAR(255),
  duration         VARCHAR(100),
  description      TEXT,
  price            INT,
  discount_percent INT NOT NULL DEFAULT 0,
  images           LONGTEXT CHECK (images IS NULL OR JSON_VALID(images)),
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_safaris_slug (slug),
  KEY idx_safaris_city (city_slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Direct bookings (POST /api/bookings). item_id points to hotels.id or safaris.id
-- depending on booking_type, so there is no foreign key; the code deletes these
-- itself before deleting a hotel/safari.
CREATE TABLE IF NOT EXISTS bookings (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  booking_type VARCHAR(20) NOT NULL,          -- 'hotel' | 'safari'
  item_id      INT NOT NULL,
  start_date   DATE NOT NULL,
  end_date     DATE NULL,
  guests       INT NOT NULL DEFAULT 1,
  contact      TEXT,
  name         TEXT,
  email        TEXT,
  status       VARCHAR(50) DEFAULT 'pending',  -- pending | confirmed | cancelled
  user_id      INT NULL,
  user_type    VARCHAR(20),                     -- 'member' | 'guest'
  time_slot    TEXT,
  amount       INT,                             -- computed server-side
  pickup_time  VARCHAR(40) NULL,                -- e.g. '6:15 AM', set when confirming
  cancel_reason VARCHAR(300) NULL,              -- shown to the guest when rejected/cancelled
  reminder_sent_at DATETIME NULL,               -- day-before reminder sent
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_bookings_user (user_id),
  KEY idx_bookings_item (booking_type, item_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Reviews (GET joins users for user_name).
CREATE TABLE IF NOT EXISTS reviews (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT,
  item_id    INT NOT NULL,
  item_type  VARCHAR(50) NOT NULL,              -- 'hotel' | 'safari'
  rating     INT,
  comment    TEXT,
  images     LONGTEXT CHECK (images IS NULL OR JSON_VALID(images)),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_reviews_item (item_type, item_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Price-calculator enquiries (POST /api/booking-requests). JSON snapshots plus
-- flat columns for the admin list.
CREATE TABLE IF NOT EXISTS booking_requests (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NULL,
  source           VARCHAR(50) DEFAULT 'price_calculator',
  guest            LONGTEXT NULL     CHECK (guest IS NULL OR JSON_VALID(guest)),
  calculator       LONGTEXT NOT NULL CHECK (JSON_VALID(calculator)),
  pricing          LONGTEXT NOT NULL CHECK (JSON_VALID(pricing)),
  status           VARCHAR(50) DEFAULT 'new',
  guest_name       TEXT,
  guest_phone      TEXT,
  guest_email      TEXT,
  stay_name        TEXT,
  safari_name      TEXT,
  budget_amount    INT,
  estimated_total  INT,
  confidence_score INT,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_booking_requests_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- CMS pages (POST /api/cms/pages/create, admin only).
CREATE TABLE IF NOT EXISTS cms_pages (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  title           VARCHAR(255) NOT NULL,
  slug            VARCHAR(255) NOT NULL,
  page_type       VARCHAR(50),
  seo_title       VARCHAR(255),
  seo_description TEXT,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cms_pages_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed cities (same list as frontend/src/mocks/cities.json).
INSERT IGNORE INTO cities (name, slug) VALUES
  ('Jawai', 'jawai'),
  ('Jodhpur', 'jodhpur'),
  ('Jaisalmer', 'jaisalmer');

-- Which scheduled Telegram messages were already sent (backend/src/jobs/daily.js).
CREATE TABLE IF NOT EXISTS scheduled_runs (
  job      VARCHAR(60) PRIMARY KEY,
  last_key VARCHAR(40) NOT NULL DEFAULT '',
  ran_at   DATETIME NULL
);

-- Recent wildlife sightings shown on /sightings (also created at backend startup).
CREATE TABLE IF NOT EXISTS sightings (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(120) NOT NULL,
  seen_on     DATE NOT NULL,
  time_of_day VARCHAR(10) NOT NULL DEFAULT 'morning',
  area        VARCHAR(80) NULL,
  note        TEXT NULL,
  image       VARCHAR(255) NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_seen_on (seen_on)
) CHARACTER SET utf8mb4;
