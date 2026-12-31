// The frame around every admin screen: a sidebar on computers, a top bar
// with a slide-in menu on phones. Sections are grouped by what you are
// doing (daily work / the website / getting found), and the red counts show
// what is waiting (from /api/admin/overview, refreshed every 2 minutes).
import React, { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import {
  LayoutDashboard, CalendarCheck, ClipboardList, ReceiptText, CarFront, Sparkles, Binoculars, Images, Star,
  Store, Search, Mail, BellRing, ExternalLink, LogOut, Menu, X,
} from "lucide-react";
import JuMark from "../../components/JuMark";
import { adminOverview, setAuthToken } from "../../lib/api";

export const ADMIN_GROUPS = [
  {
    items: [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true, hint: "Today at a glance" }],
  },
  {
    title: "Daily work",
    items: [
      { to: "/admin/bookings", label: "Bookings", icon: CalendarCheck, badge: "pendingBookings", hint: "Confirm and set pickups" },
      { to: "/admin/booking-requests", label: "Trip plans", icon: ClipboardList, badge: "newTripPlans", hint: "Price calculator enquiries" },
      { to: "/admin/bills", label: "Bills", icon: ReceiptText, hint: "PDF bills for guests" },
      { to: "/admin/driver-slips", label: "Driver slips", icon: CarFront, hint: "Pickup slips for drivers" },
      { to: "/admin/telegram", label: "Telegram alerts", icon: BellRing, hint: "Check and test your bots" },
    ],
  },
  {
    title: "Website",
    items: [
      { to: "/admin/theme", label: "Site themes", icon: Sparkles, hint: "Festival and style looks, per page" },
      { to: "/admin/inventory", label: "Safaris & stays", icon: Store, hint: "Prices, photos, discounts" },
      { to: "/admin/sightings", label: "Sightings", icon: Binoculars, hint: "Post what you saw" },
      { to: "/admin/gallery", label: "Gallery", icon: Images, hint: "Photos and videos" },
      { to: "/admin/reviews", label: "Reviews", icon: Star, badge: "pendingReviews", hint: "Approve and reply" },
    ],
  },
  {
    title: "Get found",
    items: [
      { to: "/admin/search", label: "Google Search", icon: Search, hint: "Clicks, searches, indexing" },
      { to: "/admin/email", label: "Email guests", icon: Mail, hint: "Review requests and news" },
    ],
  },
];

function NavList({ counts, onPick }) {
  return (
    <nav aria-label="Admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {ADMIN_GROUPS.map((g, gi) => (
        <div key={gi}>
          {g.title && <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">{g.title}</p>}
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const n = it.badge ? counts?.[it.badge] || 0 : 0;
              return (
                <li key={it.to}>
                  <NavLink
                    to={it.to}
                    end={it.end}
                    onClick={onPick}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition ${
                        isActive ? "bg-orange-50 text-orange-800 ring-1 ring-orange-200/70" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <it.icon size={18} aria-hidden className={isActive ? "text-orange-600" : "text-stone-400 group-hover:text-stone-600"} />
                        <span className="flex-1">{it.label}</span>
                        {n > 0 && (
                          <span className="min-w-[1.4rem] rounded-full bg-rose-600 px-1.5 py-0.5 text-center text-[11px] font-bold leading-none text-white" aria-label={`${n} waiting`}>
                            {n > 99 ? "99+" : n}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SideFooter({ onLogout }) {
  return (
    <div className="space-y-0.5 border-t border-stone-200 px-3 py-3">
      <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-100">
        <ExternalLink size={17} aria-hidden className="text-stone-400" /> View website
      </a>
      <button type="button" onClick={onLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-stone-600 hover:bg-rose-50 hover:text-rose-700">
        <LogOut size={17} aria-hidden className="text-stone-400" /> Log out
      </button>
    </div>
  );
}

function Brand() {
  return (
    <Link to="/admin" className="flex items-center gap-2.5">
      <JuMark className="h-8 w-8" />
      <span className="leading-tight">
        <span className="block font-display text-[17px] font-semibold text-stone-900">Jawai Unfiltered</span>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-orange-700">Admin</span>
      </span>
    </Link>
  );
}

// Name of the open section, for the phone top bar.
function currentLabel(pathname) {
  let best = null;
  for (const g of ADMIN_GROUPS) {
    for (const it of g.items) {
      if (pathname === it.to || (!it.end && pathname.startsWith(`${it.to}/`))) {
        if (!best || it.to.length > best.to.length) best = it;
      }
    }
  }
  if (!best && /^\/admin\/(safaris|hotels)\//.test(pathname)) return "Safaris & stays";
  return best?.label || "Admin";
}

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState(null);

  const refresh = useCallback(() => adminOverview().then(setCounts).catch(() => {}), []);
  useEffect(() => {
    const t = setInterval(refresh, 120000);
    return () => clearInterval(t);
  }, [refresh]);
  // Counts change when you act on a screen: refresh on every move (and at the start).
  useEffect(() => { refresh(); }, [location.pathname, refresh]);

  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  function logout() {
    setAuthToken(null);
    localStorage.removeItem("user");
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-stone-50 lg:pl-64">
      {/* computer: fixed sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-stone-200 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-stone-200 px-5">
          <Brand />
        </div>
        <NavList counts={counts} />
        <SideFooter onLogout={logout} />
      </aside>

      {/* phone / tablet: top bar + slide-in menu */}
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-stone-200 bg-white/95 px-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="relative grid h-10 w-10 place-items-center rounded-xl text-stone-700 hover:bg-stone-100"
          aria-label="Open the admin menu"
          aria-expanded={open}
        >
          <Menu size={22} />
          {counts && counts.pendingBookings + counts.newTripPlans + counts.pendingReviews > 0 && (
            <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-rose-600 ring-2 ring-white" />
          )}
        </button>
        <span className="flex-1 truncate font-semibold text-stone-900">{currentLabel(location.pathname)}</span>
        <JuMark className="h-7 w-7" />
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" className="absolute inset-0 bg-stone-900/40" aria-label="Close the menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col bg-white shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-stone-200 px-4">
              <Brand />
              <button type="button" onClick={() => setOpen(false)} className="grid h-10 w-10 place-items-center rounded-xl text-stone-600 hover:bg-stone-100" aria-label="Close the menu">
                <X size={20} />
              </button>
            </div>
            <NavList counts={counts} onPick={() => setOpen(false)} />
            <SideFooter onLogout={logout} />
          </div>
        </div>
      )}

      <div className="min-w-0">
        <Outlet context={{ counts, refreshCounts: refresh }} />
      </div>
    </div>
  );
}
