"use client";

import { useState } from "react";
import { pct } from "@/lib/formatters";
import { marketCycles, modelIndices } from "@/lib/scenarioPresets/marketCycles";
import { NumberField } from "@/components/education/NumberField";

export type MarketCycleAssumptions = {
  investment: number;
  horizon: number;
  preset: number | null;
  path: number[];
  independent: boolean;
  indexPaths: Record<string, number[]>;
};

export const initialMarketCycle: MarketCycleAssumptions = {
  investment: 100000,
  horizon: 6,
  preset: 0,
  path: [...marketCycles[0].rates, ...Array<number>(6).fill(0)],
  independent: false,
  indexPaths: {},
};

export function returnsForIndex(state: MarketCycleAssumptions, index: string) {
  const path = state.independent ? state.indexPaths[index] ?? state.path : state.path;
  return path.slice(0, state.horizon);
}

export function MarketPathEditor({ state, onChange, indexIds, compact = false }: {
  state: MarketCycleAssumptions;
  onChange: (patch: Partial<MarketCycleAssumptions>) => void;
  indexIds: string[];
  compact?: boolean;
}) {
  const [selectedIndex, setSelectedIndex] = useState(indexIds[0]);
  const index = indexIds.includes(selectedIndex) ? selectedIndex : indexIds[0];
  const rates = returnsForIndex(state, index);
  const scale = Math.max(.3, ...rates.map(Math.abs));
  const selectedPreset = state.independent && state.indexPaths[index] ? null : state.preset;

  function applyPreset(value: string) {
    if (value === "custom") {
      onChange({ preset: null });
      return;
    }
    const preset = Number(value);
    onChange({
      path: [...marketCycles[preset].rates, ...Array<number>(6).fill(0)],
      preset,
      indexPaths: {},
    });
  }

  function changeReturn(year: number, rate: number) {
    const source = state.independent ? state.indexPaths[index] ?? state.path : state.path;
    const path = source.map((previous, i) => i === year ? rate : previous);
    if (state.independent) onChange({ indexPaths: { ...state.indexPaths, [index]: path } });
    else onChange({ path, preset: null });
  }

  return (
    <section className={`market-path-editor ${compact ? "market-path-compact" : ""}`} aria-label="Annual market assumptions">
      <div className="path-controls">
        <label className="select-field path-preset">
          Hypothetical market path
          <select value={selectedPreset ?? "custom"} onChange={(event) => applyPreset(event.target.value)}>
            {marketCycles.map(({ name }, index) => <option key={name} value={index}>{name}</option>)}
            <option value="custom">Custom market path</option>
          </select>
        </label>
        <NumberField label="Starting investment" value={state.investment} onChange={(investment) => onChange({ investment })} min={1} max={1e9} suffix="USD" />
        <NumberField label="Horizon" value={state.horizon} onChange={(horizon) => onChange({ horizon })} min={1} max={12} step={1} suffix="yr" />
        {indexIds.length > 1 && (
          <label className="renewal-toggle">
            <input type="checkbox" checked={state.independent} onChange={(event) => onChange({ independent: event.target.checked })} />
            Set index paths independently
          </label>
        )}
        {state.independent && indexIds.length > 1 && (
          <label className="select-field">
            Editing annual returns for
            <select value={index} onChange={(event) => setSelectedIndex(event.target.value)}>
              {modelIndices.filter(({ id }) => indexIds.includes(id)).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        )}
      </div>
      <div className="annual-markets">
        {rates.map((rate, i) => (
          <div key={i} className="annual-market">
            <NumberField label={`Year ${i + 1} return`} value={rate * 100} onChange={(value) => changeReturn(i, value / 100)} min={-100} max={100} />
            <div className="annual-market-track" aria-hidden="true">
              <i data-loss={rate < 0} style={{
                width: `${Math.abs(rate) / scale * 50}%`,
                left: `${rate < 0 ? 50 + rate / scale * 50 : 50}%`,
              }} />
            </div>
          </div>
        ))}
      </div>
      {!compact && <p className="tool-muted">
        Hypothetical annual price returns on a shared ±{pct(scale)} bar scale. Presets are six-year examples with later years set to 0% until edited.
      </p>}
    </section>
  );
}
