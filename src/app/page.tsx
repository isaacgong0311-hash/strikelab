import type { Metadata } from "next";
import HomeView from "./HomeView";
import { SITE_URL, SITE_NAME } from "@/lib/site";

const TITLE = "StrikeLab: how good is your gut?";
const DESCRIPTION =
  "Five quick number guesses a day, the same for everyone. Guess, bet on how close you are, and challenge a friend. Free, no account.";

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

// Today's questions are on the page; without this the first paint would show the day it was built.
export const revalidate = 3600;

export default function Page() {
  return <HomeView />;
}
