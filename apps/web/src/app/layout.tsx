import type { Metadata } from "next";
import { Cormorant_Garamond, Montserrat } from "next/font/google";
import "./globals.css";
import "sweetalert2/dist/sweetalert2.min.css";
import GuestMenu from "./GuestMenu";
import BrowserViewPrompt from "./BrowserViewPrompt";
import { PricingProvider } from "./PricingProvider";
import { getActivePricing } from "@/lib/server/pricing";

const bodyFont = Montserrat({ variable: "--font-body", subsets: ["latin"] });
const displayFont = Cormorant_Garamond({ variable: "--font-display", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://goldenbloomcebu.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "The Golden Bloom Cebu | 2BR Staycation Condo at Urban Deca Homes Banilad",
    template: "%s | The Golden Bloom Cebu",
  },
  description:
    "Book a fully furnished 2-bedroom staycation condo for up to 6 guests at Urban Deca Homes Banilad, Mandaue City — minutes from Cebu IT Park, Ayala Center, and Oakridge. Stay, relax, and feel at home.",
  keywords: [
    "The Golden Bloom Cebu",
    "Cebu staycation",
    "Banilad condo rental",
    "Urban Deca Homes Banilad staycation",
    "Mandaue City staycation",
    "2BR condo near Cebu IT Park",
    "Cebu transient condo",
  ],
  applicationName: "The Golden Bloom Cebu",
  verification: {
    google: "6eYoc4NWF-ILSWMZ7sP8cKCNqsjMKhOcrinuhXUpLvo",
  },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_PH",
    url: siteUrl,
    siteName: "The Golden Bloom Cebu",
    title: "The Golden Bloom Cebu | 2BR Staycation Condo in Banilad, Mandaue",
    description:
      "Stay, relax, and feel at home in a cozy, fully furnished 2-bedroom condo for up to 6 guests near Cebu IT Park and Ayala Center.",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Golden Bloom Cebu | 2BR Staycation Condo in Banilad",
    description:
      "Fully furnished 2-bedroom condo for up to 6 guests at Urban Deca Homes Banilad, Mandaue City, Cebu.",
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "The Golden Bloom",
  },
};
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const pricing = await getActivePricing();
  return <html lang="en" className={`${bodyFont.variable} ${displayFont.variable}`}><body><PricingProvider initial={pricing}>{children}<GuestMenu /><BrowserViewPrompt /></PricingProvider></body></html>;
}
