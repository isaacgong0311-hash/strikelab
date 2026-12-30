import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StrikeLab: AMC 8 practice-test review",
    short_name: "StrikeLab",
    description:
      "Find out where your AMC 8 practice-test points went, and get a plan up to test day. Free.",
    id: "/",
    start_url: "/amc8",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fafaf9",
    theme_color: "#147038",
    categories: ["education", "finance"],
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png", purpose: "any" },
    ],
  };
}
