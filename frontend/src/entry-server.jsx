// Server-side entry used only at build time (scripts/prerender.mjs) to turn
// each public page into ready-made HTML, so phones see content before the
// JavaScript has loaded. The browser then "hydrates" it (see main.jsx).
import React from "react";
import { renderToPipeableStream } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { HelmetProvider } from "react-helmet-async";
import { Writable } from "node:stream";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";

// The build reads the same settings and safaris as the site itself.
export { API_BASE, ASSET_BASE, HAS_BACKEND } from "./lib/api";
export { SAFARIS } from "./data/safaris";
export { SEASON_STORIES } from "./data/seasonStories";
export { PAGE_SIZE, categoryCounts, itemPath, nearItems } from "./lib/gallery";

export function render(url) {
  const helmetContext = {};
  return new Promise((resolve, reject) => {
    let html = "";
    const sink = new Writable({
      write(chunk, _enc, cb) {
        html += chunk.toString();
        cb();
      },
      final(cb) {
        resolve({ html, helmet: helmetContext.helmet });
        cb();
      },
    });
    const stream = renderToPipeableStream(
      <React.StrictMode>
        <AuthProvider>
          <HelmetProvider context={helmetContext}>
            <StaticRouter location={url}>
              <App />
            </StaticRouter>
          </HelmetProvider>
        </AuthProvider>
      </React.StrictMode>,
      {
        // Wait for lazy pages too, so the full page is in the HTML.
        onAllReady() {
          stream.pipe(sink);
        },
        onShellError: reject,
        onError(err) {
          reject(err);
        },
      }
    );
  });
}
