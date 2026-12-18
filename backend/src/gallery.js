// Gallery: photos and videos shown on /gallery and /gallery/videos.
//
// Admins add items in Admin > Gallery:
// - Photo: shrunk on upload to two WebP sizes (640 px for the grid, 1600 px
//   for the full-screen view), turned upright, renamed after its title.
// - Video file (MP4/MOV/WebM from a phone, up to 95 MB): saved, then converted
//   in the background with ffmpeg to a web-friendly MP4 (H.264, max 1280 px,
//   starts playing before it has fully downloaded) plus a poster image.
//   While converting it shows as "processing" in the admin only.
// - YouTube link: nothing is stored but the video id and its poster, so long
//   videos cost no server space or bandwidth.
//
// Files live in UPLOAD_DIR/gallery/ and are served as /uploads/gallery/<file>.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");
const express = require("express");
const multer = require("multer");
const sharp = require("sharp");

const CATEGORIES = ["leopards", "wildlife", "birds", "landscape", "safari", "stays", "guests"];
const PHOTO_MAX = 25 * 1024 * 1024;
const VIDEO_MAX = 95 * 1024 * 1024; // Cloudflare refuses uploads over 100 MB
const VIDEO_TYPES = /^video\/(mp4|quicktime|webm|x-matroska|3gpp|x-m4v)$/;
const VIDEO_EXT = /\.(mp4|mov|m4v|webm|mkv|3gp)$/i;
const CACHE_KEY = "gallery_all";

const COLUMNS = `id, kind, title, caption, category, DATE_FORMAT(taken_on, '%Y-%m-%d') AS taken_on,
  image, image_large, width, height, video, youtube_id, duration, featured,
  DATE_FORMAT(created_at, '%Y-%m-%d') AS created`;
const ORDER = "ORDER BY featured DESC, COALESCE(taken_on, DATE(created_at)) DESC, id DESC";

const slug = (v, max = 60) => String(v || "").toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "")
  .replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, max).replace(/-+$/, "");
const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// "https://youtu.be/abc", ".../watch?v=abc", ".../shorts/abc", ".../embed/abc" -> "abc"
function youtubeId(url) {
  const s = String(url || "").trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/.exec(s);
  return m ? m[1] : null;
}

function run(cmd, args, timeoutMs) {
  return new Promise((resolve, reject) => {
    // nice: video conversion must never slow down the website or bookings.
    execFile("nice", ["-n", "15", cmd, ...args], { timeout: timeoutMs, maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        err.stderr = String(stderr || "").slice(-600);
        return reject(err);
      }
      resolve(String(stdout));
    });
  });
}

async function probe(file) {
  const out = await run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries",
    "stream=width,height:stream_side_data=rotation:format=duration", "-of", "json", file], 60_000);
  const j = JSON.parse(out || "{}");
  const st = (j.streams || [])[0] || {};
  return { width: st.width || 0, height: st.height || 0, duration: Math.round(Number(j.format?.duration) || 0) };
}

module.exports = function createGallery({ db, requireAdmin, myCache, UPLOAD_DIR }) {
  const router = express.Router();
  const OUT_DIR = path.join(UPLOAD_DIR, "gallery");
  const TMP_DIR = path.join(os.tmpdir(), "jawai-gallery");
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const rel = (file) => `/uploads/gallery/${path.basename(file)}`;
  const out = (name) => path.join(OUT_DIR, name);
  // Recreated before every save, in case the folder was removed while running.
  const ensureDirs = () => Promise.all([fs.promises.mkdir(OUT_DIR, { recursive: true }), fs.promises.mkdir(TMP_DIR, { recursive: true })]);
  const forget = () => myCache.del(CACHE_KEY);

  // ---- schema ---------------------------------------------------------------
  async function ensureSchema() {
    await db.query(`
      CREATE TABLE IF NOT EXISTS gallery_items (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        kind        VARCHAR(10)  NOT NULL,           -- photo | video
        title       VARCHAR(140) NOT NULL,
        caption     VARCHAR(600) NULL,
        category    VARCHAR(20)  NOT NULL DEFAULT 'wildlife',
        taken_on    DATE NULL,
        image       VARCHAR(255) NULL,               -- grid photo / video poster (640 px)
        image_large VARCHAR(255) NULL,               -- full-screen photo / large poster
        width       SMALLINT UNSIGNED NULL,
        height      SMALLINT UNSIGNED NULL,
        video       VARCHAR(255) NULL,               -- converted MP4
        youtube_id  VARCHAR(20)  NULL,
        duration    INT NULL,                        -- seconds
        featured    TINYINT(1) NOT NULL DEFAULT 0,
        status      VARCHAR(12) NOT NULL DEFAULT 'ready', -- ready | processing | failed
        error       VARCHAR(255) NULL,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_status (status)
      ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    // A conversion cut short by a restart cannot resume: say so in the admin.
    await db.query(`UPDATE gallery_items SET status='failed',
      error='The server restarted while converting. Please upload this video again.'
      WHERE status='processing'`);
  }
  const ready = ensureSchema().catch((e) => console.error("❌ Gallery schema failed:", e.message));

  // ---- uploads --------------------------------------------------------------
  const tmpName = (file) => `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname || "").toLowerCase().slice(0, 6)}`;
  const storage = multer.diskStorage({ destination: (req, file, cb) => fs.mkdir(TMP_DIR, { recursive: true }, (e) => cb(e, TMP_DIR)), filename: (req, file, cb) => cb(null, tmpName(file)) });
  const photoUpload = multer({
    storage, limits: { fileSize: PHOTO_MAX, files: 1 },
    fileFilter: (req, f, cb) => (/^image\//.test(f.mimetype) ? cb(null, true) : cb(Object.assign(new Error("Please choose a photo (JPG, PNG, WebP or HEIC)"), { status: 400 }))),
  }).single("file");
  const videoUpload = multer({
    storage, limits: { fileSize: VIDEO_MAX, files: 1 },
    fileFilter: (req, f, cb) => (VIDEO_TYPES.test(f.mimetype) || VIDEO_EXT.test(f.originalname || "")
      ? cb(null, true) : cb(Object.assign(new Error("Please choose a video (MP4, MOV or WebM)"), { status: 400 }))),
  }).single("file");
  const accept = (mw, label, max) => (req, res, next) => mw(req, res, (err) => {
    if (!err) return next();
    const tooBig = err.code === "LIMIT_FILE_SIZE";
    res.status(tooBig || err.status === 400 || err instanceof multer.MulterError ? 400 : 500)
      .json({ error: tooBig ? `${label} is too large (max ${Math.round(max / 1024 / 1024)} MB)` : err.message || "Upload failed" });
  });

  // Fields shared by every kind of item.
  function fields(body) {
    const title = clean(body.title, 140);
    const takenOn = clean(body.taken_on, 10);
    return {
      title,
      caption: clean(body.caption, 600) || null,
      category: CATEGORIES.includes(body.category) ? body.category : "wildlife",
      taken_on: /^\d{4}-\d{2}-\d{2}$/.test(takenOn) && !Number.isNaN(Date.parse(takenOn)) ? takenOn : null,
      featured: body.featured === true || body.featured === "1" || body.featured === "true" ? 1 : 0,
    };
  }
  const baseName = (f, id) => [slug(f.title, 50) || "photo", "jawai", id].join("-");

  // Two WebP sizes from any image. Returns paths + the large size's pixels.
  async function writeImages(input, name) {
    await ensureDirs();
    const img = () => sharp(input, { failOn: "none" }).rotate();
    const large = await img().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80, effort: 5, smartSubsample: true }).toFile(out(`${name}-1600.webp`));
    await img().resize({ width: 640, height: 1200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 72, effort: 5, smartSubsample: true }).toFile(out(`${name}-640.webp`));
    return { image: rel(`${name}-640.webp`), image_large: rel(`${name}-1600.webp`), width: large.width, height: large.height };
  }

  function removeFiles(row) {
    for (const p of [row.image, row.image_large, row.video]) {
      if (typeof p === "string" && p.startsWith("/uploads/gallery/")) {
        fs.promises.unlink(out(path.basename(p))).catch(() => {});
      }
    }
  }

  // ---- video conversion queue (one at a time) -------------------------------
  let queue = Promise.resolve();
  function convertLater(id, input, f) {
    queue = queue.then(() => convert(id, input, f)).catch(() => {});
  }
  async function convert(id, input, f) {
    const name = baseName(f, id);
    const mp4 = out(`${name}.mp4`);
    const frame = path.join(TMP_DIR, `${id}-poster.jpg`);
    try {
      await ensureDirs();
      const src = await probe(input);
      if (!src.width) throw new Error("This file has no video picture.");
      // Longest side at most 1280 px; H.264 + AAC plays everywhere; +faststart
      // lets the browser begin playing before the whole file has arrived.
      await run("ffmpeg", ["-y", "-v", "error", "-i", input,
        "-vf", "scale='if(gte(iw,ih),min(1280,iw),-2)':'if(gte(iw,ih),-2,min(1280,ih))'",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-pix_fmt", "yuv420p", "-profile:v", "high",
        "-c:a", "aac", "-b:a", "96k", "-ac", "2", "-movflags", "+faststart", "-threads", "2", mp4], 20 * 60_000);
      const dur = src.duration;
      await run("ffmpeg", ["-y", "-v", "error", "-ss", String(Math.min(2, Math.max(0, dur / 3))), "-i", mp4,
        "-frames:v", "1", "-q:v", "2", frame], 60_000);
      const imgs = await writeImages(frame, `${name}-poster`);
      const done = await probe(mp4);
      await db.query(`UPDATE gallery_items SET status='ready', error=NULL, video=?, image=?, image_large=?,
        width=?, height=?, duration=? WHERE id=?`,
        [rel(mp4), imgs.image, imgs.image_large, done.width || imgs.width, done.height || imgs.height, dur || done.duration, id]);
      forget();
      console.log(`🎬 Gallery video ${id} ready`);
    } catch (err) {
      const msg = err.code === "ENOENT" ? "Video converter (ffmpeg) is not installed on the server."
        : err.killed ? "Converting took too long. Try a shorter clip."
        : (err.message || "Could not convert this video").slice(0, 200);
      console.error(`❌ Gallery video ${id} failed:`, err.message, err.stderr || "");
      fs.promises.unlink(mp4).catch(() => {});
      await db.query("UPDATE gallery_items SET status='failed', error=? WHERE id=?", [msg, id]).catch(() => {});
    } finally {
      fs.promises.unlink(input).catch(() => {});
      fs.promises.unlink(frame).catch(() => {});
    }
  }

  // ---- public ---------------------------------------------------------------
  router.get("/gallery", async (req, res) => {
    try {
      await ready;
      const cached = myCache.get(CACHE_KEY);
      if (cached) return res.json(cached);
      const r = await db.query(`SELECT ${COLUMNS} FROM gallery_items WHERE status='ready' ${ORDER} LIMIT 1000`);
      const rows = r.rows.map((x) => ({ ...x, featured: Boolean(Number(x.featured)) }));
      myCache.set(CACHE_KEY, rows);
      res.json(rows);
    } catch (err) {
      console.error("❌ Gallery list failed:", err);
      res.status(500).json({ error: "Could not load the gallery" });
    }
  });

  // ---- admin ----------------------------------------------------------------
  router.get("/admin/gallery", requireAdmin, async (req, res) => {
    try {
      await ready;
      const r = await db.query(`SELECT ${COLUMNS}, status, error FROM gallery_items ${ORDER} LIMIT 2000`);
      res.json(r.rows.map((x) => ({ ...x, featured: Boolean(Number(x.featured)) })));
    } catch (err) {
      console.error("❌ Admin gallery list failed:", err);
      res.status(500).json({ error: "Could not load the gallery" });
    }
  });

  router.post("/admin/gallery/photo", requireAdmin, accept(photoUpload, "Photo", PHOTO_MAX), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No photo received" });
    const f = fields(req.body || {});
    if (!f.title) f.title = path.parse(req.file.originalname || "").name.replace(/[_-]+/g, " ").slice(0, 140) || "Jawai photo";
    let id;
    try {
      const r = await db.query(`INSERT INTO gallery_items (kind, title, caption, category, taken_on, featured, status)
        VALUES ('photo', ?, ?, ?, ?, ?, 'processing')`, [f.title, f.caption, f.category, f.taken_on, f.featured]);
      id = r.rows.insertId;
      const imgs = await writeImages(req.file.path, baseName(f, id));
      await db.query("UPDATE gallery_items SET image=?, image_large=?, width=?, height=?, status='ready' WHERE id=?",
        [imgs.image, imgs.image_large, imgs.width, imgs.height, id]);
      forget();
      res.status(201).json({ id, ...imgs });
    } catch (err) {
      console.error("❌ Gallery photo failed:", err.message);
      if (id) await db.query("DELETE FROM gallery_items WHERE id=?", [id]).catch(() => {});
      res.status(400).json({ error: "Could not read that photo. Please try a JPG, PNG or WebP." });
    } finally {
      fs.promises.unlink(req.file.path).catch(() => {});
    }
  });

  router.post("/admin/gallery/video", requireAdmin, accept(videoUpload, "Video", VIDEO_MAX), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No video received" });
    const f = fields(req.body || {});
    if (!f.title) f.title = path.parse(req.file.originalname || "").name.replace(/[_-]+/g, " ").slice(0, 140) || "Jawai video";
    try {
      const r = await db.query(`INSERT INTO gallery_items (kind, title, caption, category, taken_on, featured, status)
        VALUES ('video', ?, ?, ?, ?, ?, 'processing')`, [f.title, f.caption, f.category, f.taken_on, f.featured]);
      convertLater(r.rows.insertId, req.file.path, f);
      res.status(202).json({ id: r.rows.insertId, status: "processing" });
    } catch (err) {
      fs.promises.unlink(req.file.path).catch(() => {});
      console.error("❌ Gallery video save failed:", err);
      res.status(500).json({ error: "Could not save the video" });
    }
  });

  router.post("/admin/gallery/youtube", requireAdmin, async (req, res) => {
    const vid = youtubeId(req.body?.url);
    if (!vid) return res.status(400).json({ error: "That doesn't look like a YouTube link" });
    const f = fields(req.body || {});
    if (f.title.length < 3) return res.status(400).json({ error: "Please give the video a title" });
    try {
      const r = await db.query(`INSERT INTO gallery_items (kind, title, caption, category, taken_on, featured, youtube_id,
        image, image_large, width, height, status) VALUES ('video', ?, ?, ?, ?, ?, ?, ?, ?, 1280, 720, 'ready')`,
        [f.title, f.caption, f.category, f.taken_on, f.featured, vid,
          `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`, `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`]);
      const id = r.rows.insertId;
      // Keep our own copy of the poster, so the gallery loads nothing from
      // YouTube until someone presses play.
      for (const size of ["maxresdefault", "hqdefault"]) {
        try {
          const resp = await fetch(`https://i.ytimg.com/vi/${vid}/${size}.jpg`, { signal: AbortSignal.timeout(10_000) });
          if (!resp.ok) continue;
          const buf = Buffer.from(await resp.arrayBuffer());
          if (buf.length < 2000) continue; // YouTube's grey "no picture" placeholder
          const imgs = await writeImages(buf, `${baseName(f, id)}-poster`);
          await db.query("UPDATE gallery_items SET image=?, image_large=?, width=?, height=? WHERE id=?",
            [imgs.image, imgs.image_large, imgs.width, imgs.height, id]);
          break;
        } catch (e) { /* keep YouTube's poster link */ }
      }
      forget();
      res.status(201).json({ id });
    } catch (err) {
      console.error("❌ Gallery YouTube failed:", err);
      res.status(500).json({ error: "Could not save the video" });
    }
  });

  router.patch("/admin/gallery/:id", requireAdmin, async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "Bad id" });
    const b = req.body || {};
    const f = fields(b);
    const sets = [];
    const vals = [];
    if ("title" in b) {
      if (f.title.length < 3) return res.status(400).json({ error: "Title must be at least 3 letters" });
      sets.push("title=?"); vals.push(f.title);
    }
    if ("caption" in b) { sets.push("caption=?"); vals.push(f.caption); }
    if ("category" in b) { sets.push("category=?"); vals.push(f.category); }
    if ("taken_on" in b) { sets.push("taken_on=?"); vals.push(f.taken_on); }
    if ("featured" in b) { sets.push("featured=?"); vals.push(f.featured); }
    if (!sets.length) return res.status(400).json({ error: "Nothing to change" });
    try {
      const r = await db.query(`UPDATE gallery_items SET ${sets.join(", ")} WHERE id=?`, [...vals, id]);
      if (!r.rows.affectedRows) return res.status(404).json({ error: "Not found" });
      forget();
      res.json({ success: true });
    } catch (err) {
      console.error("❌ Gallery edit failed:", err);
      res.status(500).json({ error: "Could not save the changes" });
    }
  });

  router.delete("/admin/gallery/:id", requireAdmin, async (req, res) => {
    try {
      const r = await db.query("SELECT image, image_large, video, status FROM gallery_items WHERE id=?", [req.params.id]);
      const row = r.rows[0];
      if (!row) return res.status(404).json({ error: "Not found" });
      if (row.status === "processing") return res.status(409).json({ error: "This video is still converting. Delete it when it is done." });
      await db.query("DELETE FROM gallery_items WHERE id=?", [req.params.id]);
      removeFiles(row);
      forget();
      res.json({ success: true });
    } catch (err) {
      console.error("❌ Gallery delete failed:", err);
      res.status(500).json({ error: "Could not delete" });
    }
  });

  return router;
};
module.exports.CATEGORIES = CATEGORIES;
module.exports.youtubeId = youtubeId;
