// src/App.jsx
import React, { Suspense, lazy, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

// 1. CRITICAL IMPORTS: Load these instantly for the user
import Header from "./components/Header";
import Footer from "./components/Footer";
import RequireAuth from "./components/RequireAuth";
import OnlineSoon from "./components/OnlineSoon";
import NotFound from "./pages/NotFound";
import { HAS_BACKEND } from "./lib/api";
import { trackContactLinks } from "./lib/track";
import Loading from "./components/Loading";
import ContactHub from './components/ContactHub'; // <--- Ensure this path is correct
// Site themes (Admin > Site themes): strip, colours and decoration per page
import { useSiteThemes, themeFor, PageThemeContext, ThemeStrip, FooterScene, DecorPart } from "./components/theme/SiteTheme";
import { pageGroupOf, themeVars } from "./themes/core";
const Home = lazy(() => import("./pages/Home"));
const FAQPage = lazy(() => import("./pages/SEO/Header_Faq"));
const LegalPages = lazy(() => import("./pages/LegalPages"));
const Celebrations = lazy(() => import("./pages/Celebrations"));
const JawaiPhotography = lazy(() => import("./pages/jawai-guide/JawaiPhotography"));

// 2. SEMI-CRITICAL: Lazy load but prioritized by the browser
const Hotels = lazy(() => import("./pages/Hotels"));
const HotelDetail = lazy(() => import("./pages/HotelDetail"));
const Safaris = lazy(() => import("./pages/Safaris"));
const SafariDetail = lazy(() => import("./pages/SafariDetail"));

const JawaiGuideIndex = lazy(() => import("./pages/jawai-guide/JawaiGuideIndex"));
const LeopardSafariGuide = lazy(() => import("./pages/jawai-guide/LeopardSafariGuide"));
const BestTimeToVisitJawai = lazy(() =>
  import("./pages/jawai-guide/BestTimeToVisitJawai")
);
const SafariBudget = lazy(() => import("./pages/jawai-guide/safaribudget"));
const JawaiVsOtherSafaris = lazy(() => import("./pages/jawai-guide/JawaiVsOtherSafaris"));
const PriceCalculator = lazy(() => import("./pages/PriceCal/PriceCalculator"));
const JawaiSafariPriceCalculatorGuide = lazy(() => import("./pages/jawai-guide/JawaiSafariPriceCalculatorGuide"));
const Jawaisafaripackage = lazy(() => import("./pages/jawai-guide/Jawaisafaripackage"));
const TravelSafetyInJawai= lazy(() => import("./pages/jawai-guide/TravelSafetyInJawai"));
const HowToReachJawai = lazy(() => import("./pages/jawai-guide/HowToReachJawai"));
const JawaiItinerary = lazy(() => import("./pages/jawai-guide/JawaiItinerary"));
const WhatToExpectJawaiSafari = lazy(() => import("./pages/jawai-guide/WhatToExpectJawaiSafari"));
const JawaiSafariTimings = lazy(() => import("./pages/jawai-guide/JawaiSafariTimings"));
const About = lazy(() => import("./pages/About"));
const Sightings = lazy(() => import("./pages/Sightings"));
const SightingsMonth = lazy(() => import("./pages/SightingsMonth"));
const Gallery = lazy(() => import("./pages/Gallery"));
const GalleryItem = lazy(() => import("./pages/GalleryItem"));
const JawaiSafariPrice2026 = lazy(() => import("./pages/jawai-guide/JawaiSafariPrice2026"));
const AdminSightings = lazy(() => import("./pages/admin/AdminSightings"));
const AdminGallery = lazy(() => import("./pages/admin/AdminGallery"));
const AdminReviews = lazy(() => import("./pages/admin/AdminReviews"));
const AdminEmail = lazy(() => import("./pages/admin/AdminEmail"));
const AdminTelegram = lazy(() => import("./pages/admin/AdminTelegram"));
const AdminSearch = lazy(() => import("./pages/admin/AdminSearch"));
const AdminTheme = lazy(() => import("./pages/admin/AdminTheme"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminBills = lazy(() => import("./pages/admin/AdminBills"));
const AdminBillEditor = lazy(() => import("./pages/admin/AdminBillEditor"));
const AdminDriverSlips = lazy(() => import("./pages/admin/AdminDriverSlips"));
const AdminSlipEditor = lazy(() => import("./pages/admin/AdminSlipEditor"));
const JawaiSafariRoutesExplained = lazy(() => import("./pages/jawai-guide/JawaiSafariRoutesExplained"));
const JawaiSafariCostForFamilies = lazy(() => import("./pages/jawai-guide/JawaiSafariCostForFamilies"));
const IsJawaiSafariWorthIt = lazy(() => import("./pages/jawai-guide/IsJawaiSafariWorthIt"));
const JawaiSafariVsRanthamboreVsGir = lazy(() => import("./pages/jawai-guide/JawaiSafariVsRanthamboreVsGir"));
const WhyJawaiSafariFeelsPersonal  = lazy(() => import("./pages/jawai-guide/WhyJawaiSafariFeelsPersonal"));
const JawaiSafariPriceVsExperience  = lazy(() => import("./pages/jawai-guide/travel-awareness/JawaiSafariPriceVsExperience"));
const JawaiSafariSafetyGuide  = lazy(() => import("./pages/jawai-guide/travel-awareness/JawaiSafariSafetyGuide"));
const  HowToBookGenuineJawaiSafari = lazy(() => import("./pages/jawai-guide/travel-awareness/HowToBookGenuineJawaiSafari"));
const CommonMistakesBookingJawaiSafari = lazy(() => import("./pages/jawai-guide/travel-awareness/CommonMistakesBookingJawaiSafari"));
const DriverAndFamilyFacilitiesInJawai = lazy(() => import("./pages/jawai-guide/travel-awareness/DriverAndFamilyFacilitiesInJawai"));
const IsLeopardSafariSaferThanTigerSafari = lazy(() => import("./pages/jawai-guide/travel-awareness/IsLeopardSafariSaferThanTigerSafari"));
const ThingsToDoInJawai = lazy(() => import("./pages/jawai-guide/ThingsToDoInJawai"));
const JawaiBirdWatching = lazy(() => import("./pages/jawai-guide/JawaiBirdWatching"));
const JawaiSafariRules = lazy(() => import("./pages/jawai-guide/JawaiSafariRules"));
const RabariAndLeopards = lazy(() => import("./pages/jawai-guide/RabariAndLeopards"));
const UdaipurToJawai = lazy(() => import("./pages/jawai-guide/UdaipurToJawai"));
const AhmedabadToJawai = lazy(() => import("./pages/jawai-guide/AhmedabadToJawai"));
const GirVsJawai = lazy(() => import("./pages/jawai-guide/GirVsJawai"));
// Season pages (data/seasonStories.js)
const NewYearInJawai = lazy(() => import("./pages/jawai-guide/NewYearInJawai"));
const DiwaliInJawai = lazy(() => import("./pages/jawai-guide/DiwaliInJawai"));
const WinterSafariInJawai = lazy(() => import("./pages/jawai-guide/WinterSafariInJawai"));
// Hindi versions of the top guides (lib/languages.js pairs them with English)
const SafariPricingHi = lazy(() => import("./pages/hi/SafariPricingHi"));
const BestTimeHi = lazy(() => import("./pages/hi/BestTimeHi"));
const HowToReachHi = lazy(() => import("./pages/hi/HowToReachHi"));
const JawaiRanthamboreGirHi = lazy(() => import("./pages/hi/JawaiRanthamboreGirHi"));
const JawaiVsOtherSafarisHi = lazy(() => import("./pages/hi/JawaiVsOtherSafarisHi"));
const NewYearHi = lazy(() => import("./pages/hi/NewYearHi"));
const DiwaliHi = lazy(() => import("./pages/hi/DiwaliHi"));
const WinterSafariHi = lazy(() => import("./pages/hi/WinterSafariHi"));

// 3. NON-CRITICAL: User Utilities
const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Contact = lazy(() => import("./pages/Contact"));

// 4. LOW PRIORITY (Admin): Heavy files that users never see
const AdminBookings = lazy(() => import("./pages/admin/AdminBooking"));
const AdminAddHotel = lazy(() => import("./pages/admin/AdminAddHotel"));
const AdminAddSafari = lazy(() => import("./pages/admin/AdminAddSafari"));
const AdminInventory = lazy(() => import("./pages/admin/AdminInventory"));
const GuideLayout = lazy(() => import("./components/RelatedGuides"));
import { LanguageAlternates } from "./components/Language";
const AdminBookingRequests = lazy(() => import("./pages/admin/AdminBookingRequests") )

/* After the page has loaded and the browser is idle, download the code for
   the main pages, so tapping a link shows the page at once. Skipped when the
   visitor asked to save data or is on a very slow connection. */
const WARM_PAGES = [
  () => import("./pages/Home"),
  () => import("./pages/Safaris"),
  () => import("./pages/SafariDetail"),
  () => import("./pages/Hotels"),
  () => import("./pages/PriceCal/PriceCalculator"),
  () => import("./pages/jawai-guide/JawaiGuideIndex"),
  () => import("./components/RelatedGuides"),
  () => import("./pages/Celebrations"),
  () => import("./pages/Contact"),
  () => import("./pages/SEO/Header_Faq"),
];
function useWarmPages() {
  useEffect(() => {
    const c = navigator.connection;
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ""))) return;
    let cancelled = false;
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
    const start = () =>
      setTimeout(() => {
        // one at a time, each in an idle moment, so it never competes with the visitor
        const next = (i) => {
          if (cancelled || i >= WARM_PAGES.length) return;
          idle(() => WARM_PAGES[i]().catch(() => {}).finally(() => next(i + 1)));
        };
        next(0);
      }, 2500);
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => { cancelled = true; };
  }, []);
}

export default function App() {
  const location = useLocation();
  useWarmPages();
  useEffect(trackContactLinks, []);
  const hideFooter = location.pathname === "/price-calculator";
  // Admin pages are work screens: no marketing footer or floating chat buttons.
  const isAdminPage = location.pathname.startsWith("/admin");
  const isPrivatePage = /^\/(admin|login|signup|bookings)/.test(location.pathname);
  // This page's theme (none on admin, login and account pages).
  const themes = useSiteThemes();
  const group = pageGroupOf(location.pathname);
  const theme = themeFor(themes, group);

  return (
    /* Added 'relative' and 'overflow-x-hidden' to ensure fixed elements stay in view */
    <PageThemeContext.Provider value={theme}>
    <div className="min-h-screen bg-sand-50 font-sans text-gray-900 flex flex-col relative overflow-x-clip" style={themeVars(theme)}>
      {/* Admin screens have their own frame (pages/admin/AdminLayout.jsx). */}
      <LanguageAlternates />
      {!isAdminPage && <Header />}
      
      {/* data-clarity-mask: Microsoft Clarity records no text on private pages */}
      <main className={`${isAdminPage ? "" : "pt-20"} relative flex-grow`} data-clarity-mask={isPrivatePage ? "true" : undefined}>
        <ThemeStrip theme={theme} />
        {group !== "home" && <DecorPart part="fx" theme={theme} />}
        <Suspense fallback={<Loading />}>
          <Routes>
            {/* Home and SEO pages load instantly */}
            <Route path="/" element={<Home />} />
            <Route path="/faq" element={<FAQPage />} />
            <Route path="/jawai-guide" element={<JawaiGuideIndex />} />
            {/* Guide articles: the article plus "Keep reading" links (GuideLayout) */}
<Route element={<GuideLayout />}>
<Route
  path="/jawai-guide/leopard-safari-guide"
  element={<LeopardSafariGuide />}
/>
<Route
  path="/jawai-guide/best-time-to-visit"
  element={<BestTimeToVisitJawai />}
/>
<Route
  path="/jawai-guide/safari-pricing-guide"
  element={<SafariBudget />}
/>
<Route
  path="/jawai-guide/jawai-vs-other-safaris"
  element={<JawaiVsOtherSafaris />}
/>
<Route
  path="/jawai-guide/jawai-safari-package"
  element={<Jawaisafaripackage />}
/>
<Route path="/jawai-guide/jawai-safari-cost-breakdown" element={<Navigate to="/jawai-guide/safari-pricing-guide" replace />} />
<Route
  path="/jawai-guide/jawai-safari-price-calculator"
  element={<JawaiSafariPriceCalculatorGuide />}
/>
<Route
  path="/jawai-guide/jawai-safari-photography-guide"
  element={<JawaiPhotography />}
/>
<Route path="/jawai-guide/jawai-booking-guide" element={<Navigate to="/jawai-guide" replace />} />
<Route
  path="/jawai-guide/how-to-reach-jawai"
  element={<HowToReachJawai />}
/>
<Route
  path="/jawai-guide/jawai-2-day-itinerary"
  element={<JawaiItinerary />}
/>
<Route
  path="/jawai-guide/what-to-expect-on-jawai-safari"
  element={<WhatToExpectJawaiSafari />}
/>
<Route path="/jawai-guide/jawai-safari-timings" element={<JawaiSafariTimings />} />
<Route path="/jawai-guide/things-to-do-in-jawai" element={<ThingsToDoInJawai />} />
<Route path="/jawai-guide/jawai-bird-watching" element={<JawaiBirdWatching />} />
<Route path="/jawai-guide/jawai-safari-rules" element={<JawaiSafariRules />} />
<Route path="/jawai-guide/rabari-shepherds-and-leopards" element={<RabariAndLeopards />} />
<Route path="/jawai-guide/udaipur-to-jawai" element={<UdaipurToJawai />} />
<Route path="/jawai-guide/ahmedabad-to-jawai" element={<AhmedabadToJawai />} />
<Route path="/jawai-guide/gir-vs-jawai" element={<GirVsJawai />} />
<Route path="/jawai-guide/new-year-in-jawai" element={<NewYearInJawai />} />
<Route path="/jawai-guide/diwali-in-jawai" element={<DiwaliInJawai />} />
<Route path="/jawai-guide/winter-safari-in-jawai" element={<WinterSafariInJawai />} />
<Route
  path="/jawai-guide/travel-safety"
  element={<TravelSafetyInJawai />}
/>
<Route
  path="/jawai-guide/price-vs-experience"
  element={<JawaiSafariPriceVsExperience />}
/>
<Route
  path="/jawai-guide/jawai-safari-routes"
  element={<JawaiSafariRoutesExplained />}
/>
<Route
  path="/jawai-guide/travel-awareness/jawai-safari-safety"
  element={<JawaiSafariSafetyGuide />}
/>
<Route
  path="/jawai-guide/travel-awareness/book-genuine-jawai-safari"
  element={<HowToBookGenuineJawaiSafari />}
/>
<Route
  path="/jawai-guide/travel-awareness/common-booking-mistakes"
  element={<CommonMistakesBookingJawaiSafari />}
/>
<Route
  path="/jawai-guide/travel-awareness/driver-family-facilities"
  element={<DriverAndFamilyFacilitiesInJawai />}
/>
<Route
  path="/jawai-guide/jawai-safari-cost-for-2-4-families"
  element={<JawaiSafariCostForFamilies />}
/>
<Route path="/jawai-guide/is-jawai-safari-worth-the-price" element={<Navigate to="/jawai-guide/is-jawai-safari-worth-it" replace />} />
<Route
  path="/jawai-guide/jawai-vs-ranthambore-vs-gir"
  element={<JawaiSafariVsRanthamboreVsGir />}
/>
<Route
  path="/jawai-guide/why-jawai-safari-feels-personal"
  element={<WhyJawaiSafariFeelsPersonal />}
/>
<Route
  path="/jawai-guide/is-jawai-safari-worth-it"
  element={<IsJawaiSafariWorthIt />}
/>
<Route
  path="/jawai-guide/travel-awareness/leopard-vs-tiger-safari-safety"
  element={<IsLeopardSafariSaferThanTigerSafari />}
/>
</Route>
            {/* Hindi guides: outside GuideLayout, they end with Hindi links */}
            <Route path="/hi/jawai-guide/safari-pricing-guide" element={<SafariPricingHi />} />
            <Route path="/hi/jawai-guide/best-time-to-visit" element={<BestTimeHi />} />
            <Route path="/hi/jawai-guide/how-to-reach-jawai" element={<HowToReachHi />} />
            <Route path="/hi/jawai-guide/jawai-vs-ranthambore-vs-gir" element={<JawaiRanthamboreGirHi />} />
            <Route path="/hi/jawai-guide/jawai-vs-other-safaris" element={<JawaiVsOtherSafarisHi />} />
            <Route path="/hi/jawai-guide/new-year-in-jawai" element={<NewYearHi />} />
            <Route path="/hi/jawai-guide/diwali-in-jawai" element={<DiwaliHi />} />
            <Route path="/hi/jawai-guide/winter-safari-in-jawai" element={<WinterSafariHi />} />

            
            {/* Lazy-loaded routes */}
            <Route path="/login" element={HAS_BACKEND ? <Login /> : <OnlineSoon />} />
            <Route path="/signup" element={HAS_BACKEND ? <Signup /> : <OnlineSoon />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/about" element={<About />} />
            <Route path="/sightings" element={<Sightings />} />
            <Route path="/sightings/:month" element={<SightingsMonth />} />
            <Route path="/gallery" element={<Gallery kind="photo" />} />
            <Route path="/gallery/videos" element={<Gallery kind="video" />} />
            <Route path="/gallery/photo/:slug" element={<GalleryItem kind="photo" />} />
            <Route path="/gallery/video/:slug" element={<GalleryItem kind="video" />} />
            <Route path="/jawai-guide/jawai-safari-price-2026-27" element={<JawaiSafariPrice2026 />} />
            <Route path="/hotels" element={<Hotels />} /> 
            <Route path="/hotels/:id" element={<HotelDetail />} />
            <Route path="/safaris" element={<Safaris />} />
            <Route path="/safaris/:id" element={<SafariDetail />} />
            <Route path="/legal" element={<LegalPages />} />
            <Route path="/celebrate" element={<Celebrations />} />
            <Route path="/price-calculator" element={<PriceCalculator />} />
            <Route path="*" element={<NotFound />} />
            {/* Protected routes */}
            <Route path="/bookings" element={<RequireAuth><Dashboard /></RequireAuth>} />
            {/* Admin: one frame (sidebar + phone menu) around every screen */}
            <Route path="/admin" element={<RequireAuth><AdminLayout /></RequireAuth>}>
              <Route index element={<AdminDashboard />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="booking-requests" element={<AdminBookingRequests />} />
              <Route path="bills" element={<AdminBills />} />
              <Route path="bills/new" element={<AdminBillEditor key="new-bill" />} />
              <Route path="bills/:id" element={<AdminBillEditor key="edit-bill" />} />
              <Route path="driver-slips" element={<AdminDriverSlips />} />
              <Route path="driver-slips/new" element={<AdminSlipEditor key="new-slip" />} />
              <Route path="driver-slips/:id" element={<AdminSlipEditor key="edit-slip" />} />
              <Route path="theme" element={<AdminTheme />} />
              <Route path="inventory" element={<AdminInventory />} />
              <Route path="hotels/new" element={<AdminAddHotel />} />
              <Route path="safaris/new" element={<AdminAddSafari />} />
              <Route path="hotels/:id/edit" element={<AdminAddHotel key="edit-hotel" />} />
              <Route path="safaris/:id/edit" element={<AdminAddSafari key="edit-safari" />} />
              <Route path="sightings" element={<AdminSightings />} />
              <Route path="gallery" element={<AdminGallery />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="search" element={<AdminSearch />} />
              <Route path="indexing" element={<Navigate to="/admin/search#indexing" replace />} />
              <Route path="email" element={<AdminEmail />} />
              <Route path="telegram" element={<AdminTelegram />} />
            </Route>
          </Routes>
        </Suspense>
        {/* margin sketches: on the home page, below the hero */}
        {theme?.decor === "full" && <DecorPart part="gutters" theme={theme} />}
      </main>

      {!hideFooter && !isAdminPage && <FooterScene theme={theme} />}
      {!hideFooter && !isAdminPage && <Footer />}

      {/* CRITICAL: ContactHub must be OUTSIDE Suspense/Routes.
          This ensures it remains persistent and floats above the entire layout.
      */}
      {/* The price calculator has its own bottom bar with WhatsApp and Call. */}
      {!hideFooter && !isAdminPage && <ContactHub />}
    </div>
    </PageThemeContext.Provider>
  );
}