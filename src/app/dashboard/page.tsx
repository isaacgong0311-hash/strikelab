import Link from "next/link";
import { connection } from "next/server";
import DashboardClient from "./DashboardClient";
import SeasonChecklist from "./SeasonChecklist";
import StudentHomeClient from "./StudentHomeClient";
import { PLANNED_SEASON } from "@/lib/seasons/planned";
import { dashboardSeasonAction, type DashboardAttempt, type DashboardChallenge } from "@/lib/seasons/dashboard";
import { seasonDate } from "@/lib/seasons/seasonDate";
import { getTemplate } from "@/lib/seasons/templates";
import { privatePageMetadata } from "@/lib/seo";
import { getSupabaseServer } from "@/lib/supabase/server";
import styles from "./studentHome.module.css";
import NextSeasonCard from "../seasons/NextSeasonCard";
import { finalWeekOpen, nextSeasonName } from "@/lib/seasons/finale";

export const metadata = privatePageMetadata({
  title: "Dashboard",
  description: "Your season challenge, next lesson, training progress, and record in one place.",
});

async function inviteCount(supabase: NonNullable<Awaited<ReturnType<typeof getSupabaseServer>>>): Promise<number | null> {
  const { data, error } = await supabase.rpc("my_invite_count");
  return error || typeof data !== "number" ? null : data;
}

export default async function DashboardPage() {
  await connection();
  const supabase = await getSupabaseServer();
  const { data: auth } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  if (!supabase || !auth.user) return <DashboardClient />;

  const today = seasonDate(new Date());
  const { data: seasons } = await supabase.from("seasons")
    .select("id, title, starts_on").gte("ends_on", today).order("starts_on").limit(1);
  const season = seasons?.[0] ?? null;
  const { data: challengeRows } = season
    ? await supabase.from("season_challenges")
      .select("id, week, template_slug, opens_at, closes_at")
      .eq("season_id", season.id).order("week")
    : { data: [] };
  const challenges = (challengeRows ?? []) as DashboardChallenge[];
  const { data: attemptRows } = challenges.length > 0
    ? await supabase.from("season_attempts")
      .select("challenge_id, status, deadline, official_score")
      .eq("user_id", auth.user.id)
      .in("challenge_id", challenges.map((challenge) => challenge.id))
    : { data: [] };
  const action = dashboardSeasonAction(new Date(), challenges, (attemptRows ?? []) as DashboardAttempt[]);
  const { data: profile } = await supabase.from("profiles").select("handle").eq("id", auth.user.id).maybeSingle();
  const handle = (profile?.handle as string | null | undefined) ?? null;
  // Null (count unknown) until migration 0026 is applied; the checklist copes.
  const invited = handle ? await inviteCount(supabase) : null;
  const template = action.challenge ? getTemplate(action.challenge.template_slug) : null;
  // The next-season sign-up (0028): in a season's last week, or between
  // seasons for the one that just ended, including once the next one is
  // scheduled but hasn't started. Hidden until the migration is applied.
  let signupSeason: { id: string; title: string } | null = null;
  if (season && finalWeekOpen(new Date(), challenges)) signupSeason = season;
  else if (!season || season.starts_on > today) {
    const { data: past } = await supabase.from("seasons")
      .select("id, title").lt("ends_on", today).order("ends_on", { ascending: false }).limit(1);
    signupSeason = past?.[0] ?? null;
  }
  const interestResult = signupSeason
    ? await supabase.from("season_interest").select("after_season_id")
      .eq("user_id", auth.user.id).eq("after_season_id", signupSeason.id).maybeSingle()
    : null;
  const interest = interestResult && !interestResult.error ? Boolean(interestResult.data) : null;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>Train → Compete → Prove → Record</p>
        <h1>Your home</h1>
      </header>
      <section className={styles.season} aria-labelledby="home-season-title">
        <div className={styles.seasonCopy}>
          <p className={styles.seasonEyebrow}>{season?.title ?? "The next season"} · {action.challenge ? `Week ${action.challenge.week}` : "Get ready"}</p>
          <h2 id="home-season-title">{template?.title ?? "Your season starts here"}</h2>
          <p>{action.summary}</p>
        </div>
        <Link className={styles.seasonAction} href={action.href}>{action.actionLabel} <span aria-hidden="true">→</span></Link>
      </section>
      {signupSeason && interest !== null && (
        <div className={styles.nextSeason}>
          <NextSeasonCard seasonId={signupSeason.id} nextName={nextSeasonName(signupSeason.title)} initialOptedIn={interest} />
        </div>
      )}
      <SeasonChecklist handle={handle} invited={invited} seasonTitle={season?.title ?? PLANNED_SEASON.title} />
      <StudentHomeClient />
    </div>
  );
}
