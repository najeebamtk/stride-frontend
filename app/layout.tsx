import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import AnnouncementBar from "@/components/offer/AnnouncementBar";
import WelcomeOffer from "@/components/offer/WelcomeOffer";
import LoyaltyRewardNotice from "@/components/offer/LoyaltyRewardNotice";
import { site } from "@/lib/site";
import "./globals.css";

// next/font downloads the font at build time and serves it from your own site
// (no request to Google from the shopper's browser).
const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });

// Default <title> and <meta description> for every page.
// "%s" is replaced by a page's own title, e.g. "Sneakers | Stride".
export const metadata: Metadata = {
  title: { default: `${site.name} — ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
};

/**
 * The root layout wraps every page, like Magento's default.xml:
 * header on top, the page in the middle ({children}), footer at the bottom.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="flex min-h-screen flex-col bg-white font-sans text-stone-900 antialiased">
        {/* Depends on who's visiting (guest / first order / returning customer) */}
        <Suspense fallback={null}>
          <AnnouncementBar />
        </Suspense>
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        {/* Guests only — checks the login cookie, so it streams in behind Suspense */}
        <Suspense fallback={null}>
          <WelcomeOffer />
        </Suspense>
        {/* Signed-in customers with an unused loyalty code: one-time "you've unlocked 30% off" popup */}
        <Suspense fallback={null}>
          <LoyaltyRewardNotice />
        </Suspense>
      </body>
    </html>
  );
}
