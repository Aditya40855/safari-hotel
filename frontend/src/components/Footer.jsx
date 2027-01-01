import React from "react";
import JuMark from "./JuMark";
import { Link } from "react-router-dom";
import { InstagramLink, GoogleReviewLink } from "./Social";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "../lib/contact";
import { monthKey } from "../lib/season";
import { SeasonFooterLinks } from "./SeasonStories";

export default function Footer() {
  return (
    <footer
      className="bg-dusk-950 text-gray-300 pt-6 md:pt-8 pb-6 font-sans border-t border-gray-800"
      aria-label="Footer with company information and navigation links"
    >
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12 mb-6 md:mb-8">
        
        {/* 1. BRAND & DESCRIPTION */}
        <div>
          <Link 
            to="/" 
            className="text-2xl font-black text-white tracking-tight flex items-center gap-1 mb-4"
          >
            <JuMark className="mr-2 h-10 w-10 ring-1 ring-white/15" />
            <span>Jawai</span><span className="text-saffron-700">Unfiltered</span>
          </Link>
          <p className="text-sm leading-relaxed text-gray-400 mb-4 max-w-sm">
            Leopard safaris and heritage stays in Jawai, Rajasthan, planned by a local team.
          </p>
          <div className="mb-6 flex flex-wrap gap-2">
            <InstagramLink tone="dark" />
            <GoogleReviewLink tone="dark" />
          </div>
        </div>

        {/* 2. EXPLORE LINKS */}
        <nav className="hidden md:block" aria-label="Explore site navigation">
          <h2 className="text-white font-bold text-lg mb-4">Safaris &amp; Stays</h2>
          <ul className="space-y-3 text-sm">
            <li>
              <Link to="/safaris" className="hover:text-saffron-700 transition-colors">All Jeep Safaris</Link>
            </li>
            <li>
              <Link to="/safaris/morning-leopard-safari" className="hover:text-saffron-700 transition-colors">Morning Leopard Safari</Link>
            </li>
            <li>
              <Link to="/safaris/evening-leopard-safari" className="hover:text-saffron-700 transition-colors">Evening Leopard Safari</Link>
            </li>
            <li>
              <Link to="/safaris/special-private-safari" className="hover:text-saffron-700 transition-colors">Private Safari</Link>
            </li>
            <li>
              <Link to="/safaris/bird-watching-safari" className="hover:text-saffron-700 transition-colors">Bird Watching Safari</Link>
            </li>
            <li>
              <Link to="/hotels" className="hover:text-saffron-700 transition-colors">Stays in Jawai</Link>
            </li>
            <li>
              <Link to="/price-calculator" className="hover:text-saffron-700 transition-colors">Trip Price Calculator</Link>
            </li>
          </ul>
        </nav>

        {/* 2b. JAWAI GUIDES LINKS */}
        <nav className="hidden md:block" aria-label="Jawai guides navigation">
          <h2 className="text-white font-bold text-lg mb-4">Jawai Guides</h2>
          <ul className="space-y-3 text-sm">
            <li>
              <Link
                to="/jawai-guide"
                className="hover:text-saffron-700 transition-colors"
              >
                Jawai Travel Guide
              </Link>
            </li>
            <li>
              <Link to="/sightings" className="hover:text-saffron-700 transition-colors">
                Recent Leopard Sightings
              </Link>
            </li>
            <li>
              <Link to="/gallery" className="hover:text-saffron-700 transition-colors">
                Photo &amp; Video Gallery
              </Link>
            </li>
            <li>
              <Link
                to="/jawai-guide/leopard-safari-guide"
                className="hover:text-saffron-700 transition-colors"
              >
                Leopard Safari Guide
              </Link>
            </li>
            <li>
              <Link
                to="/jawai-guide/best-time-to-visit"
                className="hover:text-saffron-700 transition-colors"
              >
                Best Time to Visit Jawai
              </Link>
            </li>
            <li>
              <Link
                to="/jawai-guide/jawai-safari-price-2026-27"
                className="hover:text-saffron-700 transition-colors"
              >
                Jawai Safari Price 2026–27
              </Link>
            </li>
            <li>
              <Link
                to="/jawai-guide/jawai-vs-other-safaris"
                className="hover:text-saffron-700 transition-colors"
              >
                Jawai vs Other Safaris
              </Link>
            </li>
          </ul>
        </nav>

        {/* 3. SUPPORT LINKS */}
        <nav className="hidden md:block" aria-label="Support and legal navigation">
          <h2 className="text-white font-bold text-lg mb-4">Support</h2>
          <ul className="space-y-3 text-sm">
            <li><Link to="/about" className="hover:text-saffron-700 transition-colors">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-saffron-700 transition-colors">Contact Us</Link></li>
            <li><Link to="/legal#privacy" className="hover:text-saffron-700 transition-colors">Privacy Policy</Link></li>
            <li><Link to="/legal#terms" className="hover:text-saffron-700 transition-colors">Terms & Conditions</Link></li>
            <li><Link to="/legal#refund" className="hover:text-saffron-700 transition-colors">Cancellation Policy</Link></li>
          </ul>
        </nav>

        {/* 4. CONTACT INFO */}
        <address 
          className="pt-3 md:pt-0 border-t border-gray-800 md:border-none not-italic"
        >
          <h2 className="text-white font-bold text-lg mb-4 md:mb-6">Contact</h2>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-3">
              <span className="text-saffron-700 mt-1" aria-hidden="true">📍</span>
              <span>
                04 band line, paota,<br/>
                <span>Jodhpur</span>, <span>Rajasthan</span> - <span>342006</span>
              </span>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-saffron-700" aria-hidden="true">📞</span>
              <a href="tel:+917742540855" className="hover:text-white font-medium">+91 77425 40855</a>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-saffron-700" aria-hidden="true">✉️</span>
              <a href="mailto:info@JawaiUnfiltered.com" className="hover:text-white">info@JawaiUnfiltered.com</a>
            </li>
            <li className="flex items-center gap-3">
              <span className="text-saffron-700" aria-hidden="true">📸</span>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white">Instagram @{INSTAGRAM_HANDLE}</a>
            </li>
          </ul>
        </address>
      </div>

      <SeasonFooterLinks />

      {/* RAZORPAY COMPLIANCE & MSME REGISTRATION ROW */}
      <nav 
        className="max-w-7xl mx-auto px-6 flex flex-wrap justify-center gap-4 text-xs text-gray-400 mt-6 border-t border-gray-800 pt-4"
        aria-label="Legal and registration information"
      >
        <Link to="/legal#terms" className="hover:text-saffron-700 transition-colors">Terms of Service</Link>
        <Link to="/legal#privacy" className="hover:text-saffron-700 transition-colors">Privacy Policy</Link>
        <Link to="/legal#refund" className="hover:text-saffron-700 transition-colors">Refund & Cancellation</Link>
        <Link to="/legal#shipping" className="hover:text-saffron-700 transition-colors">Shipping Policy</Link>
        <span className="text-gray-600" aria-hidden="true">|</span>
        <span className="text-gray-400 font-medium">Registration: UDYAM-RJ-22-0193418</span>
      </nav>

      {/* COPYRIGHT BAR */}
      <div 
        className="max-w-7xl mx-auto px-6 pt-5 mt-5 border-t border-gray-800 text-center flex flex-col md:flex-row justify-between items-center text-xs text-gray-400"
        aria-label="Copyright and credits"
      >
        {/* the year the page was built for, so the browser shows the same text */}
        <p>&copy; {monthKey().slice(0, 4)} <span>Jawai Unfiltered</span>. All rights reserved.</p>
        <div className="mt-2 md:mt-0">
           <span>Made with <span role="img" aria-label="love">❤️</span> in Rajasthan</span>
        </div>
      </div>
    </footer>
  );
}