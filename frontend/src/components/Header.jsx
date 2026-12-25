// src/components/Header.jsx
import React, { useEffect, useState } from "react";
import JuMark from "./JuMark";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Menu, X, Home, CarFront, BookOpen, BedDouble, PartyPopper, HelpCircle, Headphones, Info, Images, Ticket, Shield, Calculator, MessageCircle, Phone, LogOut, LogIn, UserPlus,
} from "lucide-react";
import { getAuthToken, setAuthToken, HAS_BACKEND } from "../lib/api";
import { wa, PHONE_TEL } from "../lib/contact";

const NAV = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/safaris", label: "Safaris", icon: CarFront },
  { to: "/jawai-guide", label: "Jawai Guide", icon: BookOpen },
  { to: "/hotels", label: "Stays", icon: BedDouble },
  { to: "/gallery", label: "Gallery", icon: Images },
  { to: "/celebrate", label: "Celebrate", icon: PartyPopper, dot: true },
  { to: "/faq", label: "FAQ", icon: HelpCircle },
  { to: "/about", label: "About", icon: Info, wide: true }, // top bar only on wide screens; always in the menu and footer
  { to: "/contact", label: "Contact", icon: Headphones },
];

function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Jawai Unfiltered home">
      <JuMark className="h-9 w-9" />
      <span className="whitespace-nowrap font-display text-lg font-semibold tracking-tight text-stone-900">
        Jawai <span className="text-saffron-700">Unfiltered</span>
      </span>
    </Link>
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => setOpen(false), [location]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  // Read the saved login after mount (and on every page change, which covers
  // login/logout), so pre-rendered HTML and the first browser render match.
  const [{ token, user }, setAuth] = useState({ token: null, user: null });
  useEffect(() => {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      saved = null;
    }
    setAuth({ token: getAuthToken(), user: saved });
  }, [location]);

  function handleLogout() {
    setAuthToken(null);
    localStorage.removeItem("user");
    setAuth({ token: null, user: null });
    navigate("/login");
  }

  const links = token ? [...NAV.slice(0, 4), { to: "/bookings", label: "My Trips", icon: Ticket }, ...NAV.slice(4)] : NAV;
  // Hindi guides (/hi/jawai-guide/...) light up "Jawai Guide" too
  const hindiGuide = location.pathname.startsWith("/hi/jawai-guide");
  const on = (isActive, to) => isActive || (hindiGuide && to === "/jawai-guide");

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-stone-200/70 bg-white/90 backdrop-blur-md" role="banner">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo />

          <nav aria-label="Primary navigation" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {links.map(({ to, label, end, dot, wide }) => (
                <li key={to} className={wide ? "hidden xl:block" : undefined}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `relative whitespace-nowrap rounded-full px-2 py-2 text-sm font-semibold transition xl:px-3 ${
                        on(isActive, to) ? "bg-sand-100 text-saffron-700" : "text-stone-600 hover:text-stone-900"
                      }`
                    }
                  >
                    {label}
                    {dot && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-saffron-500 animate-pulse" />}
                  </NavLink>
                </li>
              ))}
              {user?.is_admin && (
                <li>
                  <Link to="/admin" rel="nofollow" title="Admin" aria-label="Admin" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 xl:px-3">
                    <Shield size={17} aria-hidden="true" />
                  </Link>
                </li>
              )}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden lg:flex items-center gap-2">
              {token ? (
                <button onClick={handleLogout} title="Logout" aria-label="Logout" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-100 xl:px-4">
                  <LogOut size={16} aria-hidden="true" className="xl:hidden" /> <span className="hidden xl:inline">Logout</span>
                </button>
              ) : HAS_BACKEND && (
                <Link to="/login" className="whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-100 xl:px-4">
                  Login
                </Link>
              )}
            </div>
            {/* One line, never squeezed: a square icon button on small laptops
                (1024-1279 px, where the menu is longest), full label elsewhere. */}
            <Link
              to="/price-calculator"
              aria-label="Plan safari"
              className="ju-btn hidden sm:inline-flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-saffron-600 px-4 text-base text-white shadow-md shadow-saffron-600/25 hover:bg-saffron-500 transition lg:w-11 lg:px-0 xl:w-auto xl:px-4"
            >
              <Calculator size={16} aria-hidden="true" /> <span className="lg:hidden xl:inline">Plan <em>safari</em></span>
            </Link>
            <button
              onClick={() => setOpen((v) => !v)}
              className="lg:hidden grid h-11 w-11 place-items-center rounded-full text-stone-800 hover:bg-stone-100"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? "Close menu" : "Open menu"}
            >
              {open ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 top-16 z-40 lg:hidden bg-dusk-950/40 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <nav
            id="mobile-menu"
            aria-label="Mobile primary navigation"
            className="ju-sheet max-h-[calc(100dvh-4rem)] overflow-y-auto rounded-b-[2rem] bg-sand-50 px-4 pb-6 pt-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <ul className="ju-stagger grid grid-cols-2 gap-2">
              {links.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-2xl px-4 py-4 font-semibold transition ${
                        on(isActive, to) ? "bg-dusk-900 text-white" : "bg-white text-stone-800 ring-1 ring-stone-200/70"
                      }`
                    }
                  >
                    <Icon size={19} className="text-saffron-500" /> {label}
                  </NavLink>
                </li>
              ))}
              {user?.is_admin && (
                <li>
                  <Link to="/admin" rel="nofollow" className="flex items-center gap-3 rounded-2xl bg-white px-4 py-4 font-semibold text-rose-600 ring-1 ring-stone-200/70">
                    <Shield size={19} /> Admin
                  </Link>
                </li>
              )}
            </ul>

            <Link to="/price-calculator" className="ju-btn mt-3 flex items-center justify-center gap-2 rounded-2xl bg-saffron-600 py-4 text-lg text-white">
              <Calculator size={18} /> <span>Plan my <em>safari</em></span>
            </Link>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <a href={wa()} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-2xl bg-[#15803d] py-3.5 font-semibold text-white">
                <MessageCircle size={18} /> WhatsApp
              </a>
              <a href={PHONE_TEL} className="flex items-center justify-center gap-2 rounded-2xl bg-dusk-900 py-3.5 font-semibold text-white">
                <Phone size={18} /> Call
              </a>
            </div>

            <div className={`mt-4 border-t border-sand-200 pt-4 ${HAS_BACKEND ? "" : "hidden"}`}>
              {token ? (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-stone-500">Signed in as <strong className="text-stone-800">{user?.name || "you"}</strong></span>
                  <button onClick={handleLogout} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50">
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3 font-semibold ring-1 ring-stone-200">
                    <LogIn size={17} /> Login
                  </Link>
                  <Link to="/signup" className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3 font-semibold ring-1 ring-stone-200">
                    <UserPlus size={17} /> Sign up
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
