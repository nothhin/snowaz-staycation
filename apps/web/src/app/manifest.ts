import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Golden Bloom Cebu",
    short_name: "Golden Bloom",
    description:
      "Stay, relax, and feel at home at The Golden Bloom Cebu — Urban Deca Homes Banilad, Mandaue City.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf6ef",
    theme_color: "#b78a43",
    icons: [
      {
        src: "/images/golden-bloom/logo.jpg",
        sizes: "1024x1024",
        type: "image/jpeg",
        purpose: "any",
      },
    ],
  };
}
