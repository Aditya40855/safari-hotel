import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ShieldCheck, FileText, RefreshCcw, Truck, Mail } from 'lucide-react';
import SEO from '../components/SEO';

import "../lib/fonts.js";
const LegalPages = () => {
  const [activeTab, setActiveTab] = useState('terms');
  // /legal#refund (or #privacy, #shipping) opens that policy directly.
  const { hash } = useLocation();
  useEffect(() => {
    const key = hash.replace('#', '');
    if (['terms', 'privacy', 'refund', 'shipping'].includes(key)) setActiveTab(key);
  }, [hash]);

  const policies = {
    terms: {
      title: "Terms & Conditions",
      icon: <FileText size={20} />,
      content: `
Welcome to Jawai Unfiltered, a Rajasthan-based experiential travel brand offering ethical wildlife safaris, nature stays, and curated desert experiences around Jawai Bandh.

By booking with us, you agree to the following terms:

1. Wildlife Sightings:
   Jawai Unfiltered works with experienced local trackers and forest-authorized guides. However, wildlife sightings (including leopards) are natural occurrences and cannot be guaranteed.

2. Responsible Conduct:
   All guests must strictly follow Forest Department regulations. Any off-roading, loud disturbances, feeding wildlife, or unsafe behavior may result in immediate termination of the safari without refund.

3. Identity Verification:
   Valid government-issued identification (Aadhar Card, Passport, or equivalent) is mandatory for safari permits and hotel check-ins.

4. Liability Disclaimer:
   Jawai Unfiltered is not responsible for personal injury, loss, or damage caused by natural events, wildlife behavior, weather conditions, or third-party transport services.

5. Certifications & Ethics:
   Jawai Unfiltered operates under responsible tourism principles and holds MSCE certification, reflecting our commitment to ethical tourism practices, sustainability, and guest safety.

6. Governing Law:
   These terms are governed by and construed in accordance with the laws of India.
      `
    },
    privacy: {
      title: "Privacy Policy",
      icon: <ShieldCheck size={20} />,
      content: `
At Jawai Unfiltered, your privacy and data security are taken seriously.

We collect and process the following information:

1. Booking Information:
   Name, contact number, email address, and government ID details are collected solely for safari permits, hotel reservations, and regulatory compliance.

2. Payment Information:
   All payments are processed securely via Razorpay. Jawai Unfiltered does not store or process your card or banking details.

3. Data Usage & Sharing:
   Your information is shared only with essential partners such as forest authorities, hotels, or service providers required to fulfill your booking.

4. Data Retention:
   Personal data is retained only for as long as necessary to fulfill booking obligations and comply with legal requirements.

5. Website Analytics:
   To understand how visitors use the website and to improve it, we use Google Analytics and Microsoft Clarity. They record anonymous usage such as pages visited, clicks (such as tapping WhatsApp, a call button or sending a booking request), scrolling and device type, using cookies. Your name, phone number, email and messages are never sent to them. Microsoft Clarity may record how a page is used (mouse movement, taps and scrolling) as a replay; text typed into forms is masked and is not recorded, and nothing is recorded on account, booking or admin pages. This data is not used to identify you or sold. Learn more in the Microsoft Privacy Statement (privacy.microsoft.com) and Google's privacy policy (policies.google.com/privacy).

6. Guest Reviews:
   When you write a review we store your name, email address, rating, text, month of visit and any photos you add. Only your first name and the initial of your last name, the rating, the text, the month and the photos are shown on the website; your email is never shown and is used only to check whether you booked with us (for the "Verified guest" badge) and to contact you about your review. Every review is checked for spam before it appears. We publish positive and negative reviews alike and never edit what guests write. To change or remove your review, email info@jawaiunfiltered.com.

7. Your Rights:
   You may request access, correction, or deletion of your personal data by contacting us at info@jawaiunfiltered.com.

Last updated: December 2026
      `
    },
    refund: {
      title: "Cancellation & Refund",
      icon: <RefreshCcw size={20} />,
      content: `
Our cancellation and refund policy is simple and fair. Booking a safari is free; once we confirm it, you pay a small confirmation amount to secure your jeep. That amount is fully refundable when you cancel in time:

1. Safaris on a weekday (Monday to Friday):
   Cancel at least 24 hours before your safari for a 100% refund.

2. Safaris on a Saturday or Sunday:
   Cancel at least 2 days (48 hours) before your safari for a 100% refund.

3. Refund timing:
   Your refund reaches your account within 48 hours of your cancellation request.

4. Prefer to come another day?
   Instead of a refund, you can move the amount to your next safari with us. Just tell us when you cancel.

5. Late cancellations:
   Cancellations made after these times are not eligible for a refund.

How to cancel:
• Cancel from "My bookings" on our website, or
• Message us on WhatsApp or email info@jawaiunfiltered.com with your booking ID.

Important Notes:
• If we or the forest department cancel a safari (for example due to weather or park closure), you get a full refund or a free new date, whichever you prefer.
• Date changes are subject to availability and forest department approval.
• Hotel stays: the cancellation terms for your stay are shared with you when we confirm the booking.

Last updated: December 2026
      `
    },
    shipping: {
      title: "Shipping & Delivery",
      icon: <Truck size={20} />,
      content: `
Jawai Unfiltered provides service-based travel experiences and does not ship physical products.

Digital Delivery:
• Safari permits, hotel vouchers, and booking confirmations are delivered digitally via Email and WhatsApp.
• Delivery typically occurs within 24 hours of successful payment.

For any assistance related to booking delivery or documentation, please contact:
info@jawaiunfiltered.com

Last updated: January 2026
      `
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 text-gray-800">
      <SEO
        title="Terms, Privacy & Refund Policies"
        description="Booking terms, privacy policy, cancellation and refund rules, and booking delivery details for Jawai Unfiltered safaris and stays in Jawai, Rajasthan."
        canonical="https://www.jawaiunfiltered.com/legal"
      />
      <h1 className="text-3xl font-bold mb-8 text-center text-saffron-700">Legal & Policies</h1>
      <div className="flex flex-wrap justify-center gap-4 mb-8">
        {Object.keys(policies).map((key) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            aria-pressed={activeTab === key}
            className={`flex items-center gap-2 px-6 py-3 rounded-full font-semibold transition-all ${
              activeTab === key ? 'bg-saffron-600 text-white shadow-lg' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {policies[key].icon} {policies[key].title}
          </button>
        ))}
      </div>
      <div className="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm">
        <h2 className="text-2xl font-bold mb-4">{policies[activeTab].title}</h2>
        <div className="whitespace-pre-line leading-relaxed text-gray-600">
          {policies[activeTab].content}
        </div>
      </div>
    </div>
  );
};

export default LegalPages;