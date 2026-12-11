"use client";

import { useMemo } from "react";
import { calculateEducationalOutcome } from "@/lib/calculations/education";
import {
  comparePayoffs,
  marketDomain,
} from "@/lib/calculations/decisionSupport";
import { currency, pct, signedCurrency, signedPct } from "@/lib/formatters";
import { strategyConfigs } from "@/lib/strategyConfigs";
import { MarketControl } from "@/components/education/MarketControl";
import { StrategyPicker } from "@/components/education/StrategyPicker";
import {
  termLength,
  protectionLabel,
  upsideLabel,
  ContextualTerms,
} from "@/components/education/TermsSummary";
import { creditingGuides, ReturnBars } from "@/components/charts/ReturnBars";
import { PayoffComparison } from "@/components/charts/PayoffComparison";
import { TermReturns } from "@/components/education/TermReturns";
import type { RilaProductTerms } from "@/types/product";

export function CompareStrategies({
  investment,
  market,
  onMarket,
  terms,
  onTerms,
  advisor = false,
  focus = false,
}: {
  investment: number;
  market: number;
  onMarket: (value: number) => void;
  terms: [RilaProductTerms, RilaProductTerms];
  onTerms: (terms: [RilaProductTerms, RilaProductTerms]) => void;
  advisor?: boolean;
  focus?: boolean;
}) {
  const [a, b] = terms;
  const results = [
    calculateEducationalOutcome(a, market, investment),
    calculateEducationalOutcome(b, market, investment),
  ];
  const [first, second] = results;
  const profile = useMemo(
    () => comparePayoffs(a, b, marketDomain.min, marketDomain.max),
    [a, b],
  );
  const fullRange = useMemo(
    () => [
      marketDomain.min,
      marketDomain.max,
      ...[a, b].map(
        (term) =>
          calculateEducationalOutcome(term, marketDomain.max, 1).rilaReturn,
      ),
    ],
    [a, b],
  );
  const difference = first.rilaReturn - second.rilaReturn;
  const tied = Math.abs(difference) < 1e-10;
  const tieExplanation =
    market < 0 &&
    first.rilaReturn === 0 &&
    a.protection.kind === "buffer" &&
    b.protection.kind === "buffer"
      ? "The decline fits within both buffers."
      : market === 0 && first.rilaReturn === 0
        ? "The index finished flat and neither strategy credits a gain at that level."
        : market > 0 && first.rilaReturn === market
          ? "Both strategies credit the full index gain at this level."
          : "At this index return, both sets of crediting rules lead to the same result. Move the slider to see where the payoffs diverge.";
  const forgone = results.map(
    (result) =>
      investment *
      Math.max(0, Math.max(0, market) - Math.max(0, result.rilaReturn)),
  );
  const delta = Math.abs(first.rilaEndingValue - second.rilaEndingValue);

  const assumptions = (
    <div className="feature-meta">
      <span>{currency(investment, true)} per illustration</span>
      <span>{termLength(a.creditingPeriodMonths)} · cumulative returns</span>
    </div>
  );
  const disclosures = (
    <div className="feature-footnote">
      <p>
        Hypothetical index price returns exclude dividends. All results
        exclude fees, expenses, taxes and withdrawals. Dollar figures are
        rounded to whole dollars. End-of-term values can differ from interim
        or withdrawal values. Early withdrawals may incur surrender charges.
        Guarantees depend on the issuer’s claims-paying ability.
      </p>
      {!focus && <ContextualTerms terms={a} />}
      <TermReturns
        months={a.creditingPeriodMonths}
        index={market}
        credited={first.rilaReturn}
        label="Strategy A"
        second={{ label: "Strategy B", rate: second.rilaReturn }}
      />
    </div>
  );
  const comparisonVerdict = (
    <p
      className="comparison-verdict"
      data-testid="strategy-summary"
      aria-live="polite"
    >
      {tied ? (
        <>
          <strong>Same credited return here.</strong> {tieExplanation}
        </>
      ) : (
        <>
          <strong>
            Strategy {difference > 0 ? "A" : "B"} credits{" "}
            {pct(Math.abs(difference)).replace("%", "")} percentage points
            more here.
          </strong>{" "}
          That’s {currency(delta, true)} in ending value on this illustration.
        </>
      )}
    </p>
  );

  const chart = (
    <div className="strategy-chart">
      <ReturnBars
        title="Three ways to finish the term"
        fullRange={fullRange}
        guides={[...creditingGuides(a, "A"), ...creditingGuides(b, "B")]}
        series={[
          {
            id: "compare-index",
            label: "Index reference",
            rate: market,
            ending: first.indexEndingValue,
            tone: "index-bar",
            detail: "Unbuffered price return",
          },
          ...results.map((result, i) => ({
            id: i === 0 ? "strategy-a" : "strategy-b",
            label: i === 0 ? "Strategy A" : "Strategy B",
            rate: result.rilaReturn,
            ending: result.rilaEndingValue,
            tone: i === 0 ? "strategy-a-bar" : "strategy-b-bar",
            zeroNote: market < 0 ? "No loss in this scenario" : undefined,
            detail: (
              <>
                {protectionLabel(terms[i])} · {upsideLabel(terms[i])}
                {market !== 0 && (
                  <span className="strategy-tradeoff">
                    {currency(
                      market < 0 ? result.absorbedDollars : forgone[i],
                      true,
                    )}
                    {market < 0
                      ? " of index loss mitigated"
                      : " of index gains forgone"}
                  </span>
                )}
              </>
            ),
          })),
        ]}
      />
    </div>
  );

  return (
    <section
      className="feature-panel compare-panel"
      aria-label="Strategy comparison"
    >
      {!focus && assumptions}
      <div className="comparison-visual">
        <div>
          <MarketControl
            value={market}
            onChange={onMarket}
            compact
            presentationPresets={focus}
          />
          {chart}
        </div>
        {focus ? (
          <aside
            className="outcome-comparison compare-focus-outcome"
            aria-label="Comparison and assumptions"
          >
            <h2>What changed?</h2>
            {assumptions}
            {comparisonVerdict}
            {disclosures}
          </aside>
        ) : (
          comparisonVerdict
        )}
      </div>
      {!focus && (
        <details className="reading-details payoff-details">
          <summary>View detailed values and trade-offs</summary>
          <div className="data-table-wrap">
            <table
              data-testid="payoff-table"
              className="data-table compare-table"
            >
              <caption className="sr-only">
                Matched hypothetical outcomes versus the index
              </caption>
              <thead>
                <tr>
                  <th scope="col">End-of-term outcome</th>
                  <th scope="col" className="index-heading">
                    Index reference
                  </th>
                  <th scope="col" className="a-heading">
                    Strategy A
                  </th>
                  <th scope="col" className="b-heading">
                    Strategy B
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Return</th>
                  <td>{signedPct(market)}</td>
                  {results.map((o, i) => (
                    <td key={i}>{signedPct(o.rilaReturn)}</td>
                  ))}
                </tr>
                <tr className="value-row">
                  <th scope="row">Ending value</th>
                  <td>{currency(first.indexEndingValue, true)}</td>
                  {results.map((o, i) => (
                    <td key={i}>{currency(o.rilaEndingValue, true)}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Index loss mitigated</th>
                  <td>—</td>
                  {results.map((o, i) => (
                    <td key={i}>{currency(o.absorbedDollars, true)}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Index gains forgone</th>
                  <td>—</td>
                  {forgone.map((amount, i) => (
                    <td key={i}>{currency(amount, true)}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Value vs. index</th>
                  <td>—</td>
                  {results.map((o, i) => (
                    <td key={i}>
                      {signedCurrency(o.rilaEndingValue - o.indexEndingValue)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </details>
      )}
      {(!focus || advisor) && (
        <div className="strategy-pair">
          {terms.map((term, i) => {
            const name = i === 0 ? "Strategy A" : "Strategy B";
            const config = strategyConfigs.find(({ id }) => id === term.id);
            return (
              <article
                key={name}
                className={i === 0 ? "strategy-a" : "strategy-b"}
              >
                <h2>{name}</h2>
                <p className="strategy-terms">
                  {protectionLabel(term)} · {upsideLabel(term)}
                </p>
                <p>{results[i].explanation}</p>
                <details
                  className="reading-details"
                  open={advisor || undefined}
                >
                  <summary>About {name.toLowerCase()} &amp; terms</summary>
                  {config && (
                    <dl className="definition-list">
                      <div>
                        <dt>How it works</dt>
                        <dd>{config.description}</dd>
                      </div>
                      <div>
                        <dt>Where it can help</dt>
                        <dd>{config.strongestWhen}</dd>
                      </div>
                      <div>
                        <dt>Trade-off</dt>
                        <dd>{config.tradeoff}</dd>
                      </div>
                    </dl>
                  )}
                  <StrategyPicker
                    label={`${name} structure`}
                    terms={term}
                    onChange={(value) =>
                      onTerms(i === 0 ? [value, b] : [a, value])
                    }
                  />
                </details>
              </article>
            );
          })}
        </div>
      )}
      {!focus && (
        <details className="reading-details payoff-details">
          <summary>View payoff across market outcomes</summary>
          <PayoffComparison
            profile={profile}
            market={market}
            a={first}
            b={second}
          />
          <h3>Which strategy credits more between these points?</h3>
          <ul className="payoff-ranges">
            {profile.regions.map(({ from, to, leader }) => (
              <li key={`${from}:${to}`}>
                <span>
                  {pct(from)} to {pct(to)}
                </span>
                <strong>
                  {leader === "Equal" ? "Equal credit" : `Strategy ${leader}`}
                </strong>
              </li>
            ))}
          </ul>
          <p className="comparison-note">
            Ranges describe the space between endpoints. Use the slider for the
            exact result at a boundary. At a trigger jump, the filled point
            shows the actual credit and the open point shows the nearby limit.
          </p>
        </details>
      )}
      {!focus && disclosures}
    </section>
  );
}
