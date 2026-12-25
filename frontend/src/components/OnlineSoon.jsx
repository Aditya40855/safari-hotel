// Shown instead of the login, sign-up, account and admin screens while the
// site has no backend (HAS_BACKEND in lib/api.js).
import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { MessageCircle } from "lucide-react";
import { wa } from "../lib/contact";

export default function OnlineSoon() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <Helmet>
        <title>Accounts are not available right now | Jawai Unfiltered</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <h1 className="font-display text-3xl font-semibold text-stone-900">Accounts are not available right now</h1>
      <p className="mt-3 text-stone-600">
        You don't need an account to book. Choose a safari and send us your dates on WhatsApp. For a booking you
        already have, message us and we'll help.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <a href={wa("Hello Jawai Unfiltered, I need help with a booking.")} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#15803d] px-6 py-3 ju-btn text-white">
          <MessageCircle size={18} aria-hidden="true" /> Message us
        </a>
        <Link to="/safaris" className="inline-flex items-center justify-center rounded-full bg-sand-100 px-6 py-3 ju-btn text-stone-800">See safaris</Link>
      </div>
    </div>
  );
}
