"use client";

import { useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { creditingYears, type AllocationSlice, type RenewalTerms } from "@/lib/calculations/creditingPaths";
import { pct } from "@/lib/formatters";
import { annualExample, modelIndices, sixYearExample } from "@/lib/scenarioPresets/marketCycles";
import type { RilaProductTerms } from "@/types/product";
import { NumberField } from "@/components/education/NumberField";
import { StrategyPicker } from "@/components/education/StrategyPicker";
import { protectionLabel, termLength, upsideLabel } from "@/components/education/TermsSummary";

export function IndexPicker({ value, onChange, label = "Underlying index" }: {
  value: string;
  onChange: (index: RilaProductTerms["index"]) => void;
  label?: string;
}) {
  return (
    <label className="select-field">
      {label}
      <select value={value} onChange={(event) => {
        const index = modelIndices.find(({ id }) => id === event.target.value);
        if (index) onChange(index);
      }}>
        {modelIndices.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
  );
}

export function RenewalEditor({ terms, renewals, horizon, onChange }: {
  terms: RilaProductTerms;
  renewals: RenewalTerms;
  horizon: number;
  onChange: (renewals: RenewalTerms) => void;
}) {
  const period = terms.creditingPeriodMonths / 12;
  const starts = Array.from(
    { length: Math.max(0, Math.ceil(horizon / period) - 1) },
    (_, i) => 1 + (i + 1) * period,
  );
  if (!starts.length) return null;

  return (
    <details className="reading-details renewal-editor">
      <summary>Future renewal terms</summary>
      <p>Each period uses the starting terms unless you enter an override. Future terms are hypothetical.</p>
      {starts.map((start) => (
        <details className="reading-details" key={start}>
          <summary>Year {start}{period > 1 && `–${start + period - 1}`} · {renewals[start] ? "Custom terms" : "Starting terms"}</summary>
          <label className="renewal-toggle">
            <input type="checkbox" checked={Boolean(renewals[start])} onChange={(event) => {
              const next = { ...renewals };
              if (event.target.checked) next[start] = terms;
              else delete next[start];
              onChange(next);
            }} />
            Renewal override — {period === 1 ? `Year ${start}` : `Years ${start}–${start + period - 1}`} only
          </label>
          {renewals[start] && (
            <StrategyPicker
              label={`Year ${start} crediting methodology`}
              terms={renewals[start]}
              onChange={(newTerms) => onChange({ ...renewals, [start]: newTerms })}
            />
          )}
        </details>
      ))}
    </details>
  );
}

export function StrategyAllocationEditor({ slices, onChange, investment, horizon, advisor, onAdvisorChange, mixedExample }: {
  slices: AllocationSlice[];
  onChange: (slices: AllocationSlice[]) => void;
  investment: number;
  horizon: number;
  advisor: boolean;
  onAdvisorChange: (open: boolean) => void;
  mixedExample?: () => void;
}) {
  const [dollars, setDollars] = useState(false);
  const [newTerm, setNewTerm] = useState(1);
  const multi = Boolean(mixedExample);
  const update = (id: number, patch: Partial<AllocationSlice>) =>
    onChange(slices.map((slice) => slice.id === id ? { ...slice, ...patch } : slice));

  function add(slice?: AllocationSlice) {
    const id = Math.max(0, ...slices.map((item) => item.id)) + 1;
    const terms = newTerm === 6 ? sixYearExample
      : { ...annualExample, creditingPeriodMonths: newTerm * 12 };
    onChange([...slices, slice
      ? { ...slice, id, name: `${slice.name} copy`, weight: 0 }
      : { id, name: `Strategy ${id}`, weight: 0, terms, renewals: {} }]);
  }

  function splitEvenly() {
    const even = Math.floor(10000 / slices.length);
    const extra = 10000 - even * slices.length;
    onChange(slices.map((slice, index) => ({
      ...slice,
      weight: (even + Number(index < extra)) / 10000,
    })));
  }

  return (
    <details className="reading-details plan-editor" id="tool-advisor" open={advisor}
      onToggle={(event) => onAdvisorChange(event.currentTarget.open)}>
      <summary>Configure allocations and crediting terms</summary>
      <div className="plan-editor-toolbar">
        <div className="plan-editor-buttons">
          {multi && (
            <label className="select-field">
              New strategy term
              <select value={newTerm} onChange={(event) => setNewTerm(Number(event.target.value))}>
                {creditingYears.map((year) => <option key={year} value={year}>{termLength(year * 12)}</option>)}
              </select>
            </label>
          )}
          <button type="button" className="secondary-button" disabled={slices.length >= 8} onClick={() => add()}>
            <Plus size={16} /> Add strategy
          </button>
          <button type="button" className="quiet-button" onClick={splitEvenly}>Split evenly</button>
          {mixedExample && <button type="button" className="quiet-button" onClick={mixedExample}>Load 40 / 20 / 40 example</button>}
        </div>
        <label className="select-field">
          Enter allocations in
          <select value={dollars ? "dollars" : "percent"} onChange={(event) => setDollars(event.target.value === "dollars")}>
            <option value="percent">Percent</option>
            <option value="dollars">Dollars</option>
          </select>
        </label>
      </div>
      <p className="tool-muted">Added or duplicated strategies start at 0%. All rules are hypothetical.</p>
      {slices.map((slice) => (
        <section className="plan-entry" key={slice.id} aria-label={slice.name || `Strategy ${slice.id}`}>
          <div className="plan-entry-main">
            <label className="select-field">
              Strategy name
              <input maxLength={48} value={slice.name} onChange={(event) => update(slice.id, { name: event.target.value })} />
            </label>
            <NumberField
              key={String(dollars)}
              label={dollars ? "Allocation amount" : "Allocation weight"}
              value={dollars ? Math.round(slice.weight * investment * 100) / 100 : slice.weight * 100}
              min={0}
              max={dollars ? investment : 100}
              suffix={dollars ? "USD" : "%"}
              onChange={(amount) => update(slice.id, { weight: dollars ? amount / investment : amount / 100 })}
            />
            <div className="plan-entry-actions">
              <button type="button" className="quiet-button" aria-label={`Duplicate ${slice.name}`} disabled={slices.length >= 8} onClick={() => add(slice)}><Copy size={16} /></button>
              <button type="button" className="quiet-button" aria-label={`Remove ${slice.name}`} disabled={slices.length <= 1} onClick={() => onChange(slices.filter(({ id }) => id !== slice.id))}><Trash2 size={16} /></button>
            </div>
          </div>
          <IndexPicker value={slice.terms.index.id} onChange={(index) => update(slice.id, {
            terms: { ...slice.terms, index },
            renewals: Object.fromEntries(Object.entries(slice.renewals).map(([key, terms]) => [key, { ...terms, index }])),
          })} />
          <details className="reading-details">
            <summary>{termLength(slice.terms.creditingPeriodMonths)} · {protectionLabel(slice.terms)} · {upsideLabel(slice.terms)}</summary>
            {multi && (
              <label className="select-field">
                Crediting term
                <select value={slice.terms.creditingPeriodMonths / 12} onChange={(event) => update(slice.id, {
                  terms: { ...slice.terms, creditingPeriodMonths: Number(event.target.value) * 12 },
                  renewals: {},
                })}>
                  {creditingYears.map((year) => <option key={year} value={year}>{termLength(year * 12)}</option>)}
                </select>
              </label>
            )}
            <StrategyPicker label="Crediting methodology" terms={slice.terms} onChange={(terms) => update(slice.id, { terms })} />
            {multi && <RenewalEditor terms={slice.terms} renewals={slice.renewals} horizon={horizon} onChange={(renewals) => update(slice.id, { renewals })} />}
          </details>
        </section>
      ))}
    </details>
  );
}

export function AllocationStrip({ slices }: { slices: AllocationSlice[] }) {
  const total = slices.reduce((sum, slice) => sum + slice.weight, 0);
  const normalized = Math.max(1, total);
  return (
    <div className="allocation-display">
      <div className="allocation-track" aria-hidden="true">
        {slices.map((slice, index) => (
          <span key={slice.id} data-tone={index % 4} style={{ width: `${slice.weight / normalized * 100}%` }} />
        ))}
      </div>
      <ul className="allocation-legend">
        {slices.map((slice, index) => <li key={slice.id}><i data-tone={index % 4} /> {slice.name.trim() || `Strategy ${slice.id}`} <strong>{pct(slice.weight)}</strong></li>)}
      </ul>
    </div>
  );
}
