"use client";

import { calculatePortfolio } from "@/lib/calculations/decisionSupport";
import { currency, pct, signedCurrency, signedPct } from "@/lib/formatters";
import type { RilaProductTerms } from "@/types/product";
import { MarketControl } from "./MarketControl";
import { NumberField } from "./NumberField";
import { StrategyPicker } from "./StrategyPicker";
import { ContextualTerms, TermsSummary } from "./TermsSummary";
import { TermReturns } from "./TermReturns";

export type PortfolioAssumptions = {
  value: number;
  allocation: number;
  terms: RilaProductTerms;
};

export function Portfolio({
  assumptions,
  onChange,
  market,
  onMarket,
  advisor = false,
}: {
  assumptions: PortfolioAssumptions;
  onChange: (value: PortfolioAssumptions) => void;
  market: number;
  onMarket: (market: number) => void;
  advisor?: boolean;
}) {
  const { value, allocation, terms } = assumptions;
  const result = calculatePortfolio(terms, market, value, allocation);
  const contributionLimit = Math.max(
    Math.abs(market),
    Math.abs(result.rila.return),
  );
  const pp = signedPct(result.differenceInReturn).replace("%", "");
  return (
    <section
      className="feature-panel portfolio-panel"
      aria-label="Portfolio allocation model"
    >
      <div className="portfolio-controls">
        <div className="allocation-control">
          <div className="allocation-top">
            <h2>Set the allocation</h2>
            <NumberField
              label="Total portfolio value"
              value={value}
              onChange={(next) => onChange({ ...assumptions, value: next })}
              min={0}
              max={1e9}
              suffix="USD"
            />
          </div>
          <label className="slider-label" htmlFor="rila-allocation">
            RILA allocation <strong>{pct(allocation)}</strong>
          </label>
          <input
            id="rila-allocation"
            aria-label="RILA allocation slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(allocation * 100)}
            aria-valuetext={`${pct(allocation)} RILA and ${pct(1 - allocation)} index exposure`}
            onChange={(event) =>
              onChange({
                ...assumptions,
                allocation: Number(event.target.value) / 100,
              })
            }
          />
          <div className="allocation-strip" aria-hidden="true">
            <div style={{ width: pct(1 - allocation) }} />
            <div style={{ width: pct(allocation) }} />
          </div>
          <p className="chart-legend">
            <span className="index-legend">Index {pct(1 - allocation)}</span>
            <span className="a-legend">RILA {pct(allocation)}</span>
          </p>
        </div>
        <MarketControl value={market} onChange={onMarket} compact />
      </div>
      <div className="portfolio-figures">
        <div>
          <span>Combined portfolio · {signedPct(result.portfolioReturn)}</span>
          <strong data-testid="portfolio-ending">
            {currency(result.endingValue, true)}
          </strong>
        </div>
        <div>
          <span>100% index reference · {signedPct(market)}</span>
          <strong>{currency(result.reference.endingValue, true)}</strong>
        </div>
        <div data-testid="portfolio-difference" aria-live="polite">
          <span>Difference vs. index</span>
          <strong>{signedCurrency(result.differenceInDollars)}</strong>
          <small>{pp} percentage points</small>
        </div>
      </div>
      <p className="comparison-verdict">
        {market < 0 ? (
          <>
            <strong>
              {currency(result.lossMitigated, true)} of index losses mitigated.
            </strong>{" "}
            The RILA rules apply only to its share of the portfolio.
            {result.rila.return > 0
              ? " The separate trigger credit also contributes to the total difference."
              : ""}
          </>
        ) : market > 0 ? (
          <>
            <strong>
              {currency(result.upsideForgone, true)} of index gains forgone.
            </strong>{" "}
            The index share follows the full price return. The RILA share
            follows its own crediting rules.
          </>
        ) : (
          <>
            <strong>The index finished flat.</strong> A strategy with an
            eligible trigger may still credit a gain.
          </>
        )}
      </p>
      <div
        className="contribution-preview"
        aria-label="Contribution to the combined portfolio return"
      >
        <h2>What moved the portfolio?</h2>
        <div className="contribution-shelves">
          {(
            [
              ["Index allocation", result.index],
              ["RILA allocation", result.rila],
            ] as const
          ).map(([label, sleeve], i) => {
            const span = contributionLimit
              ? (Math.abs(sleeve.contribution) / contributionLimit) * 50
              : 0;
            return (
              <div key={label} className="contribution-item">
                <span>{label}</span>
                <div className="contribution-track" aria-hidden="true">
                  <i
                    className={i === 0 ? "index-bar" : "credit-bar"}
                    style={{
                      left: `${sleeve.contribution < 0 ? 50 - span : 50}%`,
                      width: `${span}%`,
                    }}
                  />
                </div>
                <strong>
                  {signedPct(sleeve.contribution).replace("%", " pp")}
                </strong>
              </div>
            );
          })}
        </div>
        <p>
          Bars show how many percentage points each allocation added or
          subtracted. They share the same scale, with zero at the center.
        </p>
      </div>
      <details className="reading-details payoff-details">
        <summary>View allocation dollars</summary>
        <div className="data-table-wrap">
          <table className="data-table portfolio-table">
            <caption>How each allocation contributed</caption>
            <thead>
              <tr>
                <th scope="col">Allocation</th>
                <th scope="col">Starting value</th>
                <th scope="col">Gain / loss</th>
                <th scope="col">Contribution</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["Index", result.index],
                  ["RILA", result.rila],
                ] as const
              ).map(([label, sleeve]) => (
                <tr key={label}>
                  <th scope="row">
                    {label} · {pct(sleeve.weight)}
                  </th>
                  <td>{currency(sleeve.start, true)}</td>
                  <td>{signedCurrency(sleeve.dollarChange)}</td>
                  <td>{signedPct(sleeve.contribution).replace("%", " pp")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <div className="feature-footnote">
        <TermsSummary terms={terms} />
        <details className="reading-details" open={advisor || undefined}>
          <summary>Adjust the RILA terms</summary>
          <StrategyPicker
            label="Portfolio RILA structure"
            terms={terms}
            onChange={(next) => onChange({ ...assumptions, terms: next })}
          />
          <NumberField
            label="Portfolio crediting period"
            value={terms.creditingPeriodMonths / 12}
            onChange={(years) =>
              onChange({
                ...assumptions,
                terms: { ...terms, creditingPeriodMonths: years * 12 },
              })
            }
            min={1}
            max={10}
            step={1}
            suffix="years"
          />
        </details>
        <ContextualTerms terms={terms} />
        <TermReturns
          months={terms.creditingPeriodMonths}
          index={market}
          credited={result.portfolioReturn}
          label="Combined portfolio"
        />
        <p>
          This illustrates one crediting period and two starting allocations.
          Index price returns exclude dividends. Both sides exclude investment
          costs, contract fees, taxes and withdrawals. Dollar figures are
          rounded to whole dollars. An index is a reference. These weights
          illustrate a trade-off and carry no allocation recommendation.
        </p>
      </div>
    </section>
  );
}
