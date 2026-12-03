"use client";
import { useMemo, useState } from "react";
import type { FormulaSandboxConfig } from "@/lib/lessons";
import { rangeFill } from "@/lib/rangeFill";
import { computeSandbox } from "@/lib/sandboxCompute";

/** "$100", "$250M", "5%", "15.4B", "1.5 yrs": symbol-like units attach without a space. */
function formatWithUnit(value: number, unit?: string): string {
  const n = value.toLocaleString();
  if (!unit) return n;
  if (unit.startsWith("$")) return `$${n}${unit.slice(1)}`; // "$", "$M"
  if (unit === "%" || unit === "B" || unit === "M") return `${n}${unit}`;
  return `${n} ${unit}`;
}

/**
 * A live "try it" widget dropped right after the section that introduces its
 * formula — drag the sliders, watch the result update. Checkpoint tests
 * whether you remember the concept; this builds the intuition in the first
 * place, closer to Khan Academy's inline manipulatives than a quiz.
 */
export default function FormulaSandbox({ config }: { config: FormulaSandboxConfig }) {
  const [values, setValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(config.variables.map((v) => [v.key, v.defaultValue]))
  );

  const result = useMemo(() => computeSandbox(config.computeId, values), [values, config.computeId]);

  // Keep a negative sign in front of the prefix ("−$0.05", not "$−0.05") by
  // formatting the magnitude and prepending the sign separately.
  const isNegative = Number.isFinite(result) && result < 0;
  const formatted = Number.isFinite(result)
    ? Math.abs(result).toLocaleString(undefined, {
        maximumFractionDigits: config.decimals ?? 2,
        minimumFractionDigits: 0,
      })
    : "—";

  return (
    <aside className="fsb">
      <div className="fsb-head">
        <span className="fsb-label">Try it — {config.title}</span>
      </div>

      <p className="fsb-formula">{config.formula}</p>

      <div className="fsb-vars">
        {config.variables.map((v) => (
          <label key={v.key} className="fsb-var">
            <span className="fsb-var-head">
              <span className="fsb-var-name">{v.label}</span>
              <span className="fsb-var-val">{formatWithUnit(values[v.key], v.unit)}</span>
            </span>
            <input
              type="range"
              min={v.min}
              max={v.max}
              step={v.step ?? 1}
              value={values[v.key]}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, [v.key]: Number(e.target.value) }))
              }
              className="fsb-slider"
              style={rangeFill(values[v.key], v.min, v.max)}
              aria-label={v.label}
              aria-valuetext={formatWithUnit(values[v.key], v.unit)}
            />
          </label>
        ))}
      </div>

      <div className="fsb-result" role="status" aria-live="polite">
        <span className="fsb-result-label">{config.resultLabel}</span>
        <span className="fsb-result-val">
          {isNegative && "−"}
          {config.resultPrefix}
          {formatted}
          {config.resultSuffix}
        </span>
      </div>
    </aside>
  );
}
