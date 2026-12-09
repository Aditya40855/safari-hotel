import React, { useEffect, useState } from "react";
import { ASSET_BASE } from "../lib/api";

/** Turn a stored image path into a full URL (backend `/uploads/...` paths live on the assets domain). */
export function resolveImageSrc(src, fallback = "/images/safari-placeholder.jpg") {
  if (typeof src !== "string" || src.length === 0) return fallback;
  if (src.startsWith("/uploads")) return ASSET_BASE ? `${ASSET_BASE}${src}` : src;
  return src;
}

/**
 * SafeImage
 * ----------
 * Centralized image handling for the entire app.
 * - Resolves backend `/uploads` paths
 * - Falls back to a placeholder if the image fails (once, no error loops)
 * - `priority`: for the main image near the top of the page. Loads straight
 *   away at high priority instead of lazily (faster Largest Contentful Paint).
 * - `eager`: load straight away at normal priority (other images in the first screen).
 */
const SafeImage = ({
  src,
  alt = "Image",
  className = "",
  fallback = "/images/safari-placeholder.jpg",
  priority = false,
  eager = priority,
  ...rest
}) => {
  // Use the real URL on the first render, so the browser can start the download at once.
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const currentSrc = failed ? fallback : resolveImageSrc(src, fallback);

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      loading={eager ? "eager" : "lazy"}
      // lowercase on purpose: React 18 passes it through as the HTML attribute
      fetchpriority={priority ? "high" : undefined}
      decoding={priority ? "sync" : "async"}
      onError={() => !failed && setFailed(true)}
      {...rest}
    />
  );
};

export default SafeImage;
