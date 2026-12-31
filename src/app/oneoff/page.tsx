import type { Metadata } from "next";
import OneOff from "@/components/oneoff/OneOff";
import { parseCode } from "@/lib/oneoff/room";
import { pageMetadata } from "@/lib/seo";
import styles from "./oneoff.module.css";

type Params = Promise<{ room?: string | string[] }>;
const codeFrom = async (params: Params) => {
  const { room } = await params;
  return parseCode(typeof room === "string" ? room : null);
};

export async function generateMetadata({ searchParams }: { searchParams: Params }): Promise<Metadata> {
  const code = await codeFrom(searchParams);
  return {
    ...pageMetadata({
      path: "/oneoff",
      title: code ? "Join my One-Off game" : "One-Off: be right, be different",
      description: "A live math game for friends. Everyone makes the same number, and the rarest way of making it wins. Free, no account.",
    }),
    // Shared by link while it's being tried out with friends.
    robots: { index: false, follow: false },
  };
}

export default async function OneOffPage({ searchParams }: { searchParams: Params }) {
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>One-Off</h1>
      <p className={styles.lede}>Be right. Be the only one.</p>
      <OneOff linkCode={await codeFrom(searchParams)} />
    </div>
  );
}
