// Starts the backend: checks the settings, gets the database ready (tables,
// safaris, admin account), then runs the server.
require("dotenv").config({ quiet: true });

const ON_RAILWAY = Boolean(process.env.RAILWAY_ENVIRONMENT_NAME);
const stop = (message) => {
  console.error(`❌ Not starting. ${message}`);
  process.exit(1);
};

const missing = ["DB_HOST", "DB_USER", "DB_NAME", "JWT_SECRET"].filter((k) => !String(process.env[k] || "").trim());
if (missing.length) stop(`Missing settings: ${missing.join(", ")}`);
// Anyone who guesses this key can log in as admin.
if (ON_RAILWAY && process.env.JWT_SECRET.trim().length < 32) stop("JWT_SECRET is too short. Make one with: openssl rand -hex 32");

require("./setup")()
  .then(() => {
    require("./server");
    if (!ON_RAILWAY) return;
    const volume = process.env.RAILWAY_VOLUME_MOUNT_PATH;
    if (!volume || !String(process.env.UPLOAD_DIR || "").startsWith(`${volume}/`)) {
      const problem = "Uploaded photos are not on a volume and will be lost at the next deploy. Add a volume mounted at /data and set UPLOAD_DIR=/data/uploads.";
      console.error(`⚠️ ${problem}`);
      require("./services/telegram").alertInBackground(`⚠️ ${problem}`, "server");
    }
  })
  .catch((err) => stop(err.message));
