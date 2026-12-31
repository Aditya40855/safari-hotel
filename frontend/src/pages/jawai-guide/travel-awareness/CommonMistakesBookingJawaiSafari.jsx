import React from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";

import "../../../lib/fonts.js";
import { seasonLabel } from "../../../lib/season";
import QuickAnswer from "../../../components/QuickAnswer";
export default function CommonMistakesBookingJawaiSafari() {
  const faqs = [
    {
      q: "Is Jawai Safari safe for families and children?",
      a: <>Yes, it is safe when booked properly. Learn more about <Link to="/jawai-guide/travel-awareness/jawai-safari-safety" className="underline">Jawai Safari Safety</Link>.</>
    },
    {
      q: "Are very cheap Jawai safaris a scam?",
      a: <>Low prices often mean limited experience. See <Link to="/jawai-guide/price-vs-experience" className="underline">Jawai Safari Price vs Experience</Link> for details.</>
    },
    {
      q: "What is a reasonable price range for Jawai Safari?",
      a: <>Reasonable prices cover key zones and time. Check <Link to="/jawai-guide/safari-pricing-guide" className="underline">Cost Breakdown</Link> for guidance.</>
    },
    {
      q: "Are leopard sightings guaranteed in Jawai?",
      a: <>No sightings are guaranteed; wildlife is unpredictable. Understand routes at <Link to="/jawai-guide/jawai-safari-routes" className="underline">Jawai Safari Routes</Link>.</>
    },
    {
      q: "Do all Jawai safaris cover the same areas?",
      a: <>Safari coverage varies by route and timing. Explore <Link to="/jawai-guide/jawai-safari-routes" className="underline">Jawai Safari Routes</Link> to know more.</>
    },
    {
      q: "Is it safe to book Jawai Safari online?",
      a: <>Booking is safe with clear confirmation. Learn <Link to="/jawai-guide/travel-awareness/book-genuine-jawai-safari" className="underline">how to book a genuine Jawai safari</Link>.</>
    },
    {
      q: "Can elderly travelers join Jawai Safari?",
      a: <>Yes, but inform in advance for comfort. See family and elderly tips at <Link to="/jawai-guide/jawai-safari-cost-for-2-4-families" className="underline">Family Safari Guide</Link>.</>
    },
    {
      q: "Why do Jawai Safari prices vary so much?",
      a: <>Prices depend on routes, time, and vehicle quality. Check <Link to="/jawai-guide/price-vs-experience" className="underline">Price vs Experience</Link> for insights.</>
    },
    {
      q: "Is Jawai Safari legal and regulated?",
      a: <>Yes, it follows local guidelines. Avoid unverified offers — read <Link to="/jawai-guide/travel-awareness/book-genuine-jawai-safari" className="underline">how to spot a genuine safari operator</Link>.</>
    },
    {
      q: "What should I ask before confirming a safari?",
      a: <>Ask about routes, timing, and inclusions. See our <Link to="/jawai-guide/travel-awareness/book-genuine-jawai-safari" className="underline">detailed Jawai safari booking advice</Link>.</>
    }
  ];

  return (
    <article className="bg-white">
      <Helmet>
        <title>{`Jawai Safari Booking Mistakes to Avoid (${seasonLabel()} Guide)`}</title>
        <meta
          name="description"
          content="The most common mistakes tourists make when booking a Jawai safari: pricing, safety, zones and sightings, and how to avoid a poor experience."
        />
        <link
          rel="canonical"
          href="https://www.jawaiunfiltered.com/jawai-guide/travel-awareness/common-booking-mistakes"
        />

        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": faqs.map(f => ({
              "@type": "Question",
              "name": f.q,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": typeof f.a === "string" ? f.a : f.a.props.children.filter(c => typeof c === "string").join(" ").trim()
              }
            }))
          })}
        </script>
      </Helmet>

      {/* Breadcrumbs */}
      <nav className="max-w-5xl mx-auto px-4 pt-6 text-sm text-gray-600">
        <Link to="/" className="hover:underline">Home</Link> ›{" "}
        <Link to="/jawai-guide" className="hover:underline">Jawai Guide</Link> ›{" "}
        <span className="text-gray-700">Booking Mistakes</span>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-4 py-12">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight">
          Common Mistakes Tourists Make While Booking Jawai Safari
        </h1>
        <QuickAnswer path="/jawai-guide/travel-awareness/common-booking-mistakes" />
        <p className="ju-lead mt-4 text-xl text-gray-600">
          Jawai Safari is a beautiful and safe wildlife experience. Most disappointing
          trips happen not because of the safari itself, but due to booking mistakes.
          This guide explains what usually goes wrong — and how to avoid it.
        </p>

        <div className="mt-6 p-4 border-l-4 border-green-600 bg-green-50 text-green-900">
          <strong>Quick verdict:</strong> Jawai Safari is not risky — poor booking
          decisions are.
        </div>
      </section>

      {/* Content Sections */}
      <section className="max-w-5xl mx-auto px-4 space-y-10">
        <article>
          <h2 className="text-2xl font-semibold text-gray-900">
            Mistake #1: Choosing Safari Only Based on Lowest Price
          </h2>
          <p className="mt-3 text-gray-700">
            Many travelers assume that all Jawai safaris offer the same experience.
            In reality, pricing directly affects route coverage, time spent in leopard
            zones, and overall comfort. Extremely low prices usually mean shorter routes
            or restricted zones — not a scam, but a reduced experience.
          </p>
        </article>

        <article>
          <h2 className="text-2xl font-semibold text-gray-900">
            Mistake #2: Assuming Leopard Sightings Are Guaranteed
          </h2>
          <p className="mt-3 text-gray-700">
            Leopards in Jawai are wild and free-roaming. Any operator promising guaranteed
            sightings is being misleading. Ethical safaris focus on habitat exploration,
            not false promises.
          </p>
        </article>

        <article>
          <h2 className="text-2xl font-semibold text-gray-900">
            Mistake #3: Not Asking About Safari Routes and Zones
          </h2>
          <p className="mt-3 text-gray-700">
            Jawai consists of multiple landscapes including granite hills, water bodies,
            and grasslands. Route selection significantly impacts what you see during
            the safari.
          </p>
        </article>

        <article>
          <h2 className="text-2xl font-semibold text-gray-900">
            Mistake #4: Booking Without Written Confirmation
          </h2>
          <p className="mt-3 text-gray-700">
            Verbal promises or casual messages often lead to confusion. Always ensure
            written confirmation with timing and vehicle details before arrival.
          </p>
        </article>

        <article>
          <h2 className="text-2xl font-semibold text-gray-900">
            Mistake #5: Ignoring Comfort and Physical Requirements
          </h2>
          <p className="mt-3 text-gray-700">
            Safari routes can be bumpy. Elderly travelers or families with small children
            should discuss comfort preferences in advance.
          </p>
        </article>
      </section>

      {/* Checklist */}
      <section className="max-w-5xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-semibold text-gray-900">
          Before You Book: Quick Checklist
        </h2>
        <ul className="mt-4 grid md:grid-cols-2 gap-3 text-gray-700 list-disc list-inside">
          <li>Clear safari duration and timing</li>
          <li>Route and zone coverage explained</li>
          <li>Written confirmation provided</li>
          <li>Vehicle type and seating clarified</li>
          <li>Family and comfort suitability discussed</li>
          <li>No unrealistic wildlife guarantees</li>
        </ul>
      </section>

      {/* Internal Links */}
      <section className="max-w-5xl mx-auto px-4 pb-12">
        <h2 className="text-xl font-semibold text-gray-900">Related Guides</h2>
        <ul className="mt-4 space-y-2 text-green-700">
          <li>
            <Link to="/jawai-guide/price-vs-experience" className="hover:underline">
              Jawai Safari Price vs Experience
            </Link>
          </li>
          <li>
            <Link to="/jawai-guide/travel-awareness/book-genuine-jawai-safari" className="hover:underline">
              How to Book Genuine Jawai Safari
            </Link>
          </li>
          <li>
            <Link to="/jawai-guide/travel-awareness/jawai-safari-safety" className="hover:underline">
              Jawai Safari Safety Guide
            </Link>
          </li>
          <li>
            <Link to="/price-calculator" className="hover:underline">
              Jawai Safari Price Calculator
            </Link>
          </li>
        </ul>
      </section>

      {/* FAQ */}
      <section className="max-w-5xl mx-auto px-4 pb-16">
        <h2 className="text-2xl font-semibold text-gray-900">Frequently Asked Questions</h2>
        <div className="mt-6 space-y-4">
          {faqs.map((f, i) => (
            <div key={i} className="border rounded-lg p-4">
              <h3 className="font-medium text-gray-900">{f.q}</h3>
              <p className="mt-2 text-gray-700">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust Footer */}
      <section className="bg-gray-50 border-t">
        <div className="max-w-5xl mx-auto px-4 py-6 text-sm text-gray-600">
          Written with insights from local Jawai safari coordinators.  
          Last updated: January 2027.
        </div>
      </section>
    </article>
  );
}