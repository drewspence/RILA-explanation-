"use client";
import { LockWalkthrough } from "@/components/education/LockWalkthrough";

import { ScrollableTable } from "./ScrollableTable";

import { useState } from "react";
import { modelCreditingPath, type RenewalTerms } from "@/lib/calculations/creditingPaths";
import { pct, signedPct } from "@/lib/formatters";
import { balanceDifferenceDollars, balanceDollars } from "@/lib/formatters/illustrations";
import type { RilaProductTerms } from "@/types/product";
import { BufferVisual } from "@/components/education/BufferVisual";
import { StrategyPicker } from "@/components/education/StrategyPicker";
import { protectionLabel, upsideLabel } from "@/components/education/TermsSummary";
import { GrowthChart } from "./GrowthChart";
import { IllustrationDisclosures } from "./IllustrationDisclosures";
import { MarketPathEditor, returnsForIndex, type MarketCycleAssumptions } from "./MarketPathEditor";
import { IndexPicker, RenewalEditor } from "./StrategyAllocationEditor";

export function MarketCycleSimulator({ state, terms, renewals, onMarketChange, onTermsChange, onRenewalChange, advisor, onAdvisorChange, focus = false }: {
  state: MarketCycleAssumptions;
  terms: RilaProductTerms;
  renewals: RenewalTerms;
  onMarketChange: (patch: Partial<MarketCycleAssumptions>) => void;
  onTermsChange: (terms: RilaProductTerms) => void;
  onRenewalChange: (renewals: RenewalTerms) => void;
  advisor: boolean;
  onAdvisorChange: (open: boolean) => void;
  focus?: boolean;
}) {
  const [year, setYear] = useState(1);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const selected = Math.min(year, state.horizon);
  const path = modelCreditingPath(returnsForIndex(state, terms.index.id), state.investment, terms, renewals);
  const credited = [state.investment, ...path.events.map(({ outcome }) => outcome.rilaEndingValue)];
  const end = credited[credited.length - 1];
  const indexEnd = path.indexValues[path.indexValues.length - 1];
  const selectedEvent = path.events[selected - 1];
  const difference = end - indexEnd;

  function selectYear(year: number) {
    setYear(year);
    setDetailsOpen(true);
  }

  return (
    <section className="feature-panel advanced-tool cycle-tool" aria-label="Market cycle simulator">
      <div className="tool-outcomes">
        <div data-series="rila"><span>Annually renewing RILA</span><strong data-testid="cycle-rila-ending">{balanceDollars(end)}</strong><small>{signedPct(end / state.investment - 1)} over {state.horizon} {state.horizon === 1 ? "year" : "years"}</small></div>
        <div data-series="index"><span>{terms.index.label} price-return reference</span><strong data-testid="cycle-index-ending">{balanceDollars(indexEnd)}</strong><small>{signedPct(indexEnd / state.investment - 1)} over the same period</small></div>
        <div><span>Difference versus the index</span><strong data-testid="cycle-difference">{balanceDifferenceDollars(end, indexEnd)}</strong><small>{difference < 0 ? "Index reference finishes ahead" : difference > 0 ? "RILA illustration finishes ahead" : "Same illustrated ending value"}</small></div>
      </div>
      <div className="cycle-workspace">
        <GrowthChart index={path.indexValues} credited={credited} selectedYear={selected} onSelect={selectYear} />
        <MarketPathEditor state={state} onChange={onMarketChange} indexIds={[terms.index.id]} compact={focus} />
      </div>
      {(!focus || advisor) && (
        <details className="reading-details plan-editor" id="tool-advisor" open={advisor}
          onToggle={(event) => onAdvisorChange(event.currentTarget.open)}>
          <summary>Configure annual strategy · {protectionLabel(terms)} · {upsideLabel(terms)}</summary>
          <IndexPicker value={terms.index.id} onChange={(index) => onTermsChange({ ...terms, index })} />
          <StrategyPicker label="Annual crediting methodology" terms={terms} onChange={onTermsChange} />
          <RenewalEditor terms={terms} renewals={renewals} horizon={state.horizon} onChange={onRenewalChange} />
        </details>
      )}
      {!focus && <div className="tool-section">
        <h2>Annual return breakdown</h2>
        <p className="tool-muted">Select a year to see how its index move became a credit or loss. Dollar changes use the RILA balance at the start of that year.</p>
        <ScrollableTable label="Annual credits and balances by year">
          <table className="data-table">
            <thead><tr><th scope="col">Year</th><th scope="col">Beginning value</th><th scope="col">Index return</th><th scope="col">RILA return</th><th scope="col">Loss mitigated</th><th scope="col">Upside forgone</th><th scope="col">Gain or loss</th><th scope="col">Ending value</th></tr></thead>
            <tbody>{path.events.map(({ endYear, beginningValue, outcome }) => (
              <tr key={endYear} data-selected={selected === endYear}>
                <th scope="row"><button type="button" aria-pressed={selected === endYear} onClick={() => selectYear(endYear)}>Year {endYear}</button></th>
                <td>{balanceDollars(beginningValue)}</td>
                <td>{signedPct(outcome.indexReturn)}</td>
                <td>{signedPct(outcome.rilaReturn)}</td>
                <td>{pct(outcome.absorbedRate).replace("%", "")} pp</td>
                <td>{pct(Math.max(0, outcome.indexReturn - Math.max(0, outcome.rilaReturn))).replace("%", "")} pp</td>
                <td>{balanceDifferenceDollars(outcome.rilaEndingValue, beginningValue)}</td>
                <td>{balanceDollars(outcome.rilaEndingValue)}</td>
              </tr>
            ))}</tbody>
          </table>
        </ScrollableTable>
      </div>}
      {(!focus || advisor) && (
        <details className="reading-details plan-editor year-detail" open={detailsOpen} onToggle={(event) => setDetailsOpen(event.currentTarget.open)}>
          <summary>Year {selected} · how the credit was calculated</summary>
          <p className="tool-muted">{protectionLabel(selectedEvent.terms)} · {upsideLabel(selectedEvent.terms)} · {balanceDollars(selectedEvent.beginningValue)} beginning balance</p>
          <BufferVisual outcome={selectedEvent.outcome} terms={selectedEvent.terms} />
        </details>
      )}
      {!focus && <LockWalkthrough />}
      <IllustrationDisclosures renewal />
    </section>
  );
}
