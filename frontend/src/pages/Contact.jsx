import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import {
  MessageCircle, Phone, Mail, MapPin, Send, Headphones, CarFront, BedDouble, PartyPopper, HelpCircle, BookOpen, Calculator, ArrowRight,
} from "lucide-react";
import { PageHero } from "@/components/ui";
import { sendContactMessage, HAS_BACKEND } from "@/lib/api";
import { track } from "@/lib/track";
import { wa, PHONE_TEL, PHONE_DISPLAY, EMAIL, ADDRESS, INSTAGRAM_URL, GOOGLE_PROFILE_URL } from "@/lib/contact";
import { InstagramLink, GoogleReviewLink, ReviewQr } from "@/components/Social";

const SITE = "https://www.jawaiunfiltered.com";

const TOPICS = [
  { value: "Leopard safari", icon: CarFront },
  { value: "Stay", icon: BedDouble },
  { value: "Celebration", icon: PartyPopper },
  { value: "Something else", icon: HelpCircle },
];

const METHODS = [
  { icon: MessageCircle, title: "WhatsApp", text: "Fastest reply", href: wa(), cta: "Start chat", tone: "bg-[#15803d] text-white", external: true },
  { icon: Phone, title: "Call us", text: PHONE_DISPLAY, href: PHONE_TEL, cta: "Call now", tone: "bg-saffron-600 text-white" },
  { icon: Mail, title: "Email", text: EMAIL, href: `mailto:${EMAIL}`, cta: "Write to us", tone: "bg-dusk-900 text-white" },
];

export default function Contact() {
  const [form, setForm] = useState({ name: "", phone: "", topic: "Leopard safari", dates: "", guests: "", msg: "", company_website: "" });
  const [sent, setSent] = useState(""); // the message we last received a copy of
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const body = [
    `Hello Jawai Unfiltered, I'm ${form.name}.`,
    `Topic: ${form.topic}`,
    form.dates ? `Dates: ${form.dates}` : null,
    form.guests ? `Guests: ${form.guests}` : null,
    form.phone ? `My number: ${form.phone}` : null,
    "",
    form.msg,
  ]
    .filter((l) => l !== null)
    .join("\n");

  const sendWhatsApp = (e) => {
    e.preventDefault();
    // Our own copy first; the same message is not sent twice.
    if (sent !== body) {
      const { msg, ...rest } = form;
      sendContactMessage({ ...rest, message: msg }).then((ok) => ok && setSent(body));
    }
    track("contact_message", { topic: form.topic });
    window.open(wa(body), "_blank", "noopener");
  };

  const mailHref = `mailto:${EMAIL}?subject=${encodeURIComponent(`${form.topic} enquiry — ${form.name || "website"}`)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="min-h-screen bg-sand-50 pb-20">
      <Helmet>
        <title>Contact Jawai Unfiltered | Leopard Safari & Stay Bookings</title>
        <meta name="description" content="Talk to our Jawai team on WhatsApp, phone or email. Get help with leopard safaris, stays and celebrations in Jawai, Rajasthan." />
        <link rel="canonical" href={`${SITE}/contact`} />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ContactPage",
            name: "Contact Jawai Unfiltered",
            url: `${SITE}/contact`,
            mainEntity: {
              "@type": "Organization",
              name: "Jawai Unfiltered",
              url: SITE,
              email: EMAIL,
              telephone: "+917742540855",
              address: { "@type": "PostalAddress", streetAddress: "04 Band Line, Paota", addressLocality: "Jodhpur", addressRegion: "Rajasthan", postalCode: "342006", addressCountry: "IN" },
              sameAs: [INSTAGRAM_URL, GOOGLE_PROFILE_URL],
            },
          })}
        </script>
      </Helmet>

      <PageHero
        eyebrow="Contact"
        eyebrowIcon={Headphones}
        title="Talk to people who"
        accent="live here"
        sub="Questions about safaris, stays or a special occasion? Message us — a real person from our Rajasthan team replies."
        crumbs={[{ label: "Home", to: "/" }, { label: "Contact" }]}
      />

      <div className="relative z-10 mx-auto -mt-10 max-w-6xl px-4 md:px-6">
        {/* quick methods */}
        <div className="ju-stagger grid grid-cols-3 gap-2 sm:gap-3">
          {METHODS.map(({ icon: Icon, title, text, href, cta, tone, external }) => (
            <a
              key={title}
              href={href}
              {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
              className="group flex flex-col sm:flex-row items-center gap-2 sm:gap-4 rounded-3xl bg-white p-3 sm:p-5 text-center sm:text-left shadow-lg ring-1 ring-stone-200/70 hover:-translate-y-0.5 hover:shadow-xl transition-all"
            >
              <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${tone} group-hover:scale-105 transition-transform`}>
                <Icon size={24} />
              </span>
              <span className="min-w-0 sm:flex-1">
                <span className="block font-display text-sm sm:text-lg font-semibold text-stone-900">{title}</span>
                <span className="hidden sm:block truncate text-sm text-stone-500">{text}</span>
              </span>
              <span className="hidden lg:inline-flex items-center gap-1 text-sm font-bold text-saffron-700">
                {cta} <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
              </span>
            </a>
          ))}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          {/* form */}
          <form onSubmit={sendWhatsApp} className="rounded-[2rem] bg-white p-5 sm:p-8 shadow-sm ring-1 ring-stone-200/70">
            <h2 className="font-display text-2xl md:text-3xl font-semibold">Send us a message</h2>
            <p className="mt-1 text-sm text-stone-500">{HAS_BACKEND ? "We get your message straight away, and WhatsApp opens so we can chat there too." : "Fill this in and it opens WhatsApp with your message ready to send."}</p>
            {/* Spam trap: hidden from people and screen readers; bots fill it in. */}
            <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
              <label>Company website<input type="text" name="company_website" tabIndex={-1} autoComplete="off" value={form.company_website} onChange={set("company_website")} /></label>
            </div>

            <fieldset className="mt-6">
              <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-500">I'm asking about</legend>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TOPICS.map(({ value, icon: Icon }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={form.topic === value}
                    onClick={() => setForm((f) => ({ ...f, topic: value }))}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl px-3 py-3 text-xs font-semibold transition ${
                      form.topic === value ? "bg-dusk-900 text-white shadow-md" : "bg-sand-50 text-stone-600 ring-1 ring-sand-200 hover:ring-saffron-400"
                    }`}
                  >
                    <Icon size={18} className={form.topic === value ? "text-saffron-400" : "text-saffron-700"} /> {value}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Your name" required value={form.name} onChange={set("name")} placeholder="Full name" autoComplete="name" />
              <Field label="Phone (optional)" type="tel" value={form.phone} onChange={set("phone")} placeholder="+91" autoComplete="tel" inputMode="tel" />
              <Field label="Travel dates (optional)" value={form.dates} onChange={set("dates")} placeholder="e.g. 12–14 Jan" />
              <Field label="Guests (optional)" value={form.guests} onChange={set("guests")} placeholder="e.g. 2 adults, 1 child" />
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-500">Message</span>
                <textarea
                  required
                  rows={4}
                  value={form.msg}
                  onChange={set("msg")}
                  placeholder="Tell us what you have in mind…"
                  className="w-full resize-none rounded-2xl bg-sand-50 p-4 ring-1 ring-sand-200 outline-none focus:ring-2 focus:ring-saffron-500"
                />
              </label>
            </div>

            {sent && (
              <p role="status" className="mt-6 rounded-2xl bg-green-50 px-4 py-3 text-sm text-green-900">
                Thank you, we have your message. {form.phone ? "We'll call or message you soon." : "Press send in WhatsApp too, so we can reply to you."}
              </p>
            )}
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button type="submit" className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#15803d] px-6 py-4 ju-btn text-white hover:brightness-105 active:scale-[0.98] transition">
                <Send size={18} /> <span>Send on <em>WhatsApp</em></span>
              </button>
              <a href={mailHref} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-sand-100 px-6 py-4 ju-btn text-stone-700 hover:bg-sand-200 transition">
                <Mail size={18} /> <span>Send by <em>email</em></span>
              </a>
            </div>
          </form>

          {/* side */}
          <div className="grid gap-4 content-start">
            <div className="rounded-[2rem] bg-gradient-to-br from-dusk-900 via-dusk-800 to-[#7a3448] p-6 text-white">
              <MapPin className="text-saffron-400" />
              <h3 className="mt-3 font-display text-xl font-semibold">Our office</h3>
              <p className="mt-1 text-white/75">{ADDRESS}</p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-base ju-btn ring-1 ring-white/20 hover:bg-white/20"
              >
                Open in Maps <ArrowRight size={14} />
              </a>
            </div>

            <div className="rounded-[2rem] bg-white p-6 ring-1 ring-stone-200/70">
              <h3 className="font-display text-xl font-semibold">Follow and review us</h3>
              <p className="mt-1 text-sm text-stone-500">
                Leopard sightings and safari moments on Instagram. Been on a safari with us? A Google review helps other travellers find us.
              </p>
              <div className="mt-4 flex items-center gap-4">
                <ReviewQr size={96} className="hidden sm:block" />
                <div className="grid flex-1 gap-2 [&>a]:justify-center">
                  <InstagramLink />
                  <GoogleReviewLink />
                  <p className="hidden text-center text-xs text-stone-400 sm:block">Scan the code with your phone to review</p>
                </div>
              </div>
            </div>

            <div className="rounded-[2rem] bg-white p-6 ring-1 ring-stone-200/70">
              <h3 className="font-display text-xl font-semibold">Quick answers</h3>
              <ul className="mt-3 divide-y divide-stone-100">
                {[
                  { to: "/faq", icon: HelpCircle, t: "Frequently asked questions" },
                  { to: "/price-calculator", icon: Calculator, t: "Estimate your trip cost" },
                  { to: "/jawai-guide/best-time-to-visit", icon: BookOpen, t: "Best time to visit Jawai" },
                  { to: "/jawai-guide/travel-awareness/book-genuine-jawai-safari", icon: BookOpen, t: "How to book a genuine safari" },
                ].map(({ to, icon: Icon, t }) => (
                  <li key={to}>
                    <Link to={to} className="group flex items-center gap-3 py-3 text-stone-700 hover:text-saffron-700">
                      <Icon size={18} className="text-saffron-700" />
                      <span className="flex-1 font-medium">{t}</span>
                      <ArrowRight size={16} className="text-stone-300 group-hover:translate-x-0.5 group-hover:text-saffron-700 transition" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-stone-500">{label}</span>
      <input {...props} className="w-full rounded-2xl bg-sand-50 px-4 py-3.5 ring-1 ring-sand-200 outline-none focus:ring-2 focus:ring-saffron-500" />
    </label>
  );
}
