"use client";
import { RilaProductTerms } from "@/types/product";
import { NumberField } from "./NumberField";
import type { UpsideRule } from "@/types/product";
import { ChevronDown } from "lucide-react";

export function StrategyChoice({ terms, onChange, quick = false }: {
  terms: RilaProductTerms;
  onChange: (terms: RilaProductTerms) => void;
  quick?: boolean;
}) {
  const { upside, protection } = terms;
  const dual = upside.kind === "trigger" && upside.condition === "withinBuffer";
  const label = quick ? "Strategy" : "Upside rule";
  function choose(value: string) {
    const needsBuffer = value === "dualPrecision" || value === "dualDirection";
    const participationRate = upside.kind === "trigger" ? 1 : upside.participationRate;
    const cap = "cap" in upside ? upside.cap : 0.15;
    const next: UpsideRule = value === "trigger" || value === "dualPrecision"
      ? { kind: "trigger", condition: value === "dualPrecision" ? "withinBuffer" : "nonNegative",
          rate: upside.kind === "trigger" ? upside.rate : 0.08 }
      : value === "participation" ? { kind: "participation", participationRate }
      : { kind: value === "dualDirection" ? "dualDirection" : "cap", cap, participationRate };
    onChange({ ...terms, upside: next,
      protection: needsBuffer && protection.kind !== "buffer" ? { kind: "buffer", rate: 0.1 } : protection });
  }
  return (
    <label className={quick ? "rate-choice strategy-choice" : "select-field"}>
      {!quick && label}
      <select aria-label={label} value={dual ? "dualPrecision" : upside.kind}
        onChange={event => choose(event.target.value)}>
        <option value="cap">{quick ? "Capped growth" : "Cap + participation"}</option>
        <option value="participation">{quick ? "Participation" : "Participation · no cap"}</option>
        <option value="trigger">{quick ? "Fixed trigger" : "Fixed trigger credit"}</option>
        <option value="dualPrecision">Dual Precision</option>
        <option value="dualDirection">Dual Direction</option>
      </select>
      {quick && <ChevronDown size={15} aria-hidden="true" />}
    </label>
  );
}

export function AdvisorSettings({
  terms,
  onChange,
  investment,
  setInvestment,
}: {
  terms: RilaProductTerms;
  onChange: (terms: RilaProductTerms) => void;
  investment: number;
  setInvestment: (v: number) => void;
}) {
  const protection = terms.protection;
  return (
    <section
      className="settings-panel"
      id="advisor-settings"
      aria-label="Advisor settings"
    >
      <div className="settings-grid">
        <NumberField
          label="Starting investment"
          value={investment}
          onChange={setInvestment}
          min={0}
          max={1000000000}
          step={0.01}
          suffix="USD"
        />
        <TermFields terms={terms} onChange={onChange} />
        <NumberField
          label="Crediting period"
          value={terms.creditingPeriodMonths / 12}
          onChange={(v) =>
            onChange({ ...terms, creditingPeriodMonths: v * 12 })
          }
          min={1}
          max={10}
          step={1}
          suffix="years"
        />
      </div>
      {protection.kind === "buffer" && (
        <div className="buffer-presets">
          <span>Try a buffer</span>
          {[10, 15, 20, 30].map((b) => (
            <button
              key={b}
              aria-pressed={protection.rate === b / 100}
              onClick={() =>
                onChange({
                  ...terms,
                  protection: { kind: "buffer", rate: b / 100 },
                })
              }
            >
              {b}%
            </button>
          ))}
        </div>
      )}
      <p className="settings-note">
        The illustration excludes contract fees, rider charges, taxes, dividends
        and withdrawals. For actual terms and fees, use the insurer’s contract
        and prospectus.
      </p>
    </section>
  );
}

export function TermFields({
  terms,
  onChange,
}: {
  terms: RilaProductTerms;
  onChange: (terms: RilaProductTerms) => void;
}) {
  const { protection, upside } = terms;
  return (
    <>
      <label className="select-field">
        Downside rule
        <select
          aria-label="Downside rule"
          value={protection.kind}
          onChange={(e) =>
            onChange({
              ...terms,
              protection:
                e.target.value === "buffer"
                  ? { kind: "buffer", rate: 0.1 }
                  : e.target.value === "floor"
                    ? { kind: "floor", rate: -0.1 }
                    : { kind: "indexProtection" },
              upside:
                upside.kind === "trigger" && e.target.value !== "buffer"
                  ? { ...upside, condition: "nonNegative" }
                  : upside.kind === "dualDirection" && e.target.value !== "buffer"
                    ? { ...upside, kind: "cap" }
                    : upside,
            })
          }
        >
          <option value="buffer">Buffer · absorbs first losses</option>
          <option value="floor">Floor · limits index-linked loss</option>
          <option value="indexProtection">No negative index credit</option>
        </select>
      </label>
      {protection.kind === "buffer" && (
        <NumberField
          label="Buffer"
          value={protection.rate * 100}
          onChange={(v) =>
            onChange({
              ...terms,
              protection: { kind: "buffer", rate: v / 100 },
            })
          }
          min={0}
          max={100}
        />
      )}
      {protection.kind === "floor" && (
        <NumberField
          label="Maximum index-linked loss"
          value={-protection.rate * 100}
          onChange={(v) =>
            onChange({
              ...terms,
              protection: { kind: "floor", rate: -v / 100 },
            })
          }
          min={0}
          max={100}
        />
      )}
      <StrategyChoice terms={terms} onChange={onChange} />
      {(upside.kind === "cap" || upside.kind === "dualDirection") && (
        <NumberField
          label="Upside cap"
          value={upside.cap * 100}
          onChange={(v) =>
            onChange({ ...terms, upside: { ...upside, cap: v / 100 } })
          }
          min={0}
          max={200}
        />
      )}
      {upside.kind !== "trigger" && (
        <NumberField
          label="Participation rate"
          value={upside.participationRate * 100}
          onChange={(v) =>
            onChange({
              ...terms,
              upside: { ...upside, participationRate: v / 100 },
            })
          }
          min={0}
          max={1000}
        />
      )}
      {upside.kind === "trigger" && (
        <>
          <NumberField
            label="Trigger credit"
            value={upside.rate * 100}
            onChange={(v) =>
              onChange({ ...terms, upside: { ...upside, rate: v / 100 } })
            }
            min={0}
            max={100}
          />
          <label className="select-field">
            Trigger condition
            <select
              aria-label="Trigger condition"
              value={upside.condition}
              onChange={(e) =>
                onChange({
                  ...terms,
                  upside: {
                    ...upside,
                    condition: e.target.value as "nonNegative" | "withinBuffer",
                  },
                })
              }
            >
              <option value="nonNegative">
                Index finishes flat or positive
              </option>
              {protection.kind === "buffer" && (
                <option value="withinBuffer">
                  Index finishes at or above buffer boundary
                </option>
              )}
            </select>
          </label>
        </>
      )}
    </>
  );
}
