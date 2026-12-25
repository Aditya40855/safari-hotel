// Gets the database ready before the server starts. Everything here is safe to
// repeat at every start: existing tables and data are left alone.
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

const DB_DIR = path.join(__dirname, "..", "db");
const env = (k) => String(process.env[k] || "").trim();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// The database can take a moment to be reachable after a deploy.
async function connect(tries = 20) {
  for (let i = 1; ; i++) {
    try {
      return await mysql.createConnection({
        host: env("DB_HOST"), port: Number(env("DB_PORT")) || 3306, user: env("DB_USER"),
        password: process.env.DB_PASSWORD, database: env("DB_NAME"),
        charset: "utf8mb4", multipleStatements: true, connectTimeout: 10000,
      });
    } catch (err) {
      if (i >= tries) throw new Error(`Could not reach the database: ${err.message || err.code}`);
      console.log(`⏳ Waiting for the database (${err.code || err.message})...`);
      await pause(3000);
    }
  }
}

// The four safaris, only once and only into an empty table, so safaris deleted
// in Admin never come back. The ids and slugs are the ones Google knows.
async function addSafaris(conn) {
  const [first] = await conn.execute("INSERT IGNORE INTO scheduled_runs (job, last_key, ran_at) VALUES ('seed_safaris', 'done', NOW())");
  if (!first.affectedRows) return;
  const [[{ n }]] = await conn.query("SELECT COUNT(*) AS n FROM safaris");
  if (n) return;
  const safaris = JSON.parse(fs.readFileSync(path.join(DB_DIR, "safaris.json"), "utf8"));
  for (const s of safaris) {
    await conn.execute(
      `INSERT INTO safaris (id, name, slug, city_slug, duration, description, price, discount_percent, images)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [s.id, s.name, s.slug, s.city_slug, s.duration, s.description, s.price, s.discount_percent, JSON.stringify(s.images)]
    );
  }
  console.log(`✅ Added the ${safaris.length} safaris.`);
}

// The admin account comes from ADMIN_LOGIN_EMAIL / ADMIN_LOGIN_PASSWORD. These
// settings always win: changing the password there changes it at the next start.
async function setAdmin(conn) {
  const email = env("ADMIN_LOGIN_EMAIL").toLowerCase();
  const password = env("ADMIN_LOGIN_PASSWORD");
  if (!email && !password) return;
  if (!email.includes("@")) return console.error("❌ Admin account not set: ADMIN_LOGIN_EMAIL is not an email address.");
  if (password.length < 10 || password === "PASTE_HERE") {
    return console.error("❌ Admin account not set: ADMIN_LOGIN_PASSWORD must be at least 10 characters.");
  }
  const [[user]] = await conn.execute("SELECT id, password_hash, is_admin FROM users WHERE email = ?", [email]);
  if (!user) {
    await conn.execute("INSERT INTO users (name, email, password_hash, is_admin) VALUES ('Admin', ?, ?, 1)", [email, await bcrypt.hash(password, 12)]);
    return console.log("✅ Admin account created.");
  }
  if (user.is_admin && await bcrypt.compare(password, user.password_hash)) return;
  await conn.execute("UPDATE users SET is_admin = 1, password_hash = ? WHERE id = ?", [await bcrypt.hash(password, 12), user.id]);
  console.log("✅ Admin account updated.");
}

module.exports = async function prepareDatabase() {
  const conn = await connect();
  try {
    await conn.query(fs.readFileSync(path.join(DB_DIR, "schema.sql"), "utf8"));
    await addSafaris(conn);
    await setAdmin(conn);
    console.log("✅ Database ready.");
  } finally {
    await conn.end();
  }
};
