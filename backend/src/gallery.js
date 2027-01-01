// Gallery: photos and videos shown on /gallery and /gallery/videos.
//
// Admins add items in Admin > Gallery:
// - Photo: shrunk on upload to three WebP sizes (640 px for the grid, 900 px for
//   a phone's full screen, 1600 px for big screens), turned upright, renamed
//   after its title.
// - Video file (MP4/MOV/WebM from a phone, up to 95 MB and 60 seconds): saved,
//   then converted in the background with ffmpeg to two web-friendly MP4s (one
//   for big screens, one for phones; both start playing before they have fully
//   downloaded) plus a poster image. While converting it shows as "processing"
//   in the admin only.
// - YouTube link: nothing is stored but the video id and its poster, so long
//   videos cost no server space or bandwidth.
//
// Visitors never load the whole gallery: /api/gallery?limit=12 gives one screen
// at a time. Items uploaded before a size existed get it after the next start
// (optimizeOld below).
//
// Files live in UPLOAD_DIR/gallery/ and are served as /uploads/gallery/<file>.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");
const express = require("express");
const multer = require("multer");
const sharp = require("sharp");
const renameFirstUploads = require("./galleryNames");

const CATEGORIES = ["leopards", "wildlife", "birds", "landscape", "safari", "stays", "guests"];
const PHOTO_MAX = 25 * 1024 * 1024;
const VIDEO_MAX = 95 * 1024 * 1024; // Cloudflare refuses uploads over 100 MB
const VIDEO_TYPES = /^video\/(mp4|quicktime|webm|x-matroska|3gpp|x-m4v)$/;
const VIDEO_EXT = /\.(mp4|mov|m4v|webm|mkv|3gp)$/i;
const VIDEO_MAX_SECONDS = 60; // longer ones belong on YouTube
const CACHE_KEY = "gallery_all";
const PAGE_MAX = 48; // most items in one answer of /api/gallery?limit=

// image_width: real pixel width of image_large. old_slugs: addresses this item
// had before it was renamed (the website build redirects them).
const COLUMNS = `id, kind, title, caption, category, DATE_FORMAT(taken_on, '%Y-%m-%d') AS taken_on,
  image, image_medium, image_large, image_width, width, height, video, video_small, youtube_id, duration, featured, old_slugs,
  DATE_FORMAT(created_at, '%Y-%m-%d') AS created`;
const ORDER = "ORDER BY featured DESC, COALESCE(taken_on, DATE(created_at)) DESC, id DESC";

const slug = (v, max = 60) => String(v || "").toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "")
  .replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, max).replace(/-+$/, "");
const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
// The title part of an item's address. Keep in step with itemPath in frontend/src/lib/gallery.js.
const pageSlug = (title) => slug(title, 70);
// "old-name,older-name" after a rename; the ten newest are kept.
function slugsAfterRename(row, title) {
  const now = pageSlug(title);
  const before = [pageSlug(row.title), ...String(row.old_slugs || "").split(",")].filter((x) => x && x !== now);
  return [...new Set(before)].slice(0, 10).join(",") || null;
}

// What a photo's or video's own page shows besides itself: the previous and the
// next item, and up to six more, same subject first. They are taken from the
// items after it in the list, so a new upload changes few other pages.
// Keep in step with nearItems in frontend/src/lib/gallery.js.
function nearItems(list, it, n = 6) {
  const same = list.filter((x) => x.kind === it.kind);
  const pos = same.findIndex((x) => x.id === it.id);
  const after = [...same.slice(pos + 1), ...same.slice(0, pos)];
  return {
    prev: same[pos - 1] || null,
    next: same[pos + 1] || null,
    related: [...after.filter((x) => x.category === it.category), ...after.filter((x) => x.category !== it.category)].slice(0, n),
  };
}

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
    "stream=width,height:stream_side_data=rotation:format=duration,bit_rate", "-of", "json", file], 60_000);
  const j = JSON.parse(out || "{}");
  const st = (j.streams || [])[0] || {};
  return {
    width: st.width || 0, height: st.height || 0, duration: Math.round(Number(j.format?.duration) || 0),
    bitrate: Number(j.format?.bit_rate) || 0,
  };
}

// The two MP4s of a video. H.264 + AAC plays everywhere; +faststart lets the
// browser begin before the whole file has arrived; the bitrate limit keeps a
// shaky jeep ride from becoming a huge file. About 2.3 MB and 1 MB per 10 seconds.
const VIDEO_SIZES = {
  hd: { landscape: 1280, portrait: 960, crf: "27", rate: 1800 },
  phone: { landscape: 854, portrait: 854, crf: "29", rate: 800 },
};
const HD_IS_FINE = 2_000_000; // bits per second: an older file below this is not converted again
function encode(input, output, { landscape, portrait, crf, rate }) {
  const even = (v) => `trunc(${v}/2)*2`;
  return run("ffmpeg", ["-y", "-v", "error", "-i", input,
    "-vf", `scale='if(gte(iw,ih),${even(`min(${landscape},iw)`)},-2)':'if(gte(iw,ih),-2,${even(`min(${portrait},ih)`)})'`,
    "-fpsmax", "30",
    "-c:v", "libx264", "-preset", "medium", "-crf", crf, "-maxrate", `${rate}k`, "-bufsize", `${rate * 2}k`,
    "-pix_fmt", "yuv420p", "-profile:v", "high",
    "-c:a", "aac", "-b:a", "96k", "-ac", "2", "-movflags", "+faststart", "-threads", "2", output], 20 * 60_000);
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
    for (const [name, type] of [
      ["image_medium", "VARCHAR(255) NULL AFTER image"], // 900 px, when the large one is clearly bigger
      ["image_width", "SMALLINT UNSIGNED NULL AFTER image_large"],
      ["video_small", "VARCHAR(255) NULL AFTER video"], // phone version, when it is clearly smaller
      ["old_slugs", "VARCHAR(800) NULL"],
      ["optimized", "TINYINT(1) NOT NULL DEFAULT 0"], // has every size above
    ]) {
      const col = await db.query(`SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME='gallery_items' AND COLUMN_NAME=? AND TABLE_SCHEMA=DATABASE()`, [name]);
      if (!col.rows.length) await db.query(`ALTER TABLE gallery_items ADD COLUMN ${name} ${type}`);
    }
    await renameFirstUploads({ db, slugsAfterRename });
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

  // 900 px wide, for a phone's full screen. Not made when the large size is hardly bigger.
  async function writeMedium(input, name, largeWidth) {
    if (largeWidth < 1080) return null;
    await sharp(input, { failOn: "none" }).rotate().resize({ width: 900, withoutEnlargement: true })
      .webp({ quality: 74, effort: 5, smartSubsample: true }).toFile(out(`${name}-900.webp`));
    return rel(`${name}-900.webp`);
  }

  // Three WebP sizes from any image. Returns paths + the large size's pixels.
  async function writeImages(input, name) {
    await ensureDirs();
    const img = () => sharp(input, { failOn: "none" }).rotate();
    const large = await img().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80, effort: 5, smartSubsample: true }).toFile(out(`${name}-1600.webp`));
    await img().resize({ width: 640, height: 1200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 72, effort: 5, smartSubsample: true }).toFile(out(`${name}-640.webp`));
    return {
      image: rel(`${name}-640.webp`), image_medium: await writeMedium(input, name, large.width), image_large: rel(`${name}-1600.webp`),
      width: large.width, height: large.height,
    };
  }
  const saveImages = (id, m) => db.query(
    "UPDATE gallery_items SET image=?, image_medium=?, image_large=?, image_width=?, width=?, height=?, optimized=1, status='ready' WHERE id=?",
    [m.image, m.image_medium, m.image_large, m.width, m.width, m.height, id]);

  function removeFiles(row) {
    const files = [row.image, row.image_medium, row.image_large, row.video, row.video_small]
      .filter((p) => typeof p === "string" && p.startsWith("/uploads/gallery/")).map((p) => path.basename(p));
    // The first, heavier MP4 of a video that was converted again later.
    for (const f of [...files]) if (/-hd\.mp4$/.test(f)) files.push(f.replace(/-hd\.mp4$/, ".mp4"));
    for (const f of new Set(files)) fs.promises.unlink(out(f)).catch(() => {});
  }

  // ---- video conversion queue (one at a time) -------------------------------
  let queue = Promise.resolve();
  function convertLater(id, input, f) {
    queue = queue.then(() => convert(id, input, f)).catch(() => {});
  }
  async function convert(id, input, f) {
    const name = baseName(f, id);
    const hd = out(`${name}-hd.mp4`);
    const frame = path.join(TMP_DIR, `${id}-poster.jpg`);
    try {
      await ensureDirs();
      const src = await probe(input);
      if (!src.width) throw new Error("This file has no video picture.");
      await encode(input, hd, VIDEO_SIZES.hd);
      const small = await makePhoneVideo(input, hd, name);
      const dur = src.duration;
      await posterFrame(input, dur, frame);
      const imgs = await writeImages(frame, `${name}-poster`);
      const done = await probe(hd);
      await db.query(`UPDATE gallery_items SET status='ready', error=NULL, video=?, video_small=?, image=?, image_medium=?, image_large=?,
        image_width=?, width=?, height=?, duration=?, optimized=1 WHERE id=?`,
        [rel(hd), small, imgs.image, imgs.image_medium, imgs.image_large, imgs.width,
          done.width || imgs.width, done.height || imgs.height, dur || done.duration, id]);
      forget();
      console.log(`🎬 Gallery video ${id} ready`);
    } catch (err) {
      const msg = err.code === "ENOENT" ? "Video converter (ffmpeg) is not installed on the server."
        : err.killed ? "Converting took too long. Try a shorter clip."
        : (err.message || "Could not convert this video").slice(0, 200);
      console.error(`❌ Gallery video ${id} failed:`, err.message, err.stderr || "");
      for (const file of [hd, out(`${name}-phone.mp4`)]) fs.promises.unlink(file).catch(() => {});
      await db.query("UPDATE gallery_items SET status='failed', error=? WHERE id=?", [msg, id]).catch(() => {});
    } finally {
      fs.promises.unlink(input).catch(() => {});
      fs.promises.unlink(frame).catch(() => {});
    }
  }
  const posterFrame = (input, seconds, frame) => run("ffmpeg", ["-y", "-v", "error",
    "-ss", String(Math.min(2, Math.max(0, seconds / 3))), "-i", input, "-frames:v", "1", "-q:v", "2", frame], 60_000);

  // The phone version, or null when it would not save much.
  async function makePhoneVideo(input, main, name) {
    const phone = out(`${name}-phone.mp4`);
    await encode(input, phone, VIDEO_SIZES.phone);
    const [a, b] = await Promise.all([fs.promises.stat(phone), fs.promises.stat(main)]);
    if (a.size < b.size * 0.8) return rel(phone);
    await fs.promises.unlink(phone);
    return null;
  }

  // ---- items from before the newer sizes existed ------------------------------
  // One at a time, in the same queue as new videos. The item stays online with
  // its old files meanwhile, and the old MP4 is kept until the item is deleted,
  // so links to it keep working. Anything that fails is tried at the next start.
  async function optimizeOld(row) {
    const local = (p) => (typeof p === "string" && p.startsWith("/uploads/gallery/") ? out(path.basename(p)) : null);
    const large = local(row.image_large);
    if (!large || !fs.existsSync(large)) return false; // a YouTube poster we have no copy of
    const { width } = await sharp(large).metadata();
    const medium = await writeMedium(large, path.basename(large).replace(/-1600\.webp$/, ""), width);
    const set = { image_medium: medium, image_width: width };
    const mp4 = local(row.video);
    if (mp4) {
      const name = path.basename(mp4, ".mp4").replace(/-hd$/, "");
      const now = await probe(mp4);
      let main = mp4;
      if (now.bitrate > HD_IS_FINE) {
        main = out(`${name}-hd.mp4`);
        await encode(mp4, main, VIDEO_SIZES.hd);
        const done = await probe(main);
        Object.assign(set, { video: rel(main), width: done.width, height: done.height });
      }
      set.video_small = await makePhoneVideo(mp4, main, name);
    }
    const keys = Object.keys(set);
    await db.query(`UPDATE gallery_items SET ${keys.map((k) => `${k}=?`).join(", ")}, optimized=1 WHERE id=?`, [...Object.values(set), row.id]);
    forget();
    return true;
  }
  async function optimizeAllOld() {
    await ready;
    const r = await db.query("SELECT id, image_large, video FROM gallery_items WHERE optimized=0 AND status='ready' ORDER BY id DESC");
    let n = 0;
    for (const row of r.rows) {
      queue = queue.then(() => optimizeOld(row)).then((did) => { if (did) n += 1; })
        .catch((e) => console.error(`❌ Gallery item ${row.id} keeps its old sizes:`, e.message, e.stderr || ""));
    }
    await queue;
    if (n) console.log(`🖼️ Gallery: ${n} older item(s) now have every size.`);
  }
  // A little after the start, so a new deploy answers visitors first.
  setTimeout(() => optimizeAllOld().catch((e) => console.error("❌ Gallery sizes:", e.message)), Number(process.env.GALLERY_OPTIMIZE_DELAY_MS) || 20_000).unref();

  // ---- public ---------------------------------------------------------------
  async function allReady() {
    await ready;
    const cached = myCache.get(CACHE_KEY);
    if (cached) return cached;
    const r = await db.query(`SELECT ${COLUMNS} FROM gallery_items WHERE status='ready' ${ORDER} LIMIT 5000`);
    const rows = r.rows.map((x) => ({ ...x, featured: Boolean(Number(x.featured)) }));
    myCache.set(CACHE_KEY, rows);
    return rows;
  }
  const forVisitors = ({ old_slugs, ...it }) => it;

  // /api/gallery                                  the whole list (the website build)
  // /api/gallery?kind=photo&category=birds&limit=12&offset=12   one screen of it:
  //   { items, total, counts: [photos, videos], categories: [["birds", 4], …] }
  //   total is for this kind and category, categories for this kind.
  router.get("/gallery", async (req, res) => {
    try {
      const rows = await allReady();
      const { kind, category } = req.query;
      if (req.query.limit === undefined) return res.json(rows);
      const limit = Math.min(PAGE_MAX, Math.max(1, parseInt(req.query.limit, 10) || 12));
      const offset = Math.max(0, parseInt(req.query.offset, 10) || 0);
      const ofKind = kind ? rows.filter((x) => x.kind === kind) : rows;
      const list = category ? ofKind.filter((x) => x.category === category) : ofKind;
      const photos = rows.filter((x) => x.kind === "photo").length;
      res.json({
        items: list.slice(offset, offset + limit).map(forVisitors),
        total: list.length,
        counts: [photos, rows.length - photos],
        categories: CATEGORIES.map((c) => [c, ofKind.filter((x) => x.category === c).length]).filter(([, n]) => n),
      });
    } catch (err) {
      console.error("❌ Gallery list failed:", err);
      res.status(500).json({ error: "Could not load the gallery" });
    }
  });

  // One item with its neighbours: { item, prev, next, related }
  router.get("/gallery/item/:id", async (req, res) => {
    try {
      const rows = await allReady();
      const item = rows.find((x) => x.id === Number(req.params.id));
      if (!item) return res.status(404).json({ error: "Not found" });
      const { prev, next, related } = nearItems(rows, item);
      res.json({ item: forVisitors(item), prev: prev && forVisitors(prev), next: next && forVisitors(next), related: related.map(forVisitors) });
    } catch (err) {
      console.error("❌ Gallery item failed:", err);
      res.status(500).json({ error: "Could not load this item" });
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
      await saveImages(id, imgs);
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
      const { duration } = await probe(req.file.path).catch(() => ({ duration: 0 })); // unreadable: convert() explains it in the admin
      if (duration > VIDEO_MAX_SECONDS + 1) {
        fs.promises.unlink(req.file.path).catch(() => {});
        return res.status(400).json({ error: `This video is ${duration} seconds long; the limit is ${VIDEO_MAX_SECONDS}. Trim it on your phone, or upload it to YouTube and use "YouTube link".` });
      }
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
          await saveImages(id, imgs);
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
      if ("title" in b) { // the address contains the title: remember the old one
        const old = (await db.query("SELECT title, old_slugs FROM gallery_items WHERE id=?", [id])).rows[0];
        if (old) { sets.push("old_slugs=?"); vals.push(slugsAfterRename(old, f.title)); }
      }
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
      const r = await db.query("SELECT image, image_medium, image_large, video, video_small, status FROM gallery_items WHERE id=?", [req.params.id]);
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
module.exports.nearItems = nearItems;
