import React from "react";
import { Link } from "react-router-dom";
import GuidePage, { SafariLinks } from "../components/GuidePage";
import { InstagramLink, GoogleReviewLink } from "../components/Social";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "../lib/contact";

const PHONE = "+91 77425 40855";

const faqs = [
  {
    q: "Who runs Jawai Unfiltered?",
    a: "Jawai Unfiltered is run by a local team that plans and runs leopard safaris in open jeeps and arranges stays in Jawai, Pali district, Rajasthan. The business is registered under Udyam (UDYAM-RJ-22-0193418) and its office is at 04 Band Line, Paota, Jodhpur.",
  },
  {
    q: "Is Jawai Unfiltered a reseller or an agent?",
    a: "No. We plan and run the safaris ourselves with local drivers and trackers, so you talk directly to the team that takes you out.",
  },
  {
    q: "How do I book with Jawai Unfiltered?",
    a: "Send a free booking request on the website, call or WhatsApp " + PHONE + ". We confirm by call or WhatsApp, then a small confirmation amount secures your jeep. No payment is taken online to enquire.",
  },
  {
    q: "What is your cancellation policy?",
    a: "Cancel at least 24 hours before a weekday safari, or 2 days before a Saturday or Sunday safari, for a full refund within 48 hours. You can also move the amount to another safari.",
  },
];

export default function About() {
  return (
    <GuidePage
      path="/about"
      type="AboutPage"
      title="About Jawai Unfiltered | Local Leopard Safari Team"
      description="Jawai Unfiltered is a registered local team running leopard safaris in open jeeps and planning stays in Jawai, Rajasthan. Who we are and how we work."
      h1="About Jawai Unfiltered"
      intro="We are a local team that runs leopard safaris in open jeeps and plans stays in Jawai, the granite hill country of Rajasthan where wild leopards live alongside Rabari herders and village temples."
      crumbs={[{ label: "About us" }]}
      answer={
        <>
          Jawai Unfiltered is a registered Rajasthan business (Udyam UDYAM-RJ-22-0193418) that plans and runs leopard safaris in
          Jawai ourselves, with no resellers in between. Safaris are priced per jeep, booking requests are free, and the team
          confirms every trip personally by call or WhatsApp.
        </>
      }
      facts={[
        ["What we do", "Leopard safaris, bird watching, stays and celebrations in Jawai"],
        ["Where", "Jawai, Pali district, Rajasthan, India"],
        ["Office", "04 Band Line, Paota, Jodhpur, Rajasthan 342006"],
        ["Registration", "Udyam UDYAM-RJ-22-0193418"],
        ["Phone / WhatsApp", PHONE],
        ["Email", "info@jawaiunfiltered.com"],
        ["Instagram", <a key="ig" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-saffron-700 underline">@{INSTAGRAM_HANDLE}</a>],
      ]}
      sections={[
        {
          id: "who-we-are",
          h2: "Who we are",
          body: (
            <>
              <p>
                Jawai Unfiltered started with a simple idea: visitors should be able to see Jawai's leopards with people who know
                these hills, at a fair and clear price, without going through layers of agents.
              </p>
              <p>
                Our drivers and trackers know the hill ranges, the leopards' usual routes and the village families who share the
                land with them. That local knowledge is what makes a good sighting possible, and it is what we offer.
              </p>
            </>
          ),
        },
        {
          id: "what-we-do",
          h2: "What we offer",
          body: (
            <ul>
              <li>
                <Link to="/safaris">Leopard safaris</Link> in open jeeps: morning (around sunrise), evening (into sunset) and a longer
                private safari.
              </li>
              <li>
                <Link to="/safaris/bird-watching-safari">Bird watching</Link> with a local guide.
              </li>
              <li>
                <Link to="/hotels">Stays</Link> from simple eco and heritage stays to luxury safari lodges.
              </li>
              <li>
                <Link to="/celebrate">Celebrations</Link>: birthdays, anniversaries and proposals in the hills.
              </li>
              <li>
                Free trip planning with the <Link to="/price-calculator">price calculator</Link>.
              </li>
            </ul>
          ),
        },
        {
          id: "how-we-work",
          h2: "How we work",
          body: (
            <ol>
              <li>
                <strong>Clear prices.</strong> Safaris are priced per jeep (up to 7 people), not per person: about ₹3,600–₹5,600 for
                a morning or evening safari and ₹5,000–₹7,000 for the private safari.
              </li>
              <li>
                <strong>Free requests.</strong> You send a request; we call or WhatsApp to confirm the slot and pickup time. A small
                confirmation amount then secures your jeep.
              </li>
              <li>
                <strong>Fair cancellation.</strong> Full refund if you cancel 24 hours before a weekday safari or 2 days before a
                weekend safari, refunded within 48 hours, or moved to another safari. See the{" "}
                <Link to="/legal#refund">refund policy</Link>.
              </li>
              <li>
                <strong>Respect for the leopards.</strong> We keep a calm distance, never block a leopard's path and follow the
                trackers' lead. Sightings are never guaranteed, because these are wild animals.
              </li>
            </ol>
          ),
        },
        {
          id: "why-jawai",
          h2: "Why Jawai",
          body: (
            <>
              <p>
                Jawai is not a national park. Leopards live in the granite hills around the Jawai dam, close to villages, and the
                local Rabari herders have shared this land with them for generations. With no zone lotteries and few vehicles, a
                safari here feels slower and more personal.
              </p>
              <p>
                Read more in our <Link to="/jawai-guide">Jawai travel guide</Link>, the{" "}
                <Link to="/jawai-guide/leopard-safari-guide">leopard safari guide</Link> and{" "}
                <Link to="/jawai-guide/why-jawai-safari-feels-personal">why Jawai feels more personal</Link>.
              </p>
            </>
          ),
        },
        {
          id: "contact",
          h2: "Contact us",
          body: (
            <>
              <p>
                Call or WhatsApp <a href="tel:+917742540855">{PHONE}</a>, email{" "}
                <a href="mailto:info@jawaiunfiltered.com">info@jawaiunfiltered.com</a>, or use the{" "}
                <Link to="/contact">contact page</Link>. Follow our sightings on Instagram, and if you have been on a safari
                with us, a Google review helps other travellers find us.
              </p>
            </>
          ),
        },
      ]}
      faqs={faqs}
      updated="December 2026"
      updatedIso="2026-12-11"
    >
      <div className="mt-10 flex flex-wrap gap-2">
        <InstagramLink />
        <GoogleReviewLink />
      </div>
      <SafariLinks />
    </GuidePage>
  );
}
