// Nightly copy of the database, on the backend's own volume (next to the photos,
// away from the database's volume): <volume>/backups/db_2026-12-26.sql.gz.
// The last 14 are kept. Runs once a day after 03:00 India time, on Railway only
// (or anywhere BACKUP_DIR is set).
//
// To restore one into an empty database:
//   gunzip -c db_2026-12-26.sql.gz | mysql -h HOST -P PORT -u USER -p DATABASE
//
// Written in JavaScript because Alpine's mysqldump is MariaDB's, which does not
// match MySQL 8/9 well. The folder must stay outside UPLOAD_DIR, which is public.
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { pipeline } = require("stream/promises");
const { Readable } = require("stream");
const mysql = require("mysql2/promise");
const tg = require("./telegram");

const KEEP = 14;
const ROWS = 200; // rows per INSERT

async function* dump(conn) {
  yield `-- Jawai Unfiltered database backup, ${new Date().toISOString()}\nSET NAMES utf8mb4;\nSET time_zone = '+00:00';\nSET FOREIGN_KEY_CHECKS = 0;\n`;
  const [tables] = await conn.query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
  for (const row of tables) {
    const table = Object.values(row)[0];
    const id = mysql.escapeId(table);
    const [[created]] = await conn.query(`SHOW CREATE TABLE ${id}`);
    yield `\nDROP TABLE IF EXISTS ${id};\n${created["Create Table"]};\n`;
    const [rows, fields] = await conn.query({ sql: `SELECT * FROM ${id}`, rowsAsArray: true });
    const columns = fields.map((f) => mysql.escapeId(f.name)).join(", ");
    for (let i = 0; i < rows.length; i += ROWS) {
      yield `INSERT INTO ${id} (${columns}) VALUES\n${rows.slice(i, i + ROWS).map((r) => `(${r.map((v) => mysql.escape(v)).join(", ")})`).join(",\n")};\n`;
    }
  }
  yield "\nSET FOREIGN_KEY_CHECKS = 1;\n-- complete\n";
}

async function backupTo(file) {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT) || 3306, user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, database: process.env.DB_NAME, charset: "utf8mb4",
    dateStrings: true, supportBigNumbers: true, bigNumberStrings: true,
    typeCast: (field, next) => (field.type === "JSON" ? field.string("utf8") : next()),
  });
  try {
    await conn.query("SET time_zone = '+00:00'");
    // One moment in time for all tables, without blocking bookings.
    await conn.query("SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ");
    await conn.query("START TRANSACTION WITH CONSISTENT SNAPSHOT");
    await pipeline(Readable.from(dump(conn)), zlib.createGzip(), fs.createWriteStream(`${file}.part`, { mode: 0o600 }));
    await fs.promises.rename(`${file}.part`, file); // never leaves half a backup under the real name
  } finally {
    await conn.end().catch(() => {});
  }
}

module.exports = function startBackups({ db, istDate, istHour, uploadDir }) {
  const dir = process.env.BACKUP_DIR || (process.env.RAILWAY_ENVIRONMENT_NAME ? path.join(path.dirname(uploadDir), "backups") : "");
  if (!dir) return;

  async function tick() {
    if (istHour() < 3) return;
    const today = istDate(0);
    await db.query("INSERT IGNORE INTO scheduled_runs (job, last_key, ran_at) VALUES ('db_backup', '', NOW())");
    const claim = await db.query("UPDATE scheduled_runs SET last_key = ?, ran_at = NOW() WHERE job = 'db_backup' AND last_key <> ?", [today, today]);
    if (!claim.rows.affectedRows) return;
    try {
      await fs.promises.mkdir(dir, { recursive: true });
      await backupTo(path.join(dir, `db_${today}.sql.gz`));
      const all = (await fs.promises.readdir(dir)).filter((f) => /^db_[\d-]+\.sql\.gz$/.test(f)).sort();
      for (const old of all.slice(0, -KEEP)) await fs.promises.unlink(path.join(dir, old));
      console.log(`💾 Database backup saved (${Math.min(all.length, KEEP)} kept).`);
    } catch (err) {
      console.error("❌ Database backup failed:", err.message);
      tg.alertInBackground(tg.lines("⚠️ <b>Database backup failed</b>", tg.esc(err.message)), "server");
    }
  }
  const run = () => tick().catch((e) => console.error("❌ Backup check:", e.message));
  setTimeout(run, 60 * 1000);
  setInterval(run, 30 * 60 * 1000);
};
module.exports.backupTo = backupTo;
