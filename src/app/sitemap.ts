import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { getAllLessons } from "@/lib/tracks";
import { getAllBlogPosts } from "@/lib/blog";

/**
 * `lastModified` must reflect when the page's content actually changed.
 *
 * This used to be `new Date()`, which stamped every URL with the moment of the
 * crawl — so the sitemap claimed all 29 pages had just changed, on every single
 * fetch. Google detects lastmod that can't be true and stops trusting the field
 * (it then falls back to its own crawl scheduling and ignores the signal).
 *
 * These are real dates. Bump the one you touched when you edit a page; lesson
 * dates live on the track in @/lib/tracks so they sit next to the content.
 */
const STATIC_PAGES: {
  path: string;
  updated: string;
  priority: number;
  freq: MetadataRoute.Sitemap[number]["changeFrequency"];
}[] = [
  { path: "/lab", updated: "2026-10-21", priority: 0.9, freq: "monthly" },
  { path: "/start", updated: "2026-10-21", priority: 0.8, freq: "monthly" },
  { path: "/", updated: "2026-12-30", priority: 1.0, freq: "weekly" },
  { path: "/amc8", updated: "2026-12-30", priority: 0.9, freq: "weekly" },
  { path: "/play", updated: "2026-12-29", priority: 0.9, freq: "daily" },
  { path: "/train", updated: "2026-11-29", priority: 0.9, freq: "weekly" },
  { path: "/train/sprint", updated: "2026-11-29", priority: 0.7, freq: "monthly" },
  { path: "/train/market", updated: "2026-11-29", priority: 0.7, freq: "monthly" },
  { path: "/train/puzzle", updated: "2026-11-29", priority: 0.8, freq: "daily" },
  { path: "/clubs", updated: "2026-12-03", priority: 0.9, freq: "monthly" },
  { path: "/investing-unit", updated: "2026-12-03", priority: 0.8, freq: "monthly" },
  { path: "/pilot", updated: "2026-09-23", priority: 0.9, freq: "monthly" },
  { path: "/demo", updated: "2026-09-23", priority: 0.8, freq: "monthly" },
  { path: "/lessons", updated: "2026-10-21", priority: 0.9, freq: "weekly" },
  { path: "/playground", updated: "2026-07-14", priority: 0.8, freq: "monthly" },
  { path: "/seasons", updated: "2026-10-16", priority: 0.8, freq: "weekly" },
  { path: "/seasons/practice", updated: "2026-11-16", priority: 0.6, freq: "monthly" },
  { path: "/intensive", updated: "2026-10-19", priority: 0.6, freq: "monthly" },
  { path: "/pricing", updated: "2026-10-19", priority: 0.7, freq: "monthly" },
  { path: "/about", updated: "2026-07-27", priority: 0.6, freq: "monthly" },
  { path: "/faq", updated: "2026-07-24", priority: 0.6, freq: "monthly" },
  { path: "/roadmap", updated: "2026-07-27", priority: 0.5, freq: "monthly" },
  { path: "/blog", updated: "2026-08-11", priority: 0.7, freq: "weekly" },
  { path: "/privacy", updated: "2026-10-21", priority: 0.3, freq: "yearly" },
  { path: "/terms", updated: "2026-08-04", priority: 0.3, freq: "yearly" },
  { path: "/trust", updated: "2026-10-01", priority: 0.4, freq: "monthly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries: MetadataRoute.Sitemap = STATIC_PAGES.map((p) => ({
    url: `${SITE_URL}${p.path}`,
    lastModified: p.updated,
    changeFrequency: p.freq,
    priority: p.priority,
  }));

  // One entry per lesson across all three tracks.
  const lessonEntries: MetadataRoute.Sitemap = getAllLessons().map((l) => ({
    url: `${SITE_URL}/lesson/${l.id}`,
    lastModified: l.contentUpdated,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  // One entry per blog post — picked up automatically as new .mdx files land
  // in content/blog/, no separate registration step needed.
  const blogEntries: MetadataRoute.Sitemap = getAllBlogPosts().map((p) => ({
    url: `${SITE_URL}/blog/${p.slug}`,
    lastModified: p.frontmatter.date,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticEntries, ...lessonEntries, ...blogEntries];
}
