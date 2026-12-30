import type { Metadata } from "next";
import HomeView from "./HomeView";
import { SITE_URL, SITE_NAME } from "@/lib/site";

const TITLE = "StrikeLab: where did your AMC 8 points go?";
const DESCRIPTION =
  "Mark the problems you missed on an AMC 8 practice test, say what happened, and get a dated study plan up to test day. Free, no account.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

// The page names this year's test dates until they pass; without this it would keep the day it was built.
export const revalidate = 3600;

export default function Page() {
  return <HomeView />;
}
