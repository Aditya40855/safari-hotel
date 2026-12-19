import React from "react";
import { NavLink } from "react-router-dom";

// One slim tab bar shared by every admin page.
const TABS = [
  { to: "/admin/bookings", label: "Bookings" },
  { to: "/admin/booking-requests", label: "Trip plans" },
  { to: "/admin/bills", label: "Bills" },
  { to: "/admin/driver-slips", label: "Driver slips" },
  { to: "/admin/inventory", label: "Inventory" },
  { to: "/admin/sightings", label: "Sightings" },
  { to: "/admin/gallery", label: "Gallery" },
  { to: "/admin/reviews", label: "Reviews" },
  { to: "/admin/email", label: "Email" },
  { to: "/admin/indexing", label: "Indexing" },
  { to: "/admin/safaris/new", label: "+ Safari" },
  { to: "/admin/hotels/new", label: "+ Hotel" },
];

export default function AdminNav() {
  return (
    <nav aria-label="Admin" className="ju-noscroll -mx-3 mb-4 flex gap-1 overflow-x-auto border-b border-gray-200 px-3 sm:mx-0 sm:px-0">
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          className={({ isActive }) =>
            `shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold transition ${
              isActive ? "border-orange-600 text-gray-900" : "border-transparent text-gray-500 hover:text-gray-800"
            }`
          }
        >
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}
