"use client";
import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { TRACKS, getAllLessons } from "@/lib/tracks";
import { useProgress, getLevel, getXpToNextLevel, XP_LEVELS } from "@/lib/useProgress";
import { useAuth } from "@/lib/auth/AuthProvider";
import FlameIcon from "@/components/FlameIcon";
import ActivityHeatmap from "@/components/ActivityHeatmap";
import { ACHIEVEMENTS, isUnlocked } from "@/lib/achievements";
import { ActionLink } from "@/components/ui/Action";
import signedOut from "./signedOut.module.css";
import styles from "./dashboard.module.css";

const LEVEL_COLORS: Record<string, string> = {
  Beginner:     "var(--sky)",
  Intermediate: "var(--grass)",
  Advanced:     "var(--coral)",
};

// ── SVG circular progress ring ──────────────────────────────
function XPRing({ pct, color, size = 130 }: { pct: number; color: string; size?: number }) {
  const strokeW = 10;
  const r = (size - strokeW * 2) / 2;
  const circ = 2 * Math.PI * r;
  const filled = Math.max(0, Math.min(pct, 100)) / 100 * circ;
  const cx = size / 2, cy = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }} aria-hidden="true" focusable="false">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--bg2)" strokeWidth={strokeW} />
      <circle
        cx={cx} cy={cy} r={r} fill="none"
        stroke={color} strokeWidth={strokeW} strokeLinecap="round"
        strokeDasharray={`${filled} ${circ - filled}`}
        style={{ transition: "stroke-dasharray 1.2s cubic-bezier(.2,.7,.3,1)" }}
      />
    </svg>
  );
}

// ── Thin inline progress bar ─────────────────────────────────
function MiniBar({ pct, color, label = "Progress" }: { pct: number; color: string; label?: string }) {
  const safe = Math.max(0, Math.min(100, Math.round(pct)));
  return (
    <div className="db-mini-bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={safe} aria-valuetext={`${safe}%`}>
      <div className="db-mini-bar-fill" style={{ width: `${safe}%`, background: color }} />
    </div>
  );
}

// ── Track-complete certificate CTA ───────────────────────────
// Shown once every lesson in a track is done. Claiming is idempotent server
// -side (see /api/certificates/issue), so there's no "already claimed"
// pre-check here — clicking again just returns the same certificate id.
function CertificateCTA({ trackId, color }: { trackId: string; color: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  const claim = useCallback(async () => {
    setState("loading");
    try {
      const res = await fetch("/api/certificates/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackId }),
      });
      const data = await res.json();
      if (!res.ok || !data.id) throw new Error(data.error ?? "Failed to issue certificate");
      router.push(`/certificate/${data.id}`);
    } catch {
      setState("error");
    }
  }, [trackId, router]);

  return (
    <div
      className={styles.certCta}
      style={{ borderColor: `${color}40`, background: `${color}10` }}
    >
      <div>
        <div className={styles.certCtaTitle} style={{ color }}>Track complete</div>
        <div className={styles.certCtaSub} role={state === "error" ? "alert" : undefined}>
          {state === "error"
            ? "Something went wrong — try again."
            : "Claim your certificate of completion, shareable on LinkedIn."}
        </div>
      </div>
      <button
        onClick={claim}
        disabled={state === "loading"}
        className={styles.certCtaBtn}
        style={{ background: color }}
      >
        {state === "loading" ? "Claiming…" : "Claim certificate →"}
      </button>
    </div>
  );
}


/** "Welcome back" only for someone who has actually been here; a new visitor is told where to start. */
export function dashboardHeading(firstName: string | null, hasProgress: boolean): string {
  if (hasProgress) return firstName ? `Welcome back, ${firstName}` : "Welcome back";
  return firstName ? `Welcome, ${firstName}` : "Start here";
}

/**
 * Signed out, with nothing saved on this device: say what the dashboard is
 * for and offer the three ways in, instead of a page of zeros and an empty
 * heatmap. Also what renders without JavaScript (progress lives in
 * localStorage, so the server can't know it). A visitor with local progress
 * gets the full dashboard once it hydrates.
 */
function SignedOutDashboard() {
  return (
    <div className={signedOut.page}>
      <section className={signedOut.panel} aria-labelledby="dashboard-signed-out-title">
        <h1 id="dashboard-signed-out-title" className={signedOut.title}>Start here</h1>
        <p className={signedOut.lead}>
          This is your dashboard. Once you start, it keeps track of what you&rsquo;ve done and what comes next.
        </p>
        <ul className={signedOut.list}>
          <li>
            <h2 className={signedOut.itemTitle}>Lessons</h2>
            <p>What you&rsquo;ve finished in each track, and the next lesson to open.</p>
          </li>
          <li>
            <h2 className={signedOut.itemTitle}>Streak and XP</h2>
            <p>Each lesson earns XP. Finish one a day to grow your streak.</p>
          </li>
          <li>
            <h2 className={signedOut.itemTitle}>Achievements</h2>
            <p>Milestones you unlock as you work through the curriculum.</p>
          </li>
        </ul>
        <div className={signedOut.actions}>
          <ActionLink href="/sign-in?next=%2Fdashboard">Sign in</ActionLink>
          <ActionLink href="/sign-up" variant="secondary">Create a free account</ActionLink>
          <ActionLink href="/seasons/practice?src=dashboard" variant="ghost">Try a practice round</ActionLink>
        </div>
      </section>
    </div>
  );
}

export default function DashboardClient() {
  const { completed, hydrated, xp, streak, activityByDate } = useProgress();
  const allLessons = getAllLessons();
  const totalLessons = allLessons.length;
  const completedCount = hydrated ? allLessons.filter(l => completed.has(l.id)).length : 0;
  const overallPct = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0;

  const level = getLevel(xp);
  const { progress: xpProgress, needed: xpNeeded } = getXpToNextLevel(xp);
  const levelNum = XP_LEVELS.findIndex(l => l.label === level.label) + 1;

  const nextLesson = hydrated
    ? allLessons.find(l => !completed.has(l.id)) ?? allLessons[0]
    : allLessons[0];

  const unlockedAch = hydrated ? ACHIEVEMENTS.filter(a => isUnlocked(a, completed)).length : 0;

  const { displayName, user } = useAuth();
  // A student in a launched pilot cohort gets one primary action: their
  // cohort home. Everyone else keeps "Continue" into the curriculum.
  const [cohort, setCohort] = useState<{ id: string; name: string } | null>(null);
  useEffect(() => {
    if (!user) return;
    let active = true;
    fetch("/api/classes/joined")
      .then((res) => (res.ok ? res.json() : { classes: [] }))
      .then((data: { classes?: { id: string; name: string; isCohort?: boolean }[] }) => {
        const first = data.classes?.find((c) => c.isCohort);
        if (active && first) setCohort({ id: first.id, name: first.name });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);
  const [localName, setLocalName] = useState<string | null>(null);
  useEffect(() => {
    // Prefer the authenticated profile name; only fall back to legacy
    // localStorage (deferred to dodge the set-state-in-effect lint rule).
    if (displayName) return;
    const id = window.setTimeout(() => {
      try {
        const u = JSON.parse(localStorage.getItem("sl_user") || "null");
        if (u?.name) setLocalName(String(u.name).split(" ")[0]);
      } catch {}
    }, 0);
    return () => window.clearTimeout(id);
  }, [displayName]);
  // Null when we genuinely don't know the name. The old fallback was the
  // literal string "there", which rendered as "Welcome back, there" — the
  // comma makes it read as a mistake rather than a friendly default.
  const firstName = displayName ? displayName.split(" ")[0] : localName;

  const [activeTrackIdx, setActiveTrackIdx] = useState(0);

  // Real progress saved on this device still gets the full dashboard.
  const hasLocalProgress = hydrated && (completedCount > 0 || xp > 0 || streak > 0);
  if (!user && !hasLocalProgress) return <SignedOutDashboard />;

  return (
    <div className={styles.root}>

      {/* ── HERO ─────────────────────────────────────────── */}
      <div className={styles.hero}>
        <div className={styles.heroContent}>
          <div className={styles.heroEyebrow}>
            {hydrated && streak > 0 ? (
              <>
                <FlameIcon size={12} style={{ color: "var(--coral)" }} /> {streak}-day streak · keep it up
              </>
            ) : "Learning Dashboard"}
          </div>
          <h1 className={styles.heroH}>
            {dashboardHeading(firstName, hydrated && (completedCount > 0 || xp > 0 || streak > 0))}
          </h1>
          <p className={styles.heroSub}>
            {completedCount === 0
              ? `${totalLessons} lessons ahead of you — start anywhere`
              : `${completedCount} of ${totalLessons} lessons complete · ${overallPct}% of the way through`}
          </p>
          <div className={styles.heroActions}>
            {cohort ? (
              <Link href={`/cohort/${cohort.id}`} className={styles.ctaBtn}>
                This week in {cohort.name} <span>→</span>
              </Link>
            ) : (
              <Link href={nextLesson ? `/lesson/${nextLesson.id}` : "/lessons"} className={styles.ctaBtn}>
                {completedCount === 0 ? "Start learning" : "Continue"} <span>→</span>
              </Link>
            )}
            <Link href="/lessons" className={styles.ghostBtn}>View learning path</Link>
            {hydrated && !user && (
              <Link href="/sign-in?next=%2Fdashboard" className={styles.ghostBtn}>Sign in to sync your progress</Link>
            )}
          </div>
        </div>
        <div className={styles.heroProgressWrap}>
          <MiniBar pct={overallPct} color="var(--grass)" label="Overall curriculum progress" />
        </div>
      </div>

      {/* ── METRIC TILES ─────────────────────────────────── */}
      <div className={styles.metrics}>
        <div className={styles.metric}>
          <div className={styles.metricV}>{completedCount}</div>
          <div className={styles.metricL}>Lessons done</div>
        </div>
        <div className={styles.metric}>
          <div className={styles.metricV}>{hydrated ? streak : 0}</div>
          <div className={styles.metricL}>Day streak</div>
        </div>
        <div className={styles.metric}>
          <div className={styles.metricV}>{hydrated ? xp.toLocaleString() : "0"}</div>
          <div className={styles.metricL}>Total XP</div>
        </div>
        <div className={styles.metric}>
          <div className={styles.metricV} style={{ color: level.color, fontSize: 20 }}>{level.label}</div>
          <div className={styles.metricL}>Level {levelNum}</div>
        </div>
      </div>

      {/* ── XP RING  +  ACTIVITY ─────────────────────────── */}
      <div className={styles.row2}>

        {/* XP Level panel */}
        <div className="db-panel">
          <div className="db-panel-head">
            <h2 className="db-panel-title">Level &amp; XP</h2>
            <span className={styles.levelChip} style={{ background: `${level.color}20`, color: level.color }}>Lv.{levelNum}</span>
          </div>
          <div className={styles.ringLayout}>
            <div className={styles.ringWrap}>
              <XPRing pct={xpProgress} color={level.color} />
              <div className={styles.ringLabel} style={{ color: level.color }}>
                <span className={styles.ringPct}>{xpProgress}%</span>
                <span className={styles.ringSub}>to next</span>
              </div>
            </div>
            <div className={styles.ringInfo}>
              <div className={styles.ringName} style={{ color: level.color }}>{level.label}</div>
              <div className={styles.ringXp}>{hydrated ? xp.toLocaleString() : 0} XP total</div>
              {xpNeeded > 0 && (
                <div className={styles.ringNeeded}>{xpNeeded} XP → {XP_LEVELS[levelNum]?.label ?? "Max"}</div>
              )}
              <div className={styles.levelTrack} aria-hidden="true">
                {XP_LEVELS.map((l, i) => (
                  <div
                    key={l.label}
                    className={styles.levelPip}
                    style={{ background: i < levelNum ? l.color : "var(--line-2)" }}
                    title={`Lv.${i + 1} ${l.label}`}
                  />
                ))}
              </div>
              <div className={styles.levelLabels} aria-hidden="true">
                {XP_LEVELS.map((l, i) => (
                  <span key={i} className={styles.levelLbl} style={{ color: i < levelNum ? l.color : "var(--ink-3)" }}>
                    {i + 1}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Difficulty-tier breakdown */}
        <div className="db-panel">
          <div className="db-panel-head">
            <h2 className="db-panel-title">Solved by difficulty</h2>
            <span className={styles.sectionMeta}>{completedCount} / {totalLessons}</span>
          </div>
          <div className={styles.tierList}>
            {TRACKS.map((track) => {
              const done = hydrated ? track.lessons.filter(l => completed.has(l.id)).length : 0;
              const total = track.lessons.length;
              const pct = total ? Math.round((done / total) * 100) : 0;
              const color = LEVEL_COLORS[track.level] ?? "var(--grass)";
              return (
                <div key={track.id}>
                  <div className={styles.tierHead}>
                    <span className={styles.tierName} style={{ color }}>{track.level}</span>
                    <span className={styles.tierCount}>{done}<span className={styles.tierCountSep}>/{total}</span></span>
                  </div>
                  <MiniBar pct={pct} color={color} label={`${track.title} progress`} />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── ACTIVITY ─────────────────────────────────────── */}
      <div className="db-panel" style={{ marginBottom: 16 }}>
        <div className="db-panel-head">
          <h2 className="db-panel-title">Activity</h2>
          <span className={styles.streakPill} style={{ color: streak > 0 ? "var(--coral)" : "var(--ink-3)" }}>
            {streak > 0 ? <><FlameIcon size={12} /> {streak} day streak</> : "No active streak"}
          </span>
        </div>
        <ActivityHeatmap activityByDate={activityByDate ?? {}} />
        <p className={styles.panelNote}>Finish at least one lesson each day to grow your streak.</p>
      </div>

      {/* ── CURRICULUM PROGRESS ──────────────────────────── */}
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>Curriculum</h2>
        <span className={styles.sectionMeta}>{completedCount} / {totalLessons} lessons</span>
      </div>

      {/* Track tab bar */}
      <div className={styles.tabs} role="tablist" aria-label="Curriculum tracks">
        {TRACKS.map((track, i) => {
          const done = hydrated ? track.lessons.filter(l => completed.has(l.id)).length : 0;
          const pct = Math.round((done / track.lessons.length) * 100);
          return (
            <button
              key={track.id}
              type="button"
              role="tab"
              id={`dashboard-tab-${track.id}`}
              aria-controls={`dashboard-panel-${track.id}`}
              aria-selected={activeTrackIdx === i}
              tabIndex={activeTrackIdx === i ? 0 : -1}
              className={activeTrackIdx === i ? `${styles.tab} ${styles.active}` : styles.tab}
              style={{ "--tc": track.color } as React.CSSProperties}
              onClick={() => setActiveTrackIdx(i)}
              onKeyDown={(event) => {
                let nextIndex = i;
                if (event.key === "ArrowRight") nextIndex = (i + 1) % TRACKS.length;
                else if (event.key === "ArrowLeft") nextIndex = (i - 1 + TRACKS.length) % TRACKS.length;
                else if (event.key === "Home") nextIndex = 0;
                else if (event.key === "End") nextIndex = TRACKS.length - 1;
                else return;
                event.preventDefault();
                setActiveTrackIdx(nextIndex);
                event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[nextIndex]?.focus();
              }}
            >
              <span className={styles.tabGlyph}>{track.icon}</span>
              <span className={styles.tabName}>{track.title}</span>
              <span className={styles.tabProg}>{pct}%</span>
            </button>
          );
        })}
      </div>

      {/* Active track panel */}
      {TRACKS.map((track, ti) => {
        const done = hydrated ? track.lessons.filter(l => completed.has(l.id)).length : 0;
        const pct = totalLessons ? Math.round((done / track.lessons.length) * 100) : 0;
        const nextInTrack = hydrated ? track.lessons.find(l => !completed.has(l.id)) : track.lessons[0];

        return (
          <div
            key={track.id}
            id={`dashboard-panel-${track.id}`}
            role="tabpanel"
            aria-labelledby={`dashboard-tab-${track.id}`}
            tabIndex={0}
            hidden={ti !== activeTrackIdx}
            className={styles.trackPanel}
          >
            <div className={styles.trackTop}>
              <div>
                <h3 className={styles.trackTitle} style={{ color: track.color }}>{track.title}</h3>
                <div className={styles.trackSub}>{track.subtitle} · {track.level}</div>
              </div>
              <div className={styles.trackCount}>
                <span style={{ color: track.color }}>{done}</span>
                <span className={styles.trackCountSep}>/{track.lessons.length}</span>
              </div>
            </div>
            <MiniBar pct={pct} color={track.color} label={`${track.title} progress`} />
            {pct === 100 && <CertificateCTA trackId={track.id} color={track.color} />}
            <div className={styles.lessonList}>
              {track.lessons.map((l, li) => {
                const isDone = hydrated && completed.has(l.id);
                const isCurrent = nextInTrack?.id === l.id;
                return (
                  <Link
                    key={l.id}
                    href={`/lesson/${l.id}`}
                    className={[styles.lessonRow, isDone && styles.done, isCurrent && styles.current].filter(Boolean).join(" ")}
                    aria-label={`${l.title}. ${isDone ? "Completed" : isCurrent ? "Recommended next lesson" : "Available"}. ${l.duration}.`}
                    style={{ "--tc": track.color } as React.CSSProperties}
                  >
                    <div
                      className={styles.lessonCircle}
                      style={{
                        background: isDone ? `${track.color}22` : isCurrent ? `${track.color}14` : "var(--bg2)",
                        color: isDone || isCurrent ? track.color : "var(--ink-3)",
                        borderColor: isDone || isCurrent ? `${track.color}60` : "transparent",
                      }}
                    >
                      {isDone ? "✓" : li + 1}
                    </div>
                    <div className={styles.lessonText}>
                      <div className={styles.lessonName} style={{ color: isDone ? "var(--ink-3)" : "var(--ink)" }}>
                        {l.title}
                      </div>
                      <div className={styles.lessonDur}>{l.duration} · +100 XP</div>
                    </div>
                    {isCurrent && (
                      <span className={styles.nextBadge} style={{ background: track.color }}>Next →</span>
                    )}
                    {isDone && <span className={styles.doneTick} style={{ color: track.color }}>✓</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* ── UP NEXT  +  QUICK ACTIONS ─────────────────────── */}
      <div className={styles.bottom}>

        {/* Featured up-next lesson */}
        <div className={styles.feat}>
          <div className={styles.featLabel}>Up next</div>
          <h2 className={styles.featTitle}>{nextLesson?.title ?? "All done!"}</h2>
          <p className={styles.featSub}>{nextLesson?.subtitle}</p>
          <div className={styles.featPills}>
            {nextLesson && <>
              <span className={styles.pill}>⏱ {nextLesson.duration}</span>
              <span className={styles.pill}>✦ +100 XP</span>
              <span className={styles.pill}>1 exercise</span>
            </>}
          </div>
          <Link
            href={nextLesson ? `/lesson/${nextLesson.id}` : "/lessons"}
            className={styles.featBtn}
          >
            {completedCount === 0 ? "Start" : "Continue"} <span>→</span>
          </Link>
        </div>

        {/* Quick actions */}
        <div className={styles.actions}>
          {[
            { href: "/lessons",    glyph: "≡", title: "Learning path",    sub: "Duolingo-style path view" },
            { href: "/playground", glyph: "∂", title: "Playground",       sub: "Live Black-Scholes sandbox" },
            { href: "/roadmap",    glyph: "→", title: "Roadmap",          sub: "What's shipping next" },
          ].map(q => (
            <Link key={q.href} href={q.href} className={styles.action}>
              <span className={styles.actionIcon} aria-hidden="true">{q.glyph}</span>
              <div className={styles.actionCopy}>
                <div className={styles.actionT}>{q.title}</div>
                <div className={styles.actionS}>{q.sub}</div>
              </div>
              <span className={styles.actionArr}>›</span>
            </Link>
          ))}
        </div>
      </div>

      {/* ── ACHIEVEMENTS ─────────────────────────────────── */}
      <div className={styles.sectionHead} style={{ marginTop: 8 }}>
        <h2 className={styles.sectionTitle}>Achievements</h2>
        <span className={styles.sectionMeta}>{unlockedAch} / {ACHIEVEMENTS.length} unlocked</span>
      </div>
      <div className={styles.achGrid}>
        {ACHIEVEMENTS.map(a => {
          const unlocked = hydrated && isUnlocked(a, completed);
          return (
            <div key={a.id} className={unlocked ? `${styles.ach} ${styles.unlocked}` : styles.ach} title={a.desc}>
              <div className={styles.achIcon}>{a.icon}</div>
              <div className={styles.achName}>{a.name}</div>
              <div className={styles.achDesc}>{a.desc}</div>
              <span className="sl-visually-hidden">{unlocked ? "Unlocked" : "Locked"}</span>
              {unlocked && <div className={styles.achCheck}>✓</div>}
            </div>
          );
        })}
      </div>

    </div>
  );
}
