import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, useLocation } from "react-router-dom";
import App from "./App";
import "./index.css";
import { HelmetProvider } from 'react-helmet-async';
// 1. Import your AuthProvider
import { AuthProvider } from './context/AuthContext'; 

function ScrollToTop() {
  const { pathname } = useLocation();

  React.useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname]);

  return null;
}

const rootEl = document.getElementById('root');
// Pre-rendered pages (see scripts/prerender.mjs) already contain the HTML:
// hydrate them. Other URLs get the empty shell and render normally.
const prerendered = rootEl.hasChildNodes();
window.__JU_HYDRATING = prerendered;

const app = (
  <React.StrictMode>
    {/* 2. Wrap everything in AuthProvider to fix the 'undefined' error */}
    <AuthProvider>
      <HelmetProvider>
        <BrowserRouter>
          <ScrollToTop />
          <App />
        </BrowserRouter>
      </HelmetProvider>
    </AuthProvider>
  </React.StrictMode>
);

if (prerendered) ReactDOM.hydrateRoot(rootEl, app);
else ReactDOM.createRoot(rootEl).render(app);