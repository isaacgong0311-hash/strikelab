import { describe, expect, it } from "vitest";
import { getLessonContext } from "@/lib/tracks";
import { computeSandbox } from "@/lib/sandboxCompute";
import {
  EXTENSION_LESSON_IDS,
  INVESTING_UNIT,
  PERIOD_PLAN,
  STANDARDS,
  activityHref,
  exitTicket,
  resolveLesson,
} from "./investingUnit";

describe("investing unit", () => {
  it("has seven days numbered in order", () => {
    expect(INVESTING_UNIT.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("fits one 50-minute period", () => {
    const total = Object.values(PERIOD_PLAN).reduce((a, b) => a + b, 0);
    expect(total).toBe(50);
  });

  it("gives each day's reading enough time", () => {
    for (const day of INVESTING_UNIT) {
      const minutes = day.lessonIds.reduce((sum, id) => {
        const match = /^(\d+) min$/.exec(resolveLesson(id).duration);
        expect(match, `${id} duration`).not.toBeNull();
        return sum + Number(match![1]);
      }, 0);
      expect(minutes, `day ${day.day}`).toBeLessThanOrEqual(PERIOD_PLAN.read);
    }
  });

  it("only uses Investing Fundamentals lessons that exist", () => {
    const ids = [...INVESTING_UNIT.flatMap((d) => d.lessonIds), ...EXTENSION_LESSON_IDS];
    for (const id of ids) {
      expect(getLessonContext(id)?.track.id, id).toBe("investing");
      expect(resolveLesson(id).href).toBe(`/lesson/${id}`);
    }
  });

  it("cites only standards it defines", () => {
    for (const day of INVESTING_UNIT) {
      expect(day.standards.length).toBeGreaterThan(0);
      for (const code of day.standards) expect(STANDARDS[code], code).toBeTruthy();
    }
  });

  it("points every activity at a real sandbox section", () => {
    for (const day of INVESTING_UNIT) {
      const href = activityHref(day.activity);
      expect(href, `day ${day.day}`).toMatch(new RegExp(`^/lesson/${day.activity.lessonId}#[a-z0-9-]+$`));
    }
  });

  it("answer keys match what the sandbox shows students", () => {
    for (const day of INVESTING_UNIT) {
      const ctx = getLessonContext(day.activity.lessonId)!;
      const sandbox = ctx.lesson.sandboxes!.find((s) => s.title === day.activity.sandboxTitle)!;
      for (const check of day.activity.checks) {
        // Every value has to be reachable on that sandbox's sliders.
        for (const v of sandbox.variables) {
          const value = check.values[v.key];
          expect(value, `${day.day} ${check.label} ${v.key}`).toBeGreaterThanOrEqual(v.min);
          expect(value, `${day.day} ${check.label} ${v.key}`).toBeLessThanOrEqual(v.max);
          const steps = (value - v.min) / (v.step ?? 1);
          expect(Math.abs(steps - Math.round(steps)), `${day.day} ${check.label} ${v.key} on a step`).toBeLessThan(1e-9);
        }
        const shown = computeSandbox(sandbox.computeId, check.values);
        const decimals = sandbox.decimals ?? 2;
        expect(Number(shown.toFixed(decimals)), `day ${day.day} ${check.label}`).toBeCloseTo(check.expected, decimals);
      }
    }
  });

  // The sandbox drops trailing zeros ($852.8); the key writes money the usual way ($852.80).
  it("quotes the answer-key numbers the checks produce", () => {
    const money = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0 });
    for (const day of INVESTING_UNIT) {
      const { activity } = day;
      const sandbox = getLessonContext(activity.lessonId)!.lesson.sandboxes!.find((s) => s.title === activity.sandboxTitle)!;
      if (sandbox.resultPrefix !== "$") continue;
      for (const check of activity.checks) {
        expect(activity.answer, `day ${day.day} ${check.label}`).toContain(`$${money(check.expected)}`);
      }
    }
  });

  it("builds exit tickets from the lessons' own quiz questions", () => {
    for (const day of INVESTING_UNIT) {
      const items = exitTicket(day);
      expect(items.length).toBeGreaterThanOrEqual(2);
      for (const item of items) {
        expect(day.lessonIds).toContain(item.lessonId);
        expect(item.options[item.correct]).toBeTruthy();
      }
    }
  });
});
