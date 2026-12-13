import type { MetadataRoute } from "next";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://goldenbloomcebu.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/staff", "/api/", "/deposit/", "/booking-status"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
