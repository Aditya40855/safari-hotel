// The visitor's real address, used by the login lock and the booking limits.
//
// - Railway puts it in X-Real-IP. When Cloudflare sits in front of Railway,
//   X-Real-IP is Cloudflare's address and the visitor is in CF-Connecting-IP.
//   That header is believed only when the request really came from Cloudflare;
//   anyone else could write a false one to get around the limits.
// - nginx on the same machine also sends X-Real-IP.
const net = require("net");

const ON_RAILWAY = Boolean(process.env.RAILWAY_ENVIRONMENT_NAME);

// https://www.cloudflare.com/ips/ (checked December 2026)
const cloudflare = new net.BlockList();
for (const range of [
  "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18",
  "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17",
  "162.158.0.0/15", "104.16.0.0/13", "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
  "2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32",
  "2a06:98c0::/29", "2c0f:f248::/32",
]) {
  const [address, bits] = range.split("/");
  cloudflare.addSubnet(address, Number(bits), address.includes(":") ? "ipv6" : "ipv4");
}
const fromCloudflare = (ip) => cloudflare.check(ip, net.isIPv6(ip) ? "ipv6" : "ipv4");

const header = (req, name) => {
  const v = String(req.headers[name] || "").trim();
  return net.isIP(v) ? v : "";
};

module.exports = function clientIp(req) {
  const socket = String(req.socket?.remoteAddress || "").replace(/^::ffff:/, "");
  const local = socket === "127.0.0.1" || socket === "::1";
  if (!ON_RAILWAY && !local) return socket || "unknown";
  const ip = header(req, "x-real-ip") || socket;
  if (ON_RAILWAY && ip && fromCloudflare(ip)) return header(req, "cf-connecting-ip") || ip;
  return ip || "unknown";
};
