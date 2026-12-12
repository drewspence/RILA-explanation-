"use client";
import { LockWalkthrough } from "@/components/education/LockWalkthrough";

import { ScrollableTable } from "./ScrollableTable";

import {
  modelCreditingPath,
  modelStrategyAllocation,
  type AllocationSlice,
} from "@/lib/calculations/creditingPaths";
import { pct, signedPct } from "@/lib/formatters";
import { balanceDifferenceDollars, balanceDollars } from "@/lib/formatters/illustrations";
import { annualAllocationExample, mixedAllocationExample, modelIndices } from "@/lib/scenarioPresets/marketCycles";
import { ReturnBars } from "@/components/charts/ReturnBars";
import { MarketControl } from "@/components/education/MarketControl";
import { NumberField } from "@/components/education/NumberField";
import { protectionLabel, termLength, upsideLabel } from "@/components/education/TermsSummary";
import { IllustrationDisclosures } from "./IllustrationDisclosures";
import { MarketPathEditor, returnsForIndex, type MarketCycleAssumptions } from "./MarketPathEditor";
import { AllocationStrip, StrategyAllocationEditor } from "./StrategyAllocationEditor";

type AllocationModel = ReturnType<typeof modelStrategyAllocation>;
type SliceResult = AllocationModel["allocations"][number];

export type SingleAllocationAssumptions = {
  investment: number;
  market: number;
  independent: boolean;
  indexReturns: Record<string, number>;
  slices: AllocationSlice[];
};

export const initialSingleAllocation: SingleAllocationAssumptions = {
  investment: 250000,
  market: -.18,
  independent: false,
  indexReturns: {},
  slices: annualAllocationExample,
};

function allocationName(slice: AllocationSlice) {
  return slice.name.trim() || `Strategy ${slice.id}`;
}

function AllocationOutcomes({ model, investment, multi = false }: {
  model: AllocationModel;
  investment: number;
  multi?: boolean;
}) {
  const { endingValue, indexEndingValue, allocated, balanced } = model;
  const complete = endingValue !== null && indexEndingValue !== null;
  return (
    <div className="tool-outcomes" aria-live="polite">
      <div data-series="rila">
        <span>{multi ? "Mixed-term ending value" : "Combined RILA ending value"}</span>
        <strong data-testid="allocation-ending">{complete ? balanceDollars(endingValue) : "—"}</strong>
        <small>{complete ? `${signedPct(endingValue / investment - 1)} credited return` : balanced
          ? "One or more terms are still open at the horizon"
          : `${pct(allocated)} allocated · enter weights totaling 100%`}</small>
      </div>
      <div data-series="index">
        <span>Weighted index reference</span>
        <strong data-testid="allocation-index-ending">{indexEndingValue === null ? "—" : balanceDollars(indexEndingValue)}</strong>
        <small>{indexEndingValue === null ? "Available once weights total 100%" : `${signedPct(indexEndingValue / investment - 1)} price return`}</small>
      </div>
      <div>
        <span>Difference versus the index</span>
        <strong>{complete ? balanceDifferenceDollars(endingValue, indexEndingValue) : "—"}</strong>
        <small>{complete ? `${signedPct((endingValue - indexEndingValue) / investment).replace("%", "")} percentage points` : "Compare at a shared valuation date"}</small>
      </div>
    </div>
  );
}

function StrategyResults({ model, multi = false }: { model: AllocationModel; multi?: boolean }) {
  const percent = (rate: number | null) => rate === null ? "—" : signedPct(rate);
  return (
    <div className="tool-section">
      <h2>What each strategy contributes</h2>
      <p className="tool-muted">Contribution is the gain or loss as a share of the entire starting investment.</p>
      <ScrollableTable label="Returns and contributions by strategy">
        <table className="data-table">
          <thead><tr><th scope="col">Strategy</th><th scope="col">Allocated</th><th scope="col">{multi ? "Total return" : "Credited return"}</th><th scope="col">Ending value</th><th scope="col">Gain or loss</th><th scope="col">Contribution</th></tr></thead>
          <tbody>{model.allocations.map((slice) => (
            <tr key={slice.id}>
              <th scope="row">{allocationName(slice)}<small>{slice.terms.index.label} · {protectionLabel(slice.terms)} · {upsideLabel(slice.terms)}</small></th>
              <td>{balanceDollars(slice.invested)}<small>{pct(slice.weight)}</small></td>
              <td>{percent(multi ? slice.returnRate : slice.events[0].outcome.rilaReturn)}</td>
              <td>{slice.endingValue === null ? "Term open" : balanceDollars(slice.endingValue)}</td>
              <td>{slice.endingValue === null ? "—" : balanceDifferenceDollars(slice.endingValue, slice.invested)}</td>
              <td>{slice.contribution === null ? "—" : `${signedPct(slice.contribution).replace("%", "")} pp`}</td>
            </tr>
          ))}</tbody>
        </table>
      </ScrollableTable>
    </div>
  );
}

export function SingleYearAllocation({ state, onChange, advisor, onAdvisorChange, focus }: {
  state: SingleAllocationAssumptions;
  onChange: (patch: Partial<SingleAllocationAssumptions>) => void;
  advisor: boolean;
  onAdvisorChange: (open: boolean) => void;
  focus: boolean;
}) {
  const { slices, investment, market, independent, indexReturns } = state;
  const model = modelStrategyAllocation(
    investment, slices, (index) => [independent ? indexReturns[index] ?? market : market],
  );
  const indexIds = new Set(slices.map(({ terms }) => terms.index.id));
  const { endingValue, indexEndingValue } = model;
  const chartAvailable = endingValue !== null && indexEndingValue !== null;
  const fullRange = [
    -1, 1, ...slices.map(({ terms }) => modelCreditingPath([1], 1, terms).events[0].outcome.rilaReturn),
  ];

  return (
    <section className="feature-panel advanced-tool single-allocation" aria-label="Build a one-year allocation">
      <AllocationOutcomes model={model} investment={investment} />
      <AllocationStrip slices={slices} />
      <div className="allocation-workspace">
        <div>
          <div className="allocation-inputs">
            <NumberField label="Total RILA investment" value={investment} min={1} max={1e9} suffix="USD" onChange={(investment) => onChange({ investment })} />
            <label className="renewal-toggle">
              <input type="checkbox" checked={independent} onChange={(event) => onChange({ independent: event.target.checked })} />
              Set index returns independently
            </label>
          </div>
          {independent ? (
            <div className="allocation-inputs separate-returns">
              {modelIndices.filter(({ id }) => indexIds.has(id)).map(({ id, label }) => (
                <NumberField key={id} label={`${label} price return`} value={(indexReturns[id] ?? market) * 100}
                  min={-100} max={100} onChange={(rate) => onChange({ indexReturns: { ...indexReturns, [id]: rate / 100 } })} />
              ))}
            </div>
          ) : (
            <MarketControl value={market} onChange={(market) => onChange({ market })} compact presentationPresets={focus} />
          )}
        </div>
        {chartAvailable ? (
          <div className="allocation-return-chart">
            <ReturnBars
              title="One-year return comparison"
              fullRange={fullRange}
              endingFormatter={balanceDollars}
              series={[
                { id: "weighted-index", label: "Weighted index reference", rate: indexEndingValue / investment - 1, ending: indexEndingValue, tone: "index-bar" },
                { id: "combined-credit", label: "Combined RILA", rate: endingValue / investment - 1, ending: endingValue, tone: "credit-bar" },
              ]}
            />
          </div>
        ) : <p className="tool-section allocation-incomplete">Enter allocations totaling 100% to see the combined chart.</p>}
      </div>
      {(!focus || advisor) && <StrategyAllocationEditor slices={slices} onChange={(slices) => onChange({ slices })} investment={investment} horizon={1} advisor={advisor} onAdvisorChange={onAdvisorChange} />}
      {!focus && <StrategyResults model={model} />}
      {!focus && <LockWalkthrough />}
      <IllustrationDisclosures />
    </section>
  );
}

function MaturityTimeline({ allocations, horizon }: { allocations: SliceResult[]; horizon: number }) {
  const years = Array.from({ length: horizon }, (_, i) => i + 1);
  return (
    <div className="tool-section">
      <h2>When each strategy credits</h2>
      <p className="tool-muted">Each dot marks a completed crediting period. An open term has no illustrated interim contract value.</p>
      <ScrollableTable className="maturity-scroll" label="Crediting schedule by year">
        <table className="maturity-table">
          <thead><tr><th scope="col">Strategy</th>{years.map((year) => <th scope="col" key={year}>Year {year}</th>)}</tr></thead>
          <tbody>{allocations.map((slice, index) => (
            <tr key={slice.id}>
              <th scope="row">{allocationName(slice)}<small>{termLength(slice.terms.creditingPeriodMonths)} per credit</small></th>
              {years.map((year) => {
                const event = slice.events.find(({ endYear }) => endYear === year);
                return <td key={year}>
                  {event ? (
                    <span className="maturity-event">
                      <i data-tone={index % 4} aria-hidden="true" />
                      <span className="sr-only">Credited return </span>{signedPct(event.outcome.rilaReturn)}
                    </span>
                  ) : <span className="maturity-open" aria-label="No crediting event">—</span>}
                </td>;
              })}
            </tr>
          ))}</tbody>
        </table>
      </ScrollableTable>
      {allocations.some(({ pendingYears }) => pendingYears > 0) && (
        <p className="timing-pending">An open term is valued only at its next maturity. Change the horizon to a shared maturity to view a complete combined value.</p>
      )}
    </div>
  );
}

export function CreditingTermComparison({ state, slices, onMarketChange, onSlicesChange, advisor, onAdvisorChange, focus }: {
  state: MarketCycleAssumptions;
  slices: AllocationSlice[];
  onMarketChange: (patch: Partial<MarketCycleAssumptions>) => void;
  onSlicesChange: (slices: AllocationSlice[]) => void;
  advisor: boolean;
  onAdvisorChange: (open: boolean) => void;
  focus: boolean;
}) {
  const indices = [...new Set(slices.map(({ terms }) => terms.index.id))];
  const rates = (id: string) => returnsForIndex(state, id);
  const model = modelStrategyAllocation(state.investment, slices, rates);
  const annual = slices.find(({ terms }) => terms.creditingPeriodMonths === 12);
  const longer = slices.find(({ terms }) => terms.creditingPeriodMonths > 12);
  const standalone = [annual, longer].filter((slice): slice is AllocationSlice => Boolean(slice));
  const reference = (annual ?? longer ?? slices[0]).terms;
  const indexValues = modelCreditingPath(rates(reference.index.id), state.investment, reference).indexValues;
  return (
    <section className="feature-panel advanced-tool maturity-tool" aria-label="Crediting term comparison">
      <div className="tool-section term-standalone">
        <div>
          <h2>Same investment, different crediting schedules</h2>
          <p className="tool-muted">Each starts with {balanceDollars(state.investment)}. Annual rules reset each year. Multi-year rules apply once at maturity to the cumulative index return.</p>
        </div>
        <div className="term-cards">
          <article>
            <span>{reference.index.label} price-return reference</span>
            <strong data-testid="term-index-ending">{balanceDollars(indexValues[indexValues.length - 1])}</strong>
            <small>Underlying index only</small>
          </article>
          {standalone.map((slice) => {
            const result = modelCreditingPath(rates(slice.terms.index.id), state.investment, slice.terms, slice.renewals);
            return (
              <article key={slice.id}>
                <span>{termLength(slice.terms.creditingPeriodMonths)} crediting · {slice.terms.index.label}</span>
                <strong data-testid={slice.terms.creditingPeriodMonths === 12 ? "term-annual-ending" : "term-longer-ending"}>
                  {result.endingValue === null ? "Term open" : balanceDollars(result.endingValue)}
                </strong>
                <small>{protectionLabel(slice.terms)} · {upsideLabel(slice.terms)}</small>
              </article>
            );
          })}
        </div>
      </div>
      <AllocationOutcomes model={model} investment={state.investment} multi />
      <AllocationStrip slices={slices} />
      <MaturityTimeline allocations={model.allocations} horizon={state.horizon} />
      <MarketPathEditor state={state} onChange={onMarketChange} indexIds={indices} compact={focus} />
      {(!focus || advisor) && (
        <StrategyAllocationEditor slices={slices} onChange={onSlicesChange} investment={state.investment} horizon={state.horizon} advisor={advisor} onAdvisorChange={onAdvisorChange} mixedExample={() => onSlicesChange(mixedAllocationExample)} />
      )}
      {!focus && <StrategyResults model={model} multi />}
      {!focus && <LockWalkthrough />}
      <IllustrationDisclosures renewal />
    </section>
  );
}
