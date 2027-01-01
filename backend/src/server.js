require('dotenv').config();
process.env.UNDICI_NO_WASM = '1'; // Memory optimization for shared hosting
//Aditya Singh Ranawat
const express = require("express");
const sitemapRoute = require('./routes/sitemap');
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const sharp = require('sharp'); 
const compression = require('compression');
const NodeCache = require("node-cache");
const myCache = new NodeCache({ stdTTL: 60, checkperiod: 30 });
const { 
  sendNotification, 
  generateBookingEmail, 
  generateWelcomeEmail,
  generateFinalConfirmationEmail,
  generateAdminBookingAlert,
  generateCancellationEmail,
  generateReminderEmail,
  generateReviewRequestEmail,
  generateAskReviewEmail,
  generateCustomEmail,
  ADMIN_EMAIL
} = require('./services/mailer');
const crypto = require("crypto");
const telegram = require('./services/telegram');
const security = require('./services/security');
const startDailyJobs = require('./jobs/daily');
const clientIp = require('./clientIp');
const { normalizePhone } = require('./services/phone');

const db = require("./db"); 
const cmsPages = require("./cms/routes/pages");

const app = express();
app.use(cors({
  origin: [
    'https://jawaiunfiltered.com', 
    'https://www.jawaiunfiltered.com', 
    /^https:\/\/([a-z0-9-]+\.)?jawaiunfiltered\.pages\.dev$/, // Cloudflare Pages and its previews
    'http://localhost:5173'
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'], 
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400 // browsers remember the CORS check for a day instead of repeating it
}));
app.use(compression()); 
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.options('*', (req, res) => {
    res.header('Access-Control-Allow-Origin', req.headers.origin);
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.sendStatus(200);
});

app.options('*', cors());

app.use(express.json());
app.use("/api/cms/pages", requireAdmin, cmsPages);


app.use(require('./routes/sitemap'));

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("❌ JWT_SECRET is not set. Refusing to start.");
  process.exit(1);
}
// Optional UPLOAD_DIR override; otherwise $HOME/public_html/uploads
// (on the VPS, systemd sets HOME=/srv/jawai).
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(
  process.env.HOME || "/home/jawaiunf",
  "public_html",
  "uploads"
);


// Ensure uploads folder exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  console.log("📁 Created uploads directory:", UPLOAD_DIR);
}
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + Date.now() + '-' + Math.round(Math.random() * 1E9) + ext);
  }
});
// Photos only, up to 20 MB (phone photos are often 5-12 MB before we shrink them).
const upload = multer({
  storage: storage,
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (/^image\//.test(file.mimetype)) return cb(null, true);
    const err = new Error("Only image files can be uploaded");
    err.status = 400;
    cb(err);
  },
});
// Turn upload errors (too big, not an image) into a clear 400 instead of a 500.
function uploadPhoto(req, res, next) {
  upload.single("photo")(req, res, (err) => {
    if (!err) return next();
    const tooBig = err.code === "LIMIT_FILE_SIZE";
    res.status(tooBig || err.status === 400 || err instanceof multer.MulterError ? 400 : 500)
      .json({ error: tooBig ? "Photo is too large (max 20 MB)" : err.message || "Upload failed" });
  });
}

function slugify(text = "") {
  return text.toString().toLowerCase().trim()
    .replace(/[^\w\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-"); 
}
async function generateUniqueSlug(table, title) {
  const baseSlug = slugify(title);
  let slug = baseSlug;
  let counter = 1;

  while (true) {
    const [rows] = await db.pool.execute(
      `SELECT id FROM ${table} WHERE slug = ? LIMIT 1`,
      [slug]
    );

    if (rows.length === 0) {
      return slug;
    }

    slug = `${baseSlug}-${counter}`;
    counter++;
  }
}
function normalizeImages(row) {
  if (!row) return row;

  if (!row.images) {
    row.images = [];
    return row;
  }

  if (typeof row.images === "string") {
    try {
      row.images = JSON.parse(row.images);
    } catch {
      row.images = [];
    }
  }

  return row;
}

// --- DB MIGRATION CHECK (MYSQL COMPATIBLE) ---
async function ensureSchema() {
  console.log("🔧 Checking Database Schema...");
  try {
    const bookingCols = [
      { name: "user_id", type: "INT" },
      { name: "contact", type: "TEXT" },
      { name: "name", type: "TEXT" }, 
      { name: "email", type: "TEXT" },
      { name: "status", type: "VARCHAR(50) DEFAULT 'pending'" },
      { name: "time_slot", type: "TEXT" },
      { name: "amount", type: "INT" },
      { name: "pickup_time", type: "VARCHAR(40) NULL" },
      { name: "cancel_reason", type: "VARCHAR(300) NULL" },
      { name: "reminder_sent_at", type: "DATETIME NULL" },
      { name: "review_request_sent_at", type: "DATETIME NULL" }
    ];
    for (const col of bookingCols) {
      const res = await db.query(`
        SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_NAME='bookings' AND COLUMN_NAME=? AND TABLE_SCHEMA=DATABASE()
      `, [col.name]);
      if (res.rows.length === 0) {
        console.log(`⚠️ Missing column '${col.name}' in bookings. Adding it...`);
        await db.query(`ALTER TABLE bookings ADD COLUMN ${col.name} ${col.type}`);
        console.log(`✅ Added '${col.name}'.`);
      }
    }

    // Remembers which scheduled Telegram messages were sent (see jobs/daily.js).
    await db.query(`
      CREATE TABLE IF NOT EXISTS scheduled_runs (
        job      VARCHAR(60) PRIMARY KEY,
        last_key VARCHAR(40) NOT NULL DEFAULT '',
        ran_at   DATETIME NULL
      )`);

    // Admin > Email: who asked not to get our emails, and what was sent.
    await db.query(`
      CREATE TABLE IF NOT EXISTS email_unsubscribes (
        email      VARCHAR(254) PRIMARY KEY,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await db.query(`
      CREATE TABLE IF NOT EXISTS email_log (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        batch_id   VARCHAR(20) NOT NULL,
        to_email   VARCHAR(254) NOT NULL,
        subject    VARCHAR(200) NOT NULL,
        kind       VARCHAR(10) NOT NULL,
        status     VARCHAR(10) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_created (created_at)
      ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);

    // Recent wildlife sightings, posted by admins, shown on /sightings.
    await db.query(`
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
      ) CHARACTER SET utf8mb4`);
    // "Was a leopard seen?" for the sighting rate ("leopard seen on 23 of our
    // last 30 safari days"). Posts like "No leopard today, two hyenas" use 0.
    const leopardCol = await db.query(`SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_NAME='sightings' AND COLUMN_NAME='leopard' AND TABLE_SCHEMA=DATABASE()`);
    if (!leopardCol.rows.length) await db.query("ALTER TABLE sightings ADD COLUMN leopard TINYINT(1) NOT NULL DEFAULT 1");

    const [reviewsCheck] = await db.pool.execute(`SHOW TABLES LIKE 'reviews'`);
    if (reviewsCheck.length === 0) {
      console.log("⚠️ Table 'reviews' missing. Creating it...");
      await db.query(`
        CREATE TABLE reviews (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT,
          item_id INT NOT NULL,
          item_type VARCHAR(50) NOT NULL,
          rating INT,
          comment TEXT,
          images JSON,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log("✅ Created 'reviews' table.");
    }

    // --- Guest reviews: extra columns (name, private email, moderation, reply) ---
    const reviewCols = [
      { name: "guest_name", type: "VARCHAR(80) NULL" },
      { name: "guest_email", type: "VARCHAR(254) NULL" },
      { name: "status", type: "VARCHAR(12) NOT NULL DEFAULT 'pending'" },
      { name: "visit_month", type: "VARCHAR(7) NULL" },
      { name: "verified", type: "TINYINT(1) NOT NULL DEFAULT 0" },
      { name: "reply", type: "TEXT NULL" },
      { name: "approved_at", type: "DATETIME NULL" },
    ];
    for (const col of reviewCols) {
      const res = await db.query(`
        SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME='reviews' AND COLUMN_NAME=? AND TABLE_SCHEMA=DATABASE()
      `, [col.name]);
      if (res.rows.length === 0) {
        await db.query(`ALTER TABLE reviews ADD COLUMN ${col.name} ${col.type}`);
        console.log(`✅ Added '${col.name}' to reviews.`);
      }
    }

    // --- BOOKING REQUESTS TABLE ---
    const [bookingReqCheck] = await db.pool.execute(`SHOW TABLES LIKE 'booking_requests'`);
    if (bookingReqCheck.length === 0) {
      console.log("⚠️ Table 'booking_requests' missing. Creating it...");
      await db.query(`
        CREATE TABLE booking_requests (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NULL,
          source VARCHAR(50) DEFAULT 'price_calculator',
          guest JSON NULL,
          calculator JSON NOT NULL,
          pricing JSON NOT NULL,
          status VARCHAR(50) DEFAULT 'new',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log("✅ Created 'booking_requests' table.");
    }

    // --- Ensure booking_requests flat admin columns exist ---
    const bookingRequestsCols = [
      { name: "guest_name", type: "TEXT" },
      { name: "guest_phone", type: "TEXT" },
      { name: "guest_email", type: "TEXT" },
      { name: "stay_name", type: "TEXT" },
      { name: "safari_name", type: "TEXT" },
      { name: "budget_amount", type: "INT" },
      { name: "estimated_total", type: "INT" },
      { name: "confidence_score", type: "INT" }
    ];
    for (const col of bookingRequestsCols) {
      const res = await db.query(`
        SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME='booking_requests' AND COLUMN_NAME=? AND TABLE_SCHEMA=DATABASE()
      `, [col.name]);
      if (res.rows.length === 0) {
        console.log(`⚠️ Missing column '${col.name}' in booking_requests. Adding it...`);
        await db.query(`ALTER TABLE booking_requests ADD COLUMN ${col.name} ${col.type}`);
        console.log(`✅ Added '${col.name}' to booking_requests.`);
      }
    }

    console.log("✅ Database Schema check complete.");
  } catch (err) {
    console.error("❌ DB Migration check failed:", err.message);
  }
}
const schemaReady = ensureSchema();

// --- MIDDLEWARE ---
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: "Access denied." });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: "Invalid token." });
    req.user = user; 
    next();
  });
}

function requireAdmin(req, res, next) {
  authenticateToken(req, res, () => {
    if (req.user && req.user.isAdmin) return next();
    security.adminDenied(req.user?.id, req.originalUrl, clientIp(req), String(req.headers["user-agent"] || ""));
    res.status(403).json({ error: "Access denied. Admins only." });
  });
}

// Telegram messages about customers, and Admin > Telegram alerts: see services/alerts.js
const alerts = require("./services/alerts")({ db, requireAdmin });
app.use("/api", alerts.router);

// --- ROUTES ---
app.get("/health", (req, res) => res.json({ status: "ok" }));

// Logged-in users only (admins add listings, members attach review photos).
// Every uploaded photo is shrunk and converted to WebP before it is stored:
// at most 900 px wide (the site never shows photos larger than ~600 px), quality
// 70, turned upright using the phone's rotation info. A 5 MB phone photo
// becomes roughly 40-120 KB, so pages load fast without anyone resizing by hand.
// Shrinks an uploaded photo to WebP (see above) and returns its new file name.
async function optimizePhoto(originalPath, prefix = "opt") {
  const webpFilename = `${prefix}-${Date.now()}-${Math.round(Math.random() * 1E9)}.webp`;
  await sharp(originalPath, { failOn: "none" })
    .rotate()
    .resize({ width: 900, withoutEnlargement: true })
    .webp({ quality: 70, effort: 5, smartSubsample: true })
    .toFile(path.join(UPLOAD_DIR, webpFilename));
  return webpFilename;
}

app.post("/api/upload", authenticateToken, uploadPhoto, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const originalPath = req.file.path;
  try {
    const webpFilename = await optimizePhoto(originalPath);
    // Relative path: the frontend prefixes ASSET_BASE (localhost:4000 in dev,
    // https://assets.jawaiunfiltered.com in production).
    res.json({
      url: `/uploads/${webpFilename}`
    });
  } catch (err) {
    console.error("❌ Image optimization failed:", err);
    res.status(400).json({ error: "Could not read that image. Please try a JPG, PNG or WebP photo." });
  } finally {
    // the original upload is never kept, whether or not conversion worked
    fs.promises.unlink(originalPath).catch(() => {});
  }
});

app.get("/api", (req, res) => {
  res.json({
    message: "Welcome to the Jawai Unfiltered API",
    available_endpoints: { hotels: "/api/hotels", safaris: "/api/safaris", cities: "/api/cities" }
  });
});

// --- AUTH ---
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    const hash = await bcrypt.hash(password, 10);
    const r = await db.query(
        "INSERT INTO users (name, email, phone, password_hash, is_admin) VALUES (?, ?, ?, ?, false)",
        [name, email, phone, hash]
    );
    const userId = r.rows.insertId;
    const token = jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: "7d" });
    alerts.notify(telegram.signupText({ name, email, phone }));
    try {
      const welcomeHtml = generateWelcomeEmail(name);
      await sendNotification(email, "Welcome to Jawai Unfiltered", welcomeHtml);
    } catch (mailErr) { console.error("Welcome email failed:", mailErr.message); }
    res.status(201).json({ user: { id: userId, name, email }, token });
  } catch (err) { res.status(500).json({ error: "Signup failed" }); }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const ip = clientIp(req);
    const ua = String(req.headers["user-agent"] || "");
    if (security.loginBlocked(ip)) {
      return res.status(429).json({ error: "Too many wrong passwords. Please wait 15 minutes and try again." });
    }
    const r = await db.query("SELECT * FROM users WHERE email = ?", [email]);
    if (r.rows.length === 0) { security.failedLogin(email, ip, ua); return res.status(400).json({ error: "Invalid credentials" }); }
    const user = r.rows[0];
    const match = await bcrypt.compare(String(password || ""), user.password_hash);
    if (!match) { security.failedLogin(email, ip, ua); return res.status(400).json({ error: "Invalid credentials" }); }
    security.goodLogin(user, ip, ua);
    const token = jwt.sign({ id: user.id, isAdmin: user.is_admin }, JWT_SECRET, { expiresIn: "7d" });
    delete user.password_hash;
    res.json({ user, token });
  } catch (err) { res.status(500).json({ error: "Login failed" }); }
});

// --- DATA ---
app.get("/api/cities", async (req, res) => {
  try {
    const cached = myCache.get("cities_all");
    if (cached) return res.json(cached);
    const r = await db.query("SELECT name, slug FROM cities ORDER BY name");
    myCache.set("cities_all", r.rows, 600); // cities almost never change
    res.json(r.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to load cities" });
  }
});

app.get("/api/hotels", async (req, res) => {
  try {
    const city = (req.query.city || "").toLowerCase();
    const cacheKey = `hotels_${city || "all"}`;

    const cachedData = myCache.get(cacheKey);
    if (cachedData) return res.json(cachedData);

    let q = "SELECT id, name, slug, city_slug, description, price, discount_percent, rating, images, created_at FROM hotels";
    const params = [];

    if (city) {
      q += " WHERE LOWER(city_slug) = ?";
      params.push(city);
    }

    q += " ORDER BY created_at DESC";

    const r = await db.query(q, params);

    const rows = r.rows.map(normalizeImages);

    myCache.set(cacheKey, rows);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "db error" });
  }
});


app.get("/api/hotels/:identifier", async (req, res) => {
  const { identifier } = req.params;

  const q = isNaN(identifier)
    ? "SELECT id, name, slug, city_slug, description, price, discount_percent, rating, images, created_at FROM hotels WHERE slug = ?"
    : "SELECT id, name, slug, city_slug, description, price, discount_percent, rating, images, created_at FROM hotels WHERE id = ?";

  try {
    // "hotels_" prefix: cleared together with the hotel lists on any change
    const cacheKey = `hotels_one_${identifier}`;
    const cached = myCache.get(cacheKey);
    if (cached) return res.json(cached);

    const r = await db.query(q, [identifier]);
    if (!r.rows.length) {
      return res.status(404).json({ error: "Hotel not found" });
    }

    const hotel = normalizeImages(r.rows[0]);
    myCache.set(cacheKey, hotel);
    res.json(hotel);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server Error" });
  }
});

app.get("/api/safaris", async (req, res) => {
  try {
    const city = (req.query.city || "").toLowerCase();
    const cacheKey = `safaris_${city || "all"}`;

    const cachedData = myCache.get(cacheKey);
    if (cachedData) return res.json(cachedData);

    let q = "SELECT id, name, slug, city_slug, duration, description, price, discount_percent, images, created_at FROM safaris";
    const params = [];

    if (city) {
      q += " WHERE LOWER(city_slug) = ?";
      params.push(city);
    }

    q += " ORDER BY name";

    const r = await db.query(q, params);

    const rows = r.rows.map(normalizeImages);

    myCache.set(cacheKey, rows);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "db error" });
  }
});

app.get("/api/safaris/:identifier", async (req, res) => {
  const { identifier } = req.params;

  const q = isNaN(identifier)
    ? "SELECT id, name, slug, city_slug, duration, description, price, discount_percent, images, created_at FROM safaris WHERE slug = ?"
    : "SELECT id, name, slug, city_slug, duration, description, price, discount_percent, images, created_at FROM safaris WHERE id = ?";

  try {
    // "safaris_" prefix: cleared together with the safari lists on any change
    const cacheKey = `safaris_one_${identifier}`;
    const cached = myCache.get(cacheKey);
    if (cached) return res.json(cached);

    const r = await db.query(q, [identifier]);
    if (!r.rows.length) {
      return res.status(404).json({ error: "Safari not found" });
    }

    const safari = normalizeImages(r.rows[0]);
    myCache.set(cacheKey, safari);
    res.json(safari);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server Error" });
  }
});
// ==========================================
// CACHE INVALIDATION HELPERS (IMPORTANT)
// ==========================================

// --- PRICE CALCULATOR API ---
const priceCalculatorRouter = require('../price-calculator/priceCalculator.route.js');
app.use('/api/price-calculator', priceCalculatorRouter);

// --- DATA for backend-authoritative stay/safari name resolution ---
const staysData = require('../price-calculator/data/stays.json');
const safarisData = require('../price-calculator/data/safaris.json');
const extrasData = require('../price-calculator/data/extras.json');

const BOOKING_REQUEST_STATUSES = ["new", "contacted", "converted", "closed"];
const BOOKING_REQUEST_SOURCES = ["price_calculator", "price_calculator_budget_help"];

// JSON columns are LONGTEXT (strings); tolerate already-parsed objects too.
function parseJsonColumn(value) {
  if (!value) return {};
  if (typeof value === "object") return value;
  try { return JSON.parse(value); } catch { return {}; }
}

// One flat shape for the admin list and detail views
// (field names match frontend/src/pages/admin/AdminBookingRequests.jsx).
function mapBookingRequest(r) {
  const calculator = parseJsonColumn(r.calculator);
  const pricing = parseJsonColumn(r.pricing);
  const guests = calculator.guests || {};
  const extraIds = Array.isArray(calculator.extras) ? calculator.extras : [];
  const extras = extraIds.map((id) => {
    const found = extrasData.find((e) => String(e.id) === String(id));
    return found ? (found.label || found.name) : String(id);
  });

  const budget = r.budget_amount ?? pricing?.selected?.budget ?? null;
  const estimatedTotal = r.estimated_total ?? pricing?.bookingMeta?.total ?? pricing?.total ?? null;
  const confidenceScore = r.confidence_score ?? pricing?.bookingMeta?.confidenceScore ?? null;

  return {
    id: r.id,
    status: r.status,
    source: r.source,
    created_at: r.created_at,

    guest_name: r.guest_name,
    guest_phone: r.guest_phone,
    guest_email: r.guest_email,

    stay_name: r.stay_name,
    safari_name: r.safari_name,
    budget_amount: budget,
    estimated_total: estimatedTotal,
    confidence_score: confidenceScore,
    adults: Number(guests.adults) || 0,
    children: Number(guests.children) || 0,
    extras,

    // Kept for older admin builds that read the nested shape.
    calculator_snapshot: {
      budget,
      guestsSummary: calculator.guests ?? null,
      selected: {
        stay: r.stay_name ? { name: r.stay_name } : null,
        safari: r.safari_name ? { name: r.safari_name } : null,
        extras
      },
      result: {
        estimatedTotal,
        confidenceScore,
        savingsText: pricing.savingsText ?? null,
        priceNarrative: pricing.priceNarrative ?? null
      }
    }
  };
}

// --- BOOKING REQUESTS ROUTES ---
const { promisify } = require('util');

// POST /api/booking-requests
app.post('/api/booking-requests', async (req, res) => {
  try {
    let userId = null;
    const authHeader = req.headers['authorization'];
    let token = null;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        userId = decoded.id;
      } catch (e) {
        // Ignore invalid token, treat as guest
      }
    }
    const { guest, calculator, pricing } = req.body;
    if (!calculator || !pricing) {
      return res.status(400).json({ error: "Missing required fields: calculator and pricing" });
    }
    // Same limits as bookings, so a bot can't flood the admin list and Telegram.
    if (!requestsPerVisitor(clientIp(req))) {
      security.rateLimited();
      return res.status(429).json({ error: TOO_MANY });
    }
    // --- Extract flat admin fields from JSON payload (authoritative) ---
    const guestName = guest?.name || null;
    const guestPhone = guest?.phone || null;
    const guestEmail = guest?.email || null;

    // IDs from calculator (frontend sends IDs only)
    const stayId = calculator?.stayId ?? null;
    const safariId = calculator?.safariId ?? null;

    // Resolve canonical names from backend data
    const stayObj = stayId ? staysData.find(s => String(s.id) === String(stayId)) : null;
    const safariObj = safariId ? safarisData.find(s => String(s.id) === String(safariId)) : null;

    const stayName = stayObj ? (stayObj.label || stayObj.name) : null;
    const safariName = safariObj ? (safariObj.label || safariObj.name) : null;

    // ===== AUTHORITATIVE EXTRACTION FROM PRICING JSON =====
    // User-selected budget (what user selected in calculator)
    const budgetAmount =
      typeof pricing?.selected?.budget === 'number'
        ? pricing.selected.budget
        : null;

    // Final calculated total (backend truth)
    const estimatedTotal =
      typeof pricing?.bookingMeta?.total === 'number'
        ? pricing.bookingMeta.total
        : null;

    // Confidence score (0–100)
    const confidenceScore =
      typeof pricing?.bookingMeta?.confidenceScore === 'number'
        ? pricing.bookingMeta.confidenceScore
        : null;
    // --- END extraction ---
    const [result] = await db.pool.execute(
      `INSERT INTO booking_requests (
        user_id,
        source,
        guest,
        calculator,
        pricing,
        guest_name,
        guest_phone,
        guest_email,
        stay_name,
        safari_name,
        budget_amount,
        estimated_total,
        confidence_score
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        BOOKING_REQUEST_SOURCES.includes(req.body.source) ? req.body.source : "price_calculator",
        guest ? JSON.stringify(guest) : null,
        JSON.stringify(calculator),
        JSON.stringify(pricing),
        guestName,
        guestPhone,
        guestEmail,
        stayName,
        safariName,
        budgetAmount,
        estimatedTotal,
        confidenceScore
      ]
    );
    const requestSource = BOOKING_REQUEST_SOURCES.includes(req.body.source) ? req.body.source : "price_calculator";
    // Only real plans (the calculator always sends a name and phone) reach Telegram.
    if (guestName || guestPhone) alerts.notify(telegram.requestText({
      ...mapBookingRequest({
        id: result.insertId, status: "new", source: requestSource, calculator, pricing,
        guest_name: guestName, guest_phone: guestPhone, guest_email: guestEmail,
        stay_name: stayName, safari_name: safariName,
        budget_amount: budgetAmount, estimated_total: estimatedTotal, confidence_score: confidenceScore,
      }),
      nights: Number(calculator?.nights) || 0,
      estimate: pricing?.estimate || null,
    }));
    res.json({ success: true, id: result.insertId });
  } catch (err) {
    console.error("❌ Booking request failed:", err);
    res.status(500).json({ error: "Failed to save booking request" });
  }
});

// GET /api/admin/booking-requests  (newest first)
app.get('/api/admin/booking-requests', requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.pool.execute(
      `SELECT * FROM booking_requests ORDER BY created_at DESC, id DESC`
    );
    res.json(rows.map(mapBookingRequest));
  } catch (err) {
    console.error("❌ Fetch booking requests failed:", err);
    res.status(500).json({ error: "Failed to fetch booking requests" });
  }
});

// GET /api/admin/booking-requests/:id
app.get('/api/admin/booking-requests/:id', requireAdmin, async (req, res) => {
  try {
    const [rows] = await db.pool.execute(
      `SELECT * FROM booking_requests WHERE id = ?`, [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: "Booking request not found" });
    res.json(mapBookingRequest(rows[0]));
  } catch (err) {
    console.error("❌ Fetch booking request failed:", err);
    res.status(500).json({ error: "Failed to fetch booking request" });
  }
});

// PATCH /api/admin/booking-requests/:id/status   body: { status }
app.patch('/api/admin/booking-requests/:id/status', requireAdmin, async (req, res) => {
  const { status } = req.body || {};
  if (!BOOKING_REQUEST_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${BOOKING_REQUEST_STATUSES.join(", ")}` });
  }
  try {
    const [result] = await db.pool.execute(
      `UPDATE booking_requests SET status = ? WHERE id = ?`, [status, req.params.id]
    );
    if (!result.affectedRows) return res.status(404).json({ error: "Booking request not found" });
    res.json({ success: true, id: Number(req.params.id), status });
  } catch (err) {
    console.error("❌ Update booking request status failed:", err);
    res.status(500).json({ error: "Failed to update status" });
  }
});

// DELETE /api/admin/booking-requests/:id  (admin removes a test or junk trip plan)
app.delete('/api/admin/booking-requests/:id', requireAdmin, async (req, res) => {
  try {
    const [result] = await db.pool.execute(`DELETE FROM booking_requests WHERE id = ?`, [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: "Booking request not found" });
    res.json({ success: true, id: Number(req.params.id) });
  } catch (err) {
    console.error("❌ Delete booking request failed:", err);
    res.status(500).json({ error: "Failed to delete request" });
  }
});

function clearHotelCache() {
  myCache.keys().forEach((k) => {
    if (k.startsWith("hotels_")) myCache.del(k);
  });
}

function clearSafariCache() {
  myCache.keys().forEach((k) => {
    if (k.startsWith("safaris_")) myCache.del(k);
  });
}

// --- DISCOUNT UPDATE (ADMIN) ---
app.patch("/api/hotels/:id/discount", requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { discount_percent } = req.body;

  if (discount_percent === undefined) {
    return res.status(400).json({ error: "discount_percent is required" });
  }

  try {
    const r = await db.query(
      "UPDATE hotels SET discount_percent = ? WHERE id = ?",
      [discount_percent, id]
    );

    if (r.rows.affectedRows === 0) {
      return res.status(404).json({ error: "Hotel not found" });
    }

    clearHotelCache();
    res.json({ success: true });
  } catch (err) {
    console.error("❌ Update hotel discount failed:", err);
    res.status(500).json({ error: "Failed to update hotel discount" });
  }
});

app.patch("/api/safaris/:id/discount", requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { discount_percent } = req.body;

  if (discount_percent === undefined) {
    return res.status(400).json({ error: "discount_percent is required" });
  }

  try {
    const r = await db.query(
      "UPDATE safaris SET discount_percent = ? WHERE id = ?",
      [discount_percent, id]
    );

    if (r.rows.affectedRows === 0) {
      return res.status(404).json({ error: "Safari not found" });
    }

    clearSafariCache();
    res.json({ success: true });
  } catch (err) {
    console.error("❌ Update safari discount failed:", err);
    res.status(500).json({ error: "Failed to update safari discount" });
  }
});
// --- BOOKINGS ---
// MySQL hands DATE columns back as Date objects at local midnight, which turn
// into "2026-12-19T18:30:00.000Z" in JSON (looks like the day before). Send
// plain "2026-12-20" so every screen shows the real calendar day.
const pad2 = (n) => String(n).padStart(2, "0");
const ymd = (v) => (v instanceof Date && !isNaN(v) ? `${v.getFullYear()}-${pad2(v.getMonth() + 1)}-${pad2(v.getDate())}` : v);
const plainBooking = (row) => ({ ...row, start_date: ymd(row.start_date), end_date: ymd(row.end_date) });

// Today's date in India, optionally shifted by whole days: "2026-12-20".
function istDate(offsetDays = 0) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date(Date.now() + offsetDays * 86400000));
}
const istHour = () => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false }).format(new Date())) % 24;
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

const BOOKING_LIST_SQL = `
  SELECT b.*, COALESCE(s.name, h.name) AS item_name
  FROM bookings b
  LEFT JOIN safaris s ON b.booking_type = 'safari' AND s.id = b.item_id
  LEFT JOIN hotels h ON b.booking_type = 'hotel' AND h.id = b.item_id`;

app.get("/api/bookings", authenticateToken, async (req, res) => {
  try {
    let q = BOOKING_LIST_SQL;
    let params = [];
    if (!req.user.isAdmin) { q += " WHERE b.user_id = ?"; params.push(req.user.id); }
    q += " ORDER BY b.created_at DESC";
    const r = await db.query(q, params);
    res.json(r.rows.map(plainBooking));
  } catch (err) { res.status(500).json({ error: "db error" }); }
});

// --- Spam protection for the booking form ---
// Tiny in-memory limiter: each rule allows `max` hits per `ms` for one key.
function makeLimiter(rules) {
  const hits = new Map();
  const longest = Math.max(...rules.map((r) => r.ms));
  setInterval(() => {
    const now = Date.now();
    for (const [k, list] of hits) {
      const kept = list.filter((t) => now - t < longest);
      if (kept.length) hits.set(k, kept); else hits.delete(k);
    }
  }, 10 * 60 * 1000).unref();
  return (key) => {
    const now = Date.now();
    const list = hits.get(key) || [];
    if (rules.some((r) => list.filter((t) => now - t < r.ms).length >= r.max)) return false;
    list.push(now);
    hits.set(key, list);
    return true;
  };
}
const MIN = 60 * 1000;
const bookingsPerVisitor = makeLimiter([{ ms: 10 * MIN, max: 5 }, { ms: 24 * 60 * MIN, max: 20 }]);
// Stops one inbox or phone being flooded with emails from many addresses.
const bookingsPerContact = makeLimiter([{ ms: 60 * MIN, max: 3 }, { ms: 24 * 60 * MIN, max: 8 }]);
const requestsPerVisitor = makeLimiter([{ ms: 10 * MIN, max: 5 }, { ms: 24 * 60 * MIN, max: 20 }]);
const messagesPerVisitor = makeLimiter([{ ms: 10 * MIN, max: 4 }, { ms: 24 * 60 * MIN, max: 15 }]);
const TOO_MANY = "Too many booking requests. Please wait a little, or WhatsApp us on +91 77425 40855.";

// Emails go out after the response is sent, so a slow or failing mail
// service never delays or breaks a booking.
function sendBookingEmailsInBackground(fn) {
  setImmediate(() => { fn().catch((e) => console.error("❌ Booking email error:", e.message)); });
}

// "Sun 20 Dec" for subject lines; reads the calendar day so timezones can't shift it.
function shortDate(v) {
  const d = v instanceof Date ? [v.getFullYear(), v.getMonth(), v.getDate()]
    : (String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/) || []).slice(1).map((x, i) => Number(x) - (i === 1 ? 1 : 0));
  if (d.length !== 3 || d.some(isNaN)) return "";
  return new Date(Date.UTC(d[0], d[1], d[2])).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).replace(/,/g, "");
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// A safari can be booked for today until its latest start (5:30–6:00 AM and
// 3:30–4:00 PM). Hours in India; keep in step with frontend/src/lib/slots.js.
const SLOT_CLOSES = { Morning: 6, Evening: 16 };

// Contact page: the message goes to the owner's Telegram (WhatsApp opens as well).
app.post("/api/contact", (req, res) => {
  const b = req.body || {};
  const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  if (text(b.company_website, 10)) { security.spamBlocked(); return res.status(201).json({ ok: true }); }
  const m = {
    name: text(b.name, 80), phone: text(b.phone, 30), topic: text(b.topic, 40),
    dates: text(b.dates, 80), guests: text(b.guests, 80), message: text(b.message, 1500),
  };
  if (!m.name || !m.message) return res.status(400).json({ error: "Please write your name and a message" });
  if (!messagesPerVisitor(clientIp(req))) {
    security.rateLimited();
    return res.status(429).json({ error: "Too many messages. Please WhatsApp us on +91 77425 40855." });
  }
  alerts.notify(alerts.contactText(m));
  res.status(201).json({ ok: true });
});

app.post("/api/bookings", async (req, res) => {
  try {
    let userId = null, userEmail = null, userName = null;
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token) {
        try {
            const decoded = jwt.verify(token, JWT_SECRET);
            userId = decoded.id;
            const userLookup = await db.query("SELECT email, name FROM users WHERE id = ?", [userId]);
            if (userLookup.rows.length > 0) {
                userEmail = userLookup.rows[0].email;
                userName = userLookup.rows[0].name;
            }
        } catch (e) {}
    }
    // Amount is never taken from the frontend; it is calculated below.
    const { booking_type, item_id, start_date, end_date, guests, contact, name, email, time_slot } = req.body;

    // Spam trap: a hidden field people never see. Bots fill it in, or submit
    // the form faster than a person could. Pretend it worked, save nothing.
    const formMs = Number(req.body.form_ms);
    if (String(req.body.company_website || "").trim() || (Number.isFinite(formMs) && formMs > 0 && formMs < 1500)) {
      console.warn(`🛡️ Booking spam blocked from ${clientIp(req)}`);
      security.spamBlocked();
      return res.status(201).json({ id: 0, status: "pending" });
    }
    const finalEmail = String(email || userEmail || "").trim();
    const finalName = String(name || userName || "").trim().slice(0, 120);
    if (!booking_type || !item_id || !start_date || !finalEmail) return res.status(400).json({ error: "Missing required fields" });
    if (booking_type !== "hotel" && booking_type !== "safari") return res.status(400).json({ error: "Invalid booking type" });
    if (!EMAIL_RE.test(finalEmail) || finalEmail.length > 254) return res.status(400).json({ error: "Please enter a valid email address" });
    if (!finalName) return res.status(400).json({ error: "Please enter your full name" });
    const phone = normalizePhone(contact);
    if (!phone) return res.status(400).json({ error: "Please enter a valid mobile number, with the right country code" });
    if (!DATE_RE.test(String(start_date)) || (end_date && !DATE_RE.test(String(end_date)))) {
      return res.status(400).json({ error: "Please choose valid dates" });
    }
    if (end_date && String(end_date) < String(start_date)) return res.status(400).json({ error: "Check-out must be after check-in" });
    if (String(start_date) < istDate(0)) return res.status(400).json({ error: "Please choose a date from today onwards" });
    let nights = 0;
    if (booking_type === "hotel") {
      if (!end_date || String(end_date) <= String(start_date)) return res.status(400).json({ error: "Check-out must be at least one day after check-in" });
      nights = daysBetween(String(start_date), String(end_date));
      if (nights > 30) return res.status(400).json({ error: "For stays longer than 30 nights, please WhatsApp us" });
    }
    const guestCount = Number(guests || 1);
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 50) return res.status(400).json({ error: "Please enter a valid number of guests" });
    const slot = booking_type === "safari" ? (["Morning", "Evening"].includes(time_slot) ? time_slot : null) : null;
    if (slot && String(start_date) === istDate(0) && istHour() >= SLOT_CLOSES[slot]) {
      return res.status(400).json({ error: `Today's ${slot.toLowerCase()} safari has already left. Please choose another time or day.` });
    }

    // 🔐 Calculate final payable amount on server
    const table = booking_type === "hotel" ? "hotels" : "safaris";
    const item = await db.query(`SELECT name, price, discount_percent FROM ${table} WHERE id = ?`, [item_id]);
    if (!item.rows.length) {
      return res.status(400).json({ error: `Invalid ${booking_type} selected` });
    }
    const { name: itemName, price, discount_percent = 0 } = item.rows[0];
    const unitPrice = Math.round(price - (price * (discount_percent || 0)) / 100);
    // Stays: price is per night -> total for all nights.
    // Safaris: price is per jeep (up to 7 people) -> total for all jeeps.
    const jeeps = Math.max(1, Math.ceil(guestCount / 7));
    const finalAmount = booking_type === "hotel" ? unitPrice * nights : unitPrice * jeeps;

    if (!bookingsPerVisitor(clientIp(req)) || !bookingsPerContact(finalEmail.toLowerCase()) || !bookingsPerContact(phone)) {
      console.warn(`🛡️ Booking rate limit hit from ${clientIp(req)}`);
      security.rateLimited();
      return res.status(429).json({ error: TOO_MANY });
    }

    const userType = userId ? 'member' : 'guest';
    const q = `
      INSERT INTO bookings 
      (booking_type, item_id, start_date, end_date, guests, contact, name, email, status, user_id, time_slot, amount, created_at, user_type)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, NOW(), ?)
    `;
    const values = [
      booking_type,
      item_id,
      start_date,
      end_date || null,
      guestCount,
      phone,
      finalName,
      finalEmail,
      userId,
      slot,
      finalAmount,
      userType
    ];
    const r = await db.query(q, values);
    const bookingId = r.rows.insertId;

    const booking = {
      id: bookingId, booking_type, item_name: itemName, start_date, end_date: end_date || null,
      time_slot: slot, guests: guestCount, contact: phone, name: finalName, email: finalEmail,
      amount: finalAmount, user_type: userType,
    };
    alerts.notify(telegram.bookingText({ ...booking, nights })); // first, so a slow email never delays it
    sendBookingEmailsInBackground(async () => {
      const kind = booking_type === "safari" ? "Safari" : "Stay";
      await sendNotification(finalEmail, `We've got your ${kind.toLowerCase()} request – ${itemName || kind}, ${shortDate(start_date)} (#${bookingId})`, generateBookingEmail(booking));
      await sendNotification(ADMIN_EMAIL, `New ${kind.toLowerCase()} booking #${bookingId} – ${finalName}, ${shortDate(start_date)}${slot ? ` ${slot}` : ''}`, generateAdminBookingAlert(booking));
    });

    res.status(201).json({ id: bookingId, ...req.body, contact: phone, email: finalEmail, status: "pending", amount: finalAmount });
  } catch (err) { console.error("❌ Booking create error:", err.message); res.status(500).json({ error: "Could not save your booking. Please try again." }); }
});

const BOOKING_STATUSES = ["pending", "confirmed", "cancelled"];

async function bookingWithItem(id) {
  const r = await db.query(`${BOOKING_LIST_SQL} WHERE b.id = ?`, [id]);
  return r.rows.length ? plainBooking(r.rows[0]) : null;
}

app.patch("/api/bookings/:id/status", requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!BOOKING_STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status" });
    // Optional extras the admin can type: exact pickup time when confirming,
    // a reason when rejecting / cancelling. Both go into the guest's email.
    const pickupTime = String(req.body.pickup_time || "").trim().slice(0, 40);
    const reason = String(req.body.reason || "").trim().slice(0, 300);

    const before = await bookingWithItem(req.params.id);
    if (!before) return res.status(404).json({ error: "Booking not found" });
    const wasStatus = before.status;

    const sets = ["status = ?"], params = [status];
    if (status === "confirmed") {
      if (pickupTime) { sets.push("pickup_time = ?"); params.push(pickupTime); }
      // Confirmed today or the day before: this email already is the reminder.
      if (wasStatus !== "confirmed" && before.start_date <= istDate(1)) sets.push("reminder_sent_at = NOW()");
    }
    if (status === "cancelled" && reason) { sets.push("cancel_reason = ?"); params.push(reason); }
    await db.query(`UPDATE bookings SET ${sets.join(", ")} WHERE id = ?`, [...params, req.params.id]);
    const booking = await bookingWithItem(req.params.id);

    // Notify only when the status really changes, so a double click never sends twice.
    if (status !== wasStatus && booking.email) {
      sendBookingEmailsInBackground(async () => {
        const kind = booking.booking_type === "safari" ? "safari" : "stay";
        if (status === "confirmed") {
          await sendNotification(booking.email, `Confirmed ✓ Your ${kind} on ${shortDate(booking.start_date)}${booking.pickup_time ? `, pickup ${booking.pickup_time}` : ''} (#${booking.id})`, generateFinalConfirmationEmail(booking));
        } else if (status === "cancelled") {
          const rejected = wasStatus === "pending";
          await sendNotification(booking.email,
            rejected ? `Update on your ${kind} request for ${shortDate(booking.start_date)} (#${booking.id})` : `Your ${kind} on ${shortDate(booking.start_date)} is cancelled (#${booking.id})`,
            generateCancellationEmail(booking, { rejected, reason }));
        }
      });
    }
    res.json(booking);
  } catch (err) { console.error("❌ Booking status error:", err.message); res.status(500).json({ error: "Internal Server Error" }); }
});

// Set or change the pickup time of a confirmed safari; the guest gets an updated confirmation.
app.patch("/api/bookings/:id/pickup", requireAdmin, async (req, res) => {
  try {
    const pickupTime = String(req.body.pickup_time || "").trim().slice(0, 40);
    if (!pickupTime) return res.status(400).json({ error: "Please enter a pickup time" });
    const before = await bookingWithItem(req.params.id);
    if (!before) return res.status(404).json({ error: "Booking not found" });
    if (before.status !== "confirmed") return res.status(400).json({ error: "Confirm the booking first" });
    await db.query("UPDATE bookings SET pickup_time = ? WHERE id = ?", [pickupTime, req.params.id]);
    const booking = await bookingWithItem(req.params.id);
    if (booking.email) {
      sendBookingEmailsInBackground(() => sendNotification(booking.email,
        `Pickup time: ${pickupTime} on ${shortDate(booking.start_date)} (#${booking.id})`,
        generateFinalConfirmationEmail(booking, { updated: true })));
    }
    res.json(booking);
  } catch (err) { console.error("❌ Pickup update error:", err.message); res.status(500).json({ error: "Internal Server Error" }); }
});

// --- Review request, the day after ---
// The day after a confirmed safari (or the day after check-out for a stay),
// the guest gets one email asking for an honest review, with a personal link
// that opens our review form already filled in. review_request_sent_at makes
// sure it goes once. Not sent if they already wrote a review, or if the same
// email was asked in the last 30 days (safari + stay on one trip = one email).
// Turn it off with REVIEW_REQUESTS=off in backend.env.
// GOOGLE_REVIEW_URL in backend.env adds a "Review us on Google" button.

// Personal link token: "<booking id>.<signature>". Only our server can make
// one, so it proves the person really booked with us.
const inviteSig = (id) => crypto.createHmac("sha256", `${JWT_SECRET}:review-invite`).update(String(id)).digest("base64url").slice(0, 24);
const inviteToken = (id) => `${id}.${inviteSig(id)}`;
async function inviteBooking(token) {
  const m = typeof token === "string" && token.match(/^(\d{1,10})\.([\w-]{24})$/);
  if (!m) return null;
  const a = Buffer.from(inviteSig(m[1])), b = Buffer.from(m[2]);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const r = await db.query(`${BOOKING_LIST_SQL} WHERE b.id = ? AND b.status = 'confirmed'`, [m[1]]);
  return r.rows.length ? plainBooking(r.rows[0]) : null;
}
const reviewLink = (id) => `${telegram.SITE}/?review=${encodeURIComponent(inviteToken(id))}`;

// Same idea for an email address (Admin > Email review requests):
// "m.<email in base64url>.<signature>". Fills in the form, nothing more.
const emailSig = (email, purpose) => crypto.createHmac("sha256", `${JWT_SECRET}:${purpose}`).update(String(email).toLowerCase()).digest("base64url").slice(0, 24);
const emailToken = (email) => `m.${Buffer.from(String(email).toLowerCase()).toString("base64url")}.${emailSig(email, "review-email")}`;
function emailFromToken(token) {
  const m = typeof token === "string" && token.match(/^m\.([\w-]{4,400})\.([\w-]{24})$/);
  if (!m) return null;
  const email = Buffer.from(m[1], "base64url").toString("utf8");
  const a = Buffer.from(emailSig(email, "review-email")), b = Buffer.from(m[2]);
  return EMAIL_RE.test(email) && a.length === b.length && crypto.timingSafeEqual(a, b) ? email : null;
}

async function sendReviewRequest(b) {
  const googleUrl = String(process.env.GOOGLE_REVIEW_URL || "").trim();
  const subject = b.booking_type === "safari" ? "How was your Jawai safari?" : "How was your stay in Jawai?";
  return sendNotification(b.email, subject,
    generateReviewRequestEmail(b, { link: reviewLink(b.id), googleUrl: /^https:\/\//.test(googleUrl) ? googleUrl : "" }));
}

const [ASK_FROM, ASK_UNTIL] = String(process.env.REVIEW_REQUEST_HOURS || "10-20").split("-").map(Number);
async function sendDueReviewRequests() {
  if (String(process.env.REVIEW_REQUESTS || "").toLowerCase() === "off") return;
  const hour = istHour();
  if (!(hour >= ASK_FROM && hour < ASK_UNTIL)) return;
  // Finished 1 to 3 days ago (the extra days catch up after a server restart).
  const from = istDate(-3), until = istDate(-1);
  const due = await db.query(
    `${BOOKING_LIST_SQL} WHERE b.status = 'confirmed' AND b.review_request_sent_at IS NULL
       AND b.email IS NOT NULL AND b.email <> ''
       AND ((b.booking_type = 'safari' AND b.start_date BETWEEN ? AND ?)
         OR (b.booking_type = 'hotel' AND COALESCE(b.end_date, b.start_date) BETWEEN ? AND ?))
     ORDER BY b.id LIMIT 50`,
    [from, until, from, until]
  );
  for (const row of due.rows) {
    // Claim it first, so two runs can never both send.
    const claim = await db.query("UPDATE bookings SET review_request_sent_at = NOW() WHERE id = ? AND review_request_sent_at IS NULL", [row.id]);
    if (!claim.rows.affectedRows) continue;
    const b = plainBooking(row);
    const email = String(b.email).trim().toLowerCase();
    const already = await db.query(
      `SELECT (SELECT COUNT(*) FROM reviews WHERE LOWER(guest_email) = ? AND created_at >= ?) AS reviewed,
              (SELECT COUNT(*) FROM bookings WHERE LOWER(email) = ? AND id <> ? AND review_request_sent_at >= NOW() - INTERVAL 30 DAY) AS asked,
              (SELECT COUNT(*) FROM email_unsubscribes WHERE email = ?) AS unsubscribed`,
      [email, row.created_at, email, row.id, email]
    );
    const x = already.rows[0];
    if (Number(x.reviewed) || Number(x.asked) || Number(x.unsubscribed)) continue; // marked as done, nothing sent
    const ok = await sendReviewRequest(b);
    if (!ok) await db.query("UPDATE bookings SET review_request_sent_at = NULL WHERE id = ?", [row.id]); // try again next round
  }
}
const runReviewRequests = () => sendDueReviewRequests().catch((e) => console.error("❌ Review request job error:", e.message));
setTimeout(runReviewRequests, 2 * 60 * 1000);
setInterval(runReviewRequests, 30 * 60 * 1000);

// Admin: ask a past guest by hand (e.g. guests from before this email existed).
app.post("/api/admin/bookings/:id/review-request", requireAdmin, async (req, res) => {
  try {
    const r = await db.query(`${BOOKING_LIST_SQL} WHERE b.id = ?`, [req.params.id]);
    if (!r.rows.length) return res.status(404).json({ error: "Booking not found" });
    const b = plainBooking(r.rows[0]);
    if (b.status !== "confirmed") return res.status(400).json({ error: "Only confirmed bookings can be asked for a review" });
    if (!b.email) return res.status(400).json({ error: "This booking has no email address" });
    if (b.start_date > istDate(0)) return res.status(400).json({ error: "This booking has not happened yet" });
    const ok = await sendReviewRequest(b);
    if (!ok) return res.status(502).json({ error: "The email could not be sent. Please try again later." });
    await db.query("UPDATE bookings SET review_request_sent_at = NOW() WHERE id = ?", [b.id]);
    res.json({ ...b, review_request_sent_at: new Date().toISOString() });
  } catch (err) {
    console.error("❌ Review request failed:", err.message);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// The review form asks this to fill itself in from a personal link.
app.get("/api/reviews/invite", async (req, res) => {
  try {
    res.set("Cache-Control", "no-store");
    const email = emailFromToken(req.query.t);
    if (email) {
      const who = await db.query(
        `SELECT name, (status = 'confirmed' AND start_date <= ?) AS done FROM bookings WHERE LOWER(email) = ?
         ORDER BY done DESC, id DESC LIMIT 1`, [istDate(0), email]);
      const user = who.rows.length ? null : (await db.query("SELECT name FROM users WHERE LOWER(email) = ? LIMIT 1", [email])).rows[0];
      return res.json({ name: who.rows[0]?.name || user?.name || "", email, verified: Boolean(Number(who.rows[0]?.done)) });
    }
    const b = await inviteBooking(req.query.t);
    if (!b) return res.status(404).json({ error: "This review link is not valid" });
    res.json({
      verified: true,
      name: b.name || "",
      email: b.email || "",
      item_type: b.booking_type === "hotel" ? "hotel" : "safari",
      item_id: b.item_id,
      item_name: b.item_name || null,
      visit_month: String(b.start_date || "").slice(0, 7),
    });
  } catch (err) {
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// ---------------------------------------------------------------------------
// Admin > Email: write an email and send it to any addresses (guests with or
// without an account). Two kinds:
//   review - "Would you review us?" with stars and a personal link
//   custom - your own heading, message and optional button
// Every email goes to one person (nobody sees the other addresses), from
// EMAIL_USER (info@...), with an unsubscribe link. Unsubscribed addresses
// are skipped. Big lists are sent in the background, ~2 per second, and the
// result of each email is kept in email_log.
// ---------------------------------------------------------------------------
const MAX_RECIPIENTS = Number(process.env.EMAIL_MAX_RECIPIENTS) || 100;
const API_PUBLIC = (process.env.API_PUBLIC_URL
  || (process.env.RAILWAY_PUBLIC_DOMAIN && `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`)
  || "https://api.jawaiunfiltered.com").replace(/\/+$/, "");
const unsubscribeUrl = (email) =>
  `${API_PUBLIC}/api/email/unsubscribe?e=${encodeURIComponent(String(email).toLowerCase())}&t=${emailSig(email, "unsubscribe")}`;
let emailBatchRunning = false;

// db.query can't take a list for "IN (?)"; pool.query can (escaped the same way).
const queryList = async (sql, params) => ({ rows: (await db.pool.query(sql, params))[0] });

// Known names, so the email can say "Hi Priya".
async function namesFor(emails) {
  const names = new Map();
  if (!emails.length) return names;
  const u = await queryList("SELECT LOWER(email) AS email, name FROM users WHERE LOWER(email) IN (?)", [emails]);
  for (const r of u.rows) if (r.name) names.set(r.email, r.name);
  const b = await queryList("SELECT LOWER(email) AS email, name FROM bookings WHERE LOWER(email) IN (?) ORDER BY id", [emails]);
  for (const r of b.rows) if (r.name) names.set(r.email, r.name); // the latest booking wins
  return names;
}

function buildAdminEmail(kind, form, email, name) {
  const unsub = unsubscribeUrl(email);
  if (kind === "review") {
    const googleUrl = String(process.env.GOOGLE_REVIEW_URL || "").trim();
    return generateAskReviewEmail({
      name, note: form.message, unsubscribeUrl: unsub,
      link: `${telegram.SITE}/?review=${encodeURIComponent(emailToken(email))}`,
      googleUrl: /^https:\/\//.test(googleUrl) ? googleUrl : "",
    });
  }
  return generateCustomEmail({
    name, heading: form.heading || form.subject, message: form.message,
    buttonLabel: form.buttonLabel, buttonUrl: form.buttonUrl, unsubscribeUrl: unsub,
  });
}

const sendAdminEmail = (kind, form, email, name) =>
  sendNotification(email, form.subject.replace(/\{name\}/gi, String(name || "").split(" ")[0] || "there"),
    buildAdminEmail(kind, form, email, name), {
      copy: false,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl(email)}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });

// People we have an email for: registered users and anyone who booked.
app.get("/api/admin/email/contacts", requireAdmin, async (req, res) => {
  try {
    const r = await db.query(`
      SELECT c.email, MAX(c.name) AS name, MAX(c.is_user) AS is_user, MAX(c.is_guest) AS is_guest,
             MAX(c.last_visit) AS last_visit, (u.email IS NOT NULL) AS unsubscribed
      FROM (
        SELECT LOWER(TRIM(email)) AS email, name, 1 AS is_user, 0 AS is_guest, NULL AS last_visit
          FROM users WHERE is_admin = 0
        UNION ALL
        SELECT LOWER(TRIM(email)), name, 0, 1, start_date
          FROM bookings WHERE status = 'confirmed' AND start_date <= ?
      ) c
      LEFT JOIN email_unsubscribes u ON u.email = c.email COLLATE utf8mb4_unicode_ci
      WHERE c.email IS NOT NULL AND c.email <> ''
      GROUP BY c.email, u.email
      ORDER BY MAX(c.last_visit) DESC, c.email`, [istDate(0)]);
    res.json(r.rows.map((x) => ({
      email: x.email, name: x.name || "", isUser: Boolean(Number(x.is_user)), isGuest: Boolean(Number(x.is_guest)),
      lastVisit: x.last_visit ? ymd(x.last_visit) : null, unsubscribed: Boolean(Number(x.unsubscribed)),
    })));
  } catch (err) {
    console.error("❌ Email contacts failed:", err.message);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get("/api/admin/email/log", requireAdmin, async (req, res) => {
  try {
    const r = await db.query("SELECT id, batch_id, to_email, subject, kind, status, created_at FROM email_log ORDER BY id DESC LIMIT 300");
    res.json({ sending: emailBatchRunning, rows: r.rows });
  } catch (err) { res.status(500).json({ error: "Internal Server Error" }); }
});

app.post("/api/admin/email/send", requireAdmin, async (req, res) => {
  const b = req.body || {};
  const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const kind = b.kind === "review" ? "review" : "custom";
  const form = {
    subject: text(b.subject, 150) || (kind === "review" ? "Would you review your Jawai trip?" : ""),
    heading: text(b.heading, 120),
    message: text(b.message, 5000),
    buttonLabel: text(b.buttonLabel, 40),
    buttonUrl: text(b.buttonUrl, 500),
  };
  if (form.subject.length < 3) return res.status(400).json({ error: "Please write a subject" });
  if (kind === "custom" && form.message.length < 10) return res.status(400).json({ error: "Please write the message" });
  if (form.buttonUrl && !/^https:\/\/[^\s"<>]+$/.test(form.buttonUrl)) return res.status(400).json({ error: "The button link must start with https://" });
  if (form.buttonUrl && !form.buttonLabel) return res.status(400).json({ error: "Please write the button text" });

  // Test: one copy to our own inbox, right now.
  if (b.test) {
    const ok = await sendAdminEmail(kind, form, ADMIN_EMAIL, "Jawai Unfiltered");
    return ok ? res.json({ test: true, to: ADMIN_EMAIL }) : res.status(502).json({ error: "The test email could not be sent" });
  }

  const raw = Array.isArray(b.recipients) ? b.recipients.join("\n") : String(b.recipients || "");
  const all = [...new Set(raw.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean))];
  const invalid = all.filter((e) => !EMAIL_RE.test(e) || e.length > 254);
  const emails = all.filter((e) => !invalid.includes(e));
  if (invalid.length) return res.status(400).json({ error: `These addresses don't look right: ${invalid.slice(0, 5).join(", ")}` });
  if (!emails.length) return res.status(400).json({ error: "Please add at least one email address" });
  if (emails.length > MAX_RECIPIENTS) return res.status(400).json({ error: `At most ${MAX_RECIPIENTS} people at a time` });
  if (emailBatchRunning) return res.status(409).json({ error: "Another email is still being sent. Please wait a minute." });

  try {
    const unsub = await queryList("SELECT email FROM email_unsubscribes WHERE email IN (?)", [emails]);
    const skip = new Set(unsub.rows.map((r) => r.email));
    const send = emails.filter((e) => !skip.has(e));
    const names = await namesFor(send);
    const batch = `${Date.now().toString(36)}`;
    const subjectLog = form.subject.slice(0, 200);
    for (const e of skip) {
      await db.query("INSERT INTO email_log (batch_id, to_email, subject, kind, status) VALUES (?, ?, ?, ?, 'skipped')", [batch, e, subjectLog, kind]);
    }
    res.json({ batch, sending: send.length, skipped: [...skip] });

    emailBatchRunning = true;
    let sent = 0, failed = 0;
    try {
      for (const e of send) {
        const ok = await sendAdminEmail(kind, form, e, names.get(e) || "");
        ok ? sent++ : failed++;
        await db.query("INSERT INTO email_log (batch_id, to_email, subject, kind, status) VALUES (?, ?, ?, ?, ?)",
          [batch, e, subjectLog, kind, ok ? "sent" : "failed"]).catch(() => {});
        await new Promise((r) => setTimeout(r, 600)); // stay under the email service's speed limit
      }
    } finally {
      emailBatchRunning = false;
    }
    if (send.length > 1) {
      telegram.alertInBackground(telegram.lines(
        `📧 <b>Email sent from Admin</b>: ${telegram.esc(form.subject)}`,
        `${sent} sent${failed ? `, ${failed} failed` : ""}${skip.size ? `, ${skip.size} skipped (unsubscribed)` : ""}`
      ));
    }
  } catch (err) {
    emailBatchRunning = false;
    console.error("❌ Admin email failed:", err.message);
    if (!res.headersSent) res.status(500).json({ error: "Internal Server Error" });
  }
});

// Unsubscribe link in every Admin > Email message. Mail apps may also POST
// here directly ("one-click unsubscribe").
async function unsubscribe(req, res) {
  const email = String(req.query.e || "").trim().toLowerCase();
  const sig = String(req.query.t || "");
  const good = EMAIL_RE.test(email) && sig.length === 24 &&
    crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(emailSig(email, "unsubscribe")));
  if (good) await db.query("INSERT IGNORE INTO email_unsubscribes (email) VALUES (?)", [email]).catch(() => {});
  if (req.method === "POST") return res.status(good ? 200 : 400).end();
  res.status(good ? 200 : 400).type("html").send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Jawai Unfiltered</title></head>
<body style="margin:0;background:#faf5ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#2b2420;">
<div style="max-width:480px;margin:60px auto;padding:28px;background:#fff;border-radius:16px;border:1px solid #efe3cf;text-align:center;">
<div style="font-size:30px;">&#128006;</div><h1 style="font-family:Georgia,serif;font-size:24px;">${good ? "You are unsubscribed" : "This link is not valid"}</h1>
<p style="color:#7a6f66;line-height:1.5;">${good ? "We won't send you these emails again. Booking emails (confirmations, reminders) still reach you if you book with us." : "Please reply to any of our emails and we will remove you by hand."}</p>
<p><a href="${telegram.SITE}" style="color:#b85614;font-weight:700;">Back to Jawai Unfiltered</a></p></div></body></html>`);
}
app.get("/api/email/unsubscribe", unsubscribe);
app.post("/api/email/unsubscribe", unsubscribe);

// --- Day-before safari reminders ---
// Every 15 minutes between 10 AM and 9 PM (India time), email guests whose
// confirmed safari is tomorrow. reminder_sent_at makes sure it goes once.
// The hours can be changed with REMINDER_HOURS=10-21 in backend.env.
const [REMIND_FROM, REMIND_UNTIL] = String(process.env.REMINDER_HOURS || "10-21").split("-").map(Number);
async function sendDueReminders() {
  const hour = istHour();
  if (!(hour >= REMIND_FROM && hour < REMIND_UNTIL)) return;
  const due = await db.query(
    `${BOOKING_LIST_SQL} WHERE b.booking_type = 'safari' AND b.status = 'confirmed'
       AND b.start_date = ? AND b.reminder_sent_at IS NULL AND b.email IS NOT NULL AND b.email <> ''`,
    [istDate(1)]
  );
  for (const row of due.rows) {
    // Claim it first, so two runs can never both send.
    const claim = await db.query("UPDATE bookings SET reminder_sent_at = NOW() WHERE id = ? AND reminder_sent_at IS NULL", [row.id]);
    if (!claim.rows.affectedRows) continue;
    const b = plainBooking(row);
    const ok = await sendNotification(b.email, `Reminder: your safari is tomorrow${b.pickup_time ? `, pickup ${b.pickup_time}` : ''} (#${b.id})`, generateReminderEmail(b));
    if (!ok) await db.query("UPDATE bookings SET reminder_sent_at = NULL WHERE id = ?", [row.id]); // try again next round
  }
}
const runReminders = () => sendDueReminders().catch((e) => console.error("❌ Reminder job error:", e.message));
setTimeout(runReminders, 60 * 1000);
setInterval(runReminders, 15 * 60 * 1000);

// Morning brief, evening plan, follow-up nudges, weekly report, security summary.
const dailyJobs = startDailyJobs({ db, istDate, plainBooking, BOOKING_LIST_SQL });

// --- Google index report (Admin > Indexing) ---
// Daily check of every sitemap page with the Search Console URL Inspection
// API. See services/indexStatus.js for the settings it needs.
const indexReport = require("./services/indexStatus")({ db, istDate, istHour });

app.get("/api/admin/index-status", requireAdmin, async (req, res) => {
  try {
    const configured = indexReport.configured();
    const rows = (await db.query(`SELECT url, status, verdict, coverage_state, indexing_state, page_fetch, robots_txt, google_canonical,
            last_crawl, indexed_since, in_sitemap, checked_at, error FROM index_status ORDER BY in_sitemap DESC, url`)).rows;
    res.json({
      configured, siteUrl: indexReport.siteUrl(), running: indexReport.running(), lastError: indexReport.lastError(),
      rows: rows.map((r) => ({ ...r, in_sitemap: Boolean(r.in_sitemap), indexed_since: r.indexed_since ? ymd(r.indexed_since) : null })),
    });
  } catch (err) {
    // Table not made yet (first start) or similar.
    res.json({ configured: indexReport.configured(), siteUrl: indexReport.siteUrl(), running: false, lastError: err.message, rows: [] });
  }
});

// "Check now": runs in the background (about 20 seconds for 40 pages).
app.post("/api/admin/index-status/check", requireAdmin, (req, res) => {
  if (!indexReport.configured()) return res.status(400).json({ error: "Google Search Console is not connected yet. See the setup steps on this page." });
  if (indexReport.running()) return res.status(409).json({ error: "A check is already running" });
  indexReport.checkAll()
    .then(async (result) => {
      const text = await indexReport.reportText(result, { full: true });
      if (text) telegram.alertInBackground(text, "server");
    })
    .catch((e) => console.error("❌ Index check failed:", e.message));
  res.json({ started: true });
});

app.delete("/api/bookings/:id", authenticateToken, async (req, res) => {
  try {
    const check = await db.query("SELECT * FROM bookings WHERE id = ?", [req.params.id]);
    if (!check.rows.length) return res.status(404).json({ error: "Booking not found" });
    if (!req.user.isAdmin && check.rows[0].user_id !== req.user.id) return res.status(403).json({ error: "Forbidden" });
    const removed = req.user.isAdmin ? null : await bookingWithItem(req.params.id);
    await db.query("DELETE FROM bookings WHERE id = ?", [req.params.id]);
    if (removed && removed.status !== "cancelled") alerts.notify(telegram.guestCancelText(removed));
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: "db error" }); }
});

// --- REVIEWS ---
// ---------------------------------------------------------------------------
// Guest reviews
//   - Anyone can write one (no login): name, email (never shown), star rating,
//     text, month of visit, which safari / stay, up to 3 photos.
//   - Every review waits for an admin to approve it (spam check only: genuine
//     reviews are approved whether they are good or bad).
//   - "Verified guest" is set automatically when the email matches a confirmed
//     booking that has already happened.
// ---------------------------------------------------------------------------
const REVIEW_TYPES = ["safari", "hotel", "general"];
const reviewsPerVisitor = makeLimiter([{ ms: 60 * MIN, max: 3 }, { ms: 24 * 60 * MIN, max: 6 }]);
const reviewsPerEmail = makeLimiter([{ ms: 24 * 60 * MIN, max: 2 }]);
const reviewPhotosPerVisitor = makeLimiter([{ ms: 60 * MIN, max: 12 }, { ms: 24 * 60 * MIN, max: 30 }]);
const REVIEW_PHOTO = /^\/uploads\/rv-[\w.-]+\.webp$/;

// "Aditya Singh" -> "Aditya S." (first name and initial only, for privacy)
function publicName(full) {
  const parts = String(full || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Guest";
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
}

function publicReview(r) {
  const row = normalizeImages({ ...r });
  return {
    id: row.id,
    name: publicName(row.guest_name || row.user_name),
    rating: row.rating,
    comment: row.comment,
    images: (row.images || []).filter((x) => typeof x === "string" && x.startsWith("/uploads/")).slice(0, 3),
    visit_month: row.visit_month,
    item_type: row.item_type,
    item_id: row.item_id,
    item_name: row.item_name || null,
    item_slug: row.item_slug || null,
    verified: Boolean(row.verified),
    reply: row.reply || null,
    created_at: row.created_at,
  };
}

const REVIEW_SELECT = `
  SELECT r.*, u.name AS user_name,
         COALESCE(s.name, h.name) AS item_name, COALESCE(s.slug, h.slug) AS item_slug
  FROM reviews r
  LEFT JOIN users u ON u.id = r.user_id
  LEFT JOIN safaris s ON r.item_type = 'safari' AND s.id = r.item_id
  LEFT JOIN hotels h ON r.item_type = 'hotel' AND h.id = r.item_id`;

// Approved reviews, newest first. ?type=safari&itemId=2 for one safari / stay.
app.get("/api/reviews", async (req, res) => {
  try {
    const { type, itemId } = req.query;
    const one = REVIEW_TYPES.includes(type) && itemId != null;
    const cacheKey = one ? `reviews_${type}_${itemId}` : "reviews_all";
    const cached = myCache.get(cacheKey);
    if (cached) return res.json(cached);
    const r = one
      ? await db.query(`${REVIEW_SELECT} WHERE r.status = 'approved' AND r.item_type = ? AND r.item_id = ? ORDER BY r.created_at DESC LIMIT 100`, [type, String(itemId)])
      : await db.query(`${REVIEW_SELECT} WHERE r.status = 'approved' ORDER BY r.created_at DESC LIMIT 100`);
    const rows = r.rows.map(publicReview);
    myCache.set(cacheKey, rows);
    res.json(rows);
  } catch (err) {
    console.error("❌ Fetch reviews failed:", err);
    res.status(500).json({ error: "Could not load reviews" });
  }
});

// Photo for a review (no login). Limited per visitor; only shown once the
// review is approved.
app.post("/api/reviews/photo", (req, res, next) => {
  if (!reviewPhotosPerVisitor(clientIp(req))) {
    security.rateLimited();
    return res.status(429).json({ error: "Too many photos. Please try again later." });
  }
  next();
}, uploadPhoto, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No photo uploaded" });
  try {
    const name = await optimizePhoto(req.file.path, "rv");
    res.json({ url: `/uploads/${name}` });
  } catch (err) {
    res.status(400).json({ error: "Could not read that photo. Please try a JPG, PNG or WebP." });
  } finally {
    fs.promises.unlink(req.file.path).catch(() => {});
  }
});

app.post("/api/reviews", async (req, res) => {
  const b = req.body || {};
  // Bots fill every field, people never see this one.
  if (b.website) return res.status(201).json({ ok: true });
  const clean = (v, max) => (typeof v === "string" ? v.trim().replace(/\s+\n/g, "\n").slice(0, max) : "");
  const name = clean(b.name, 80);
  const email = clean(b.email, 254).toLowerCase();
  const comment = clean(b.comment, 2000);
  const rating = Number(b.rating);
  const itemType = REVIEW_TYPES.includes(b.item_type) ? b.item_type : "general";
  const itemId = itemType === "general" ? 0 : Number(b.item_id);
  const visitMonth = clean(b.visit_month, 7);
  const images = (Array.isArray(b.images) ? b.images : []).filter((x) => typeof x === "string" && REVIEW_PHOTO.test(x)).slice(0, 3);

  if (name.length < 2) return res.status(400).json({ error: "Please enter your name" });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "Please enter a valid email address" });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: "Please choose a star rating" });
  if (comment.length < 20) return res.status(400).json({ error: "Please write at least a sentence about your experience (20 characters)" });
  if (!b.consent) return res.status(400).json({ error: "Please confirm this review is about your own experience" });
  if (visitMonth && (!/^\d{4}-(0[1-9]|1[0-2])$/.test(visitMonth) || visitMonth > istDate(0).slice(0, 7))) {
    return res.status(400).json({ error: "Please choose the month of your visit" });
  }
  if (itemType !== "general" && !(Number.isInteger(itemId) && itemId > 0)) {
    return res.status(400).json({ error: "Please choose what you are reviewing" });
  }
  if (!reviewsPerVisitor(clientIp(req)) || !reviewsPerEmail(email)) {
    security.rateLimited();
    return res.status(429).json({ error: "You have already sent a review recently. Thank you!" });
  }
  try {
    if (itemType !== "general") {
      const exists = await db.query(`SELECT id FROM ${itemType === "safari" ? "safaris" : "hotels"} WHERE id = ?`, [itemId]);
      if (!exists.rows.length) return res.status(400).json({ error: "Please choose what you are reviewing" });
    }
    // Verified guest: a confirmed booking under this email that has already
    // happened, or a valid personal link from our review request email
    // (they may have typed a different email this time).
    const booked = await db.query(
      "SELECT id FROM bookings WHERE LOWER(email) = ? AND status = 'confirmed' AND start_date <= ? LIMIT 1",
      [email, istDate(0)]
    );
    const invited = await inviteBooking(b.invite);
    const verified = booked.rows.length > 0 || invited ? 1 : 0;
    // Logged-in visitors: link the review to their account.
    let userId = null;
    const token = (req.headers.authorization || "").split(" ")[1];
    if (token) {
      try { userId = jwt.verify(token, JWT_SECRET).id || null; } catch { /* guest */ }
    }
    const r = await db.query(
      `INSERT INTO reviews (user_id, item_type, item_id, rating, comment, images, guest_name, guest_email, status, visit_month, verified, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, NOW())`,
      [userId, itemType, itemId, rating, comment, JSON.stringify(images), name, email, visitMonth || null, verified]
    );
    alerts.notify(telegram.lines(
      `⭐ <b>New review waiting for approval</b> (${"★".repeat(rating)}${"☆".repeat(5 - rating)})`,
      `${telegram.esc(name)}${verified ? " · verified guest" : ""}`,
      telegram.esc(comment.slice(0, 200)),
      `Approve it: ${telegram.SITE}/admin/reviews`
    ));
    res.status(201).json({ id: r.rows.insertId, verified: Boolean(verified) });
  } catch (err) {
    console.error("❌ Create review failed:", err);
    res.status(500).json({ error: "Could not send your review. Please try again." });
  }
});

// --- ADMIN ---
app.post("/api/admin/hotels", requireAdmin, async (req, res) => {
  try {
    const { name, city_slug, price, discount_percent = 0, rating, images, description, slug } = req.body;
    let baseSlug = slug || slugify(name || "hotel") + "-" + Date.now();
    let imgs = JSON.stringify(Array.isArray(images) ? images : (images ? [images] : []));
    const q = `INSERT INTO hotels (name, slug, city_slug, description, price, discount_percent, rating, images, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`;
    const r = await db.query(q, [name, baseSlug, city_slug, description, price, discount_percent, rating, imgs]);
   
    myCache.flushAll(); 
    res.json({
      id: r.rows.insertId,
      images: JSON.parse(imgs),
      ...req.body
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post("/api/admin/safaris", requireAdmin, async (req, res) => {
  try {
    const { name, title, city_slug, price, discount_percent = 0, duration, images, description } = req.body;

    const finalTitle = title || name;
    if (!finalTitle) {
      return res.status(400).json({ error: "Safari title is required" });
    }

    // ✅ generate slug BEFORE insert
    const slug = await generateUniqueSlug("safaris", finalTitle);

    const imgs = JSON.stringify(
      Array.isArray(images) ? images : (images ? [images] : [])
    );

    const q = `
      INSERT INTO safaris
      (city_slug, name, slug, duration, price, discount_percent, description, images, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
    `;

    const r = await db.query(q, [
      city_slug,
      finalTitle,
      slug,
      duration,
      price,
      discount_percent,
      description,
      imgs
    ]);

    res.json({
      id: r.rows.insertId,
      slug,
      success: true
    });
    myCache.flushAll();

  } catch (err) {
    console.error("❌ Create safari failed:", err);
    res.status(500).json({ error: err.message });
  }
});

// --- ADMIN: edit a safari / hotel ---
// Only the fields sent are changed. The slug (the page's web address) never
// changes on edit, so links already shared or indexed by Google keep working.
const EDITABLE = {
  safaris: ["name", "city_slug", "duration", "price", "discount_percent", "description", "images"],
  hotels: ["name", "city_slug", "price", "discount_percent", "rating", "description", "images"],
};
const SELECT_ONE = {
  safaris: "SELECT id, name, slug, city_slug, duration, description, price, discount_percent, images, created_at FROM safaris WHERE id = ?",
  hotels: "SELECT id, name, slug, city_slug, description, price, discount_percent, rating, images, created_at FROM hotels WHERE id = ?",
};

// Returns { sets, values } for the UPDATE, or { error } for a bad value.
function editValues(table, body) {
  const input = { ...body };
  if (input.name === undefined && input.title !== undefined) input.name = input.title;
  const sets = [];
  const values = [];
  for (const field of EDITABLE[table]) {
    if (input[field] === undefined) continue;
    let v = input[field];
    switch (field) {
      case "name":
        v = String(v ?? "").trim();
        if (!v) return { error: "Name is required" };
        if (v.length > 255) return { error: "Name is too long" };
        break;
      case "city_slug":
      case "duration":
        v = v === null ? null : String(v).trim().slice(0, field === "duration" ? 100 : 255) || null;
        break;
      case "description":
        v = v === null ? null : String(v).trim() || null;
        break;
      case "price":
        if (v === null || v === "") { v = null; break; }
        v = Number(v);
        if (!Number.isInteger(v) || v < 0) return { error: "Price must be a whole number of rupees" };
        break;
      case "discount_percent":
        v = Number(v || 0);
        if (!Number.isInteger(v) || v < 0 || v > 100) return { error: "Discount must be between 0 and 100" };
        break;
      case "rating":
        if (v === null || v === "") { v = null; break; }
        v = Number(v);
        if (!Number.isFinite(v) || v < 0 || v > 5) return { error: "Rating must be between 0 and 5" };
        break;
      case "images": {
        const list = Array.isArray(v) ? v : [];
        const clean = list.map((s) => String(s).trim()).filter(Boolean);
        if (clean.length > 30) return { error: "Too many photos (30 at most)" };
        // Uploaded, a link, or a photo that is part of the website itself ("/opt-1.webp").
        if (clean.some((s) => !/^(\/uploads\/|https:\/\/|\/[\w.-]+\.(webp|jpe?g|png)$)/i.test(s) || s.length > 500)) {
          return { error: "Photos must be uploaded files or https:// links" };
        }
        v = JSON.stringify(clean);
        break;
      }
    }
    sets.push(`${field} = ?`);
    values.push(v);
  }
  return { sets, values };
}

for (const table of ["safaris", "hotels"]) {
  app.put(`/api/admin/${table}/:id`, requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "Bad id" });
    const { sets, values, error } = editValues(table, req.body || {});
    if (error) return res.status(400).json({ error });
    if (!sets.length) return res.status(400).json({ error: "Nothing to change" });
    try {
      const r = await db.query(`UPDATE ${table} SET ${sets.join(", ")} WHERE id = ?`, [...values, id]);
      if (!r.rows.affectedRows) return res.status(404).json({ error: "Not found" });
      myCache.flushAll();
      const updated = await db.query(SELECT_ONE[table], [id]);
      res.json(normalizeImages(updated.rows[0]));
    } catch (err) {
      console.error(`❌ Edit ${table} failed:`, err);
      res.status(500).json({ error: "Could not save the changes" });
    }
  });
}

// ---------------------------------------------------------------------------
// Recent sightings: a short log of what guests saw, newest first. Anyone can
// read it; only admins add or remove entries.
// ---------------------------------------------------------------------------
const SIGHTING_TIMES = ["morning", "evening", "other"];
const SIGHTING_COLUMNS = "id, title, DATE_FORMAT(seen_on, '%Y-%m-%d') AS seen_on, time_of_day, area, note, image, leopard";
// "Leopard mother with 2 cubs!" -> "leopard-mother-with-2-cubs"
const fileSlug = (v, max = 50) => String(v || "").toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "")
  .replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, max).replace(/-+$/, "");

// Give a sighting photo a name that says what it shows (Google Images reads
// file names): /uploads/opt-123.webp -> /uploads/leopard-mother-jawai-perwa-2026-12-14-7.webp
async function nameSightingPhoto(image, { id, title, area, seenOn }) {
  const m = /^\/uploads\/([\w.-]+?)(\.\w+)$/.exec(image || "");
  if (!m) return image;
  const name = [fileSlug(title), "jawai", fileSlug(area, 30), seenOn, id].filter(Boolean).join("-") + m[2].toLowerCase();
  const from = path.join(UPLOAD_DIR, m[1] + m[2]);
  const to = path.join(UPLOAD_DIR, name);
  try {
    if (from === to) return image;
    await fs.promises.rename(from, to);
    return `/uploads/${name}`;
  } catch (e) {
    console.warn("Could not rename sighting photo:", e.message);
    return image; // keep the original name, the photo still works
  }
}

app.get("/api/sightings", async (req, res) => {
  try {
    const cached = myCache.get("sightings_all");
    if (cached) return res.json(cached);
    // All of them: the month archive pages (/sightings/2026-12) are built from this.
    const r = await db.query(`SELECT ${SIGHTING_COLUMNS} FROM sightings ORDER BY seen_on DESC, id DESC LIMIT 2000`);
    const rows = r.rows.map((x) => ({ ...x, leopard: Boolean(Number(x.leopard)) }));
    myCache.set("sightings_all", rows);
    res.json(rows);
  } catch (err) {
    console.error("❌ Sightings list failed:", err);
    res.status(500).json({ error: "Could not load sightings" });
  }
});

app.post("/api/admin/sightings", requireAdmin, async (req, res) => {
  const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const title = clean(req.body.title, 120);
  const seenOn = clean(req.body.seen_on, 10);
  const timeOfDay = SIGHTING_TIMES.includes(req.body.time_of_day) ? req.body.time_of_day : "morning";
  const area = clean(req.body.area, 80) || null;
  const note = clean(req.body.note, 1000) || null;
  const image = clean(req.body.image, 255);
  const leopard = req.body.leopard === false || req.body.leopard === 0 || req.body.leopard === "0" ? 0 : 1;
  if (title.length < 3) return res.status(400).json({ error: "Please write what was seen (at least 3 letters)" });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(seenOn) || Number.isNaN(Date.parse(seenOn))) {
    return res.status(400).json({ error: "Please pick the date of the sighting" });
  }
  if (Date.parse(seenOn) > Date.now() + 36 * 3600 * 1000) {
    return res.status(400).json({ error: "The date cannot be in the future" });
  }
  // Only photos uploaded through /api/upload (stored on our own server).
  if (image && !/^\/uploads\/[\w.-]+$/.test(image)) return res.status(400).json({ error: "Invalid photo" });
  try {
    const r = await db.query(
      "INSERT INTO sightings (title, seen_on, time_of_day, area, note, image, leopard) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [title, seenOn, timeOfDay, area, note, image || null, leopard]
    );
    if (image) {
      const named = await nameSightingPhoto(image, { id: r.rows.insertId, title, area, seenOn });
      if (named !== image) await db.query("UPDATE sightings SET image = ? WHERE id = ?", [named, r.rows.insertId]);
    }
    myCache.del("sightings_all");
    res.status(201).json({ id: r.rows.insertId });
  } catch (err) {
    console.error("❌ Add sighting failed:", err);
    res.status(500).json({ error: "Could not save the sighting" });
  }
});

// Photo & video gallery (/api/gallery, /api/admin/gallery/...): see gallery.js
app.use("/api", require("./gallery")({ db, requireAdmin, myCache, UPLOAD_DIR }));

// Guest bills and driver slips (/api/admin/bills, /api/admin/driver-slips): see bills.js
app.use("/api", require("./bills")({ db, requireAdmin }));

// Site themes (public /api/site/themes, Admin > Themes): see siteTheme.js
const siteTheme = require("./siteTheme")({ db, requireAdmin });
app.use("/api", siteTheme.router);

// Admin > Google Search (Search Console numbers): see services/searchPerformance.js
const searchPerformance = require("./services/searchPerformance")({ requireAdmin });
app.use("/api", searchPerformance.router);

// Admin home: today's safaris and what is waiting (/api/admin/overview)
app.use("/api", require("./adminOverview")({ db, requireAdmin, themeSummary: siteTheme.liveSummary, searchSummary: searchPerformance.summary, alertsWorking: alerts.working }));

app.delete("/api/admin/sightings/:id", requireAdmin, async (req, res) => {
  try {
    await db.query("DELETE FROM sightings WHERE id = ?", [req.params.id]);
    myCache.del("sightings_all");
    res.json({ success: true });
  } catch (err) {
    console.error("❌ Delete sighting failed:", err);
    res.status(500).json({ error: "Could not delete the sighting" });
  }
});

// --- Admin: review moderation ---
function clearReviewCache() {
  myCache.keys().forEach((k) => { if (k.startsWith("reviews_")) myCache.del(k); });
}

app.get("/api/admin/reviews", requireAdmin, async (req, res) => {
  try {
    const r = await db.query(`${REVIEW_SELECT} ORDER BY (r.status = 'pending') DESC, r.created_at DESC LIMIT 300`);
    res.json(r.rows.map((row) => ({ ...publicReview(row), full_name: row.guest_name || row.user_name, email: row.guest_email, status: row.status })));
  } catch (err) {
    console.error("❌ Admin reviews failed:", err);
    res.status(500).json({ error: "Could not load reviews" });
  }
});

// { status: 'approved' | 'rejected' | 'pending' } and / or { reply: "..." }
app.patch("/api/admin/reviews/:id", requireAdmin, async (req, res) => {
  const { status, reply } = req.body || {};
  const sets = [];
  const vals = [];
  if (status !== undefined) {
    if (!["approved", "rejected", "pending"].includes(status)) return res.status(400).json({ error: "Invalid status" });
    sets.push("status = ?", "approved_at = " + (status === "approved" ? "COALESCE(approved_at, NOW())" : "approved_at"));
    vals.push(status);
  }
  if (reply !== undefined) {
    sets.push("reply = ?");
    vals.push(typeof reply === "string" && reply.trim() ? reply.trim().slice(0, 1500) : null);
  }
  if (!sets.length) return res.status(400).json({ error: "Nothing to change" });
  try {
    await db.query(`UPDATE reviews SET ${sets.join(", ")} WHERE id = ?`, [...vals, req.params.id]);
    clearReviewCache();
    res.json({ success: true });
  } catch (err) {
    console.error("❌ Update review failed:", err);
    res.status(500).json({ error: "Could not update the review" });
  }
});

app.delete("/api/admin/reviews/:id", requireAdmin, async (req, res) => {
  try {
    const r = await db.query("SELECT images FROM reviews WHERE id = ?", [req.params.id]);
    await db.query("DELETE FROM reviews WHERE id = ?", [req.params.id]);
    // remove the review's own photos from disk
    for (const src of normalizeImages(r.rows[0] || {}).images || []) {
      if (REVIEW_PHOTO.test(src)) fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(src))).catch(() => {});
    }
    clearReviewCache();
    res.json({ success: true });
  } catch (err) {
    console.error("❌ Delete review failed:", err);
    res.status(500).json({ error: "Could not delete the review" });
  }
});

app.delete("/api/admin/hotels/:id", requireAdmin, async (req, res) => {
  try {
    await db.query("DELETE FROM bookings WHERE item_id = ? AND booking_type = 'hotel'", [req.params.id]);
    await db.query("DELETE FROM reviews WHERE item_id = ? AND item_type = 'hotel'", [req.params.id]);
    await db.query("DELETE FROM hotels WHERE id = ?", [req.params.id]);

    myCache.flushAll(); // ✅ CRITICAL

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/admin/safaris/:id", requireAdmin, async (req, res) => {
  try {
    await db.query("DELETE FROM bookings WHERE item_id = ? AND booking_type = 'safari'", [req.params.id]);
    await db.query("DELETE FROM reviews WHERE item_id = ? AND item_type = 'safari'", [req.params.id]);
    await db.query("DELETE FROM safaris WHERE id = ?", [req.params.id]);

    myCache.flushAll();

    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.use(
  "/uploads",
  express.static(UPLOAD_DIR, {
    maxAge: "365d", // a changed photo always gets a new file name
    etag: true,
    immutable: true
  })
);
app.use((req, res) => res.status(404).json({ error: "Route not found" }));
app.use((err, req, res, next) => {
  console.error("❌ INTERNAL SERVER ERROR:", err.stack);
  res.status(500).json({ error: "Internal Server Error", message: err.message });
});

// Safety net: log a missed async error instead of letting Node exit.
process.on("unhandledRejection", (err) => {
  console.error("❌ Unhandled promise rejection:", err);
});

const PORT = process.env.PORT || 4000;
let server;
schemaReady.then(() => {
  server = app.listen(PORT, () => console.log(`✅ Backend running on assigned port ${PORT}`));
  // Website rebuild after admin edits, and the nightly database copy.
  require("./services/siteRebuild")({ db, port: PORT, istDate });
  require("./services/indexNow")({ db });
  require("./services/pageWeight")({ db, istDate, istHour });
  require("./services/backup")({ db, istDate, istHour, uploadDir: UPLOAD_DIR });
});

// A new deploy stops this one: finish the requests in progress, then exit.
process.on("SIGTERM", () => {
  if (!server) process.exit(0);
  server.close(() => process.exit(0));
  server.closeIdleConnections();
  setTimeout(() => process.exit(0), 8000).unref();
});
