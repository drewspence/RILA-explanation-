"use client";

import { useEffect, useMemo, useState } from "react";
import { calculateEducationalOutcome } from "@/lib/calculations/education";
import { marketDomain } from "@/lib/calculations/decisionSupport";
import {
  focusExtent,
  returnChartScale,
} from "@/lib/calculations/returnChartScale";
import { currency, pct, signedPct } from "@/lib/formatters";
import type { EducationalOutcome, RilaProductTerms } from "@/types/product";

export function ReturnComparisonChart({
  outcome,
  terms,
}: {
  outcome: EducationalOutcome;
  terms: RilaProductTerms;
}) {
  const [heldExtent, setHeldExtent] = useState(focusExtent);
  const { protection, upside } = terms;
  const downsideRule =
    protection.kind === "indexProtection"
      ? null
      : {
          label: `${pct(Math.abs(protection.rate))} ${protection.kind === "buffer" ? "buffer" : "loss floor"}`,
          rate:
            protection.kind === "buffer" ? -protection.rate : protection.rate,
        };
  const upsideRule =
    upside.kind === "participation"
      ? null
      : {
          label:
            upside.kind === "cap"
              ? `${pct(upside.cap)} cap`
              : `${pct(upside.rate)} trigger`,
          rate: upside.kind === "cap" ? upside.cap : upside.rate,
        };

  const rates = [
    outcome.indexReturn,
    outcome.rilaReturn,
    downsideRule?.rate ?? 0,
    upsideRule?.rate ?? 0,
  ];
  const minimumScale = returnChartScale(rates).extent;
  const { extent, ticks } = returnChartScale(rates, heldExtent);
  useEffect(() => {
    setHeldExtent((previous) => Math.max(previous, minimumScale));
  }, [minimumScale]);

  const fullMarketCredit = useMemo(
    () => calculateEducationalOutcome(terms, marketDomain.max, 1).rilaReturn,
    [terms],
  );
  const fullExtent = returnChartScale([
    marketDomain.min,
    marketDomain.max,
    fullMarketCredit,
    downsideRule?.rate ?? 0,
    upsideRule?.rate ?? 0,
  ]).extent;
  const atFullRange = extent >= fullExtent;
  const canFocus = extent > minimumScale;
  const position = (rate: number) => 50 - (rate / extent) * 50;
  const magnitude = (rate: number) => (Math.abs(rate) / extent) * 50;
  const showMitigated = outcome.indexReturn < 0 && outcome.absorbedRate > 0;
  const mitigatedLabel =
    protection.kind === "buffer"
      ? "Buffer absorbed"
      : protection.kind === "floor"
        ? "Floor limited"
        : "Index loss offset";
  const values = [
    {
      id: "index",
      label: "Index reference",
      rate: outcome.indexReturn,
      ending: outcome.indexEndingValue,
    },
    {
      id: "credit",
      label: "RILA strategy",
      rate: outcome.rilaReturn,
      ending: outcome.rilaEndingValue,
    },
  ];

  return (
    <figure
      className="return-chart"
      aria-label="Index and RILA return and ending values"
    >
      <div className="visual-heading">
        <h2>Index vs. RILA return</h2>
        <div className="return-scale">
          <span aria-live="polite">Scale ±{pct(extent)}</span>
          {(canFocus || !atFullRange) && (
            <button
              type="button"
              className="chart-range-button"
              onClick={() =>
                setHeldExtent(canFocus ? minimumScale : fullExtent)
              }
            >
              {canFocus
                ? minimumScale === focusExtent
                  ? "Focus range"
                  : "Fit scenario"
                : "Full range"}
            </button>
          )}
        </div>
      </div>
      <div className="return-chart-legend" aria-hidden="true">
        <span>
          <i className="index-swatch" />
          Index return
        </span>
        <span>
          <i
            className={outcome.rilaReturn < 0 ? "loss-swatch" : "credit-swatch"}
          />
          RILA return
        </span>
        {showMitigated && (
          <span className="chart-mitigation">
            <i className="absorbed-swatch" />
            {mitigatedLabel}{" "}
            <strong>
              {pct(outcome.absorbedRate).replace("%", "")} pts ·{" "}
              {currency(outcome.absorbedDollars, true)}
            </strong>
          </span>
        )}
      </div>

      <div
        className="return-plot"
        data-testid="return-plot"
        data-extent={extent}
        aria-hidden="true"
      >
        {ticks.map((tick) => (
          <div
            key={tick}
            className={`return-gridline ${tick === 0 ? "zero-gridline" : ""}`}
            style={{ top: `${position(tick)}%` }}
          >
            <span className="return-axis-label">{signedPct(tick)}</span>
          </div>
        ))}
        {protection.kind === "buffer" && (
          <div
            className="return-buffer-zone"
            data-testid="buffer-zone"
            style={{ top: "50%", height: `${magnitude(protection.rate)}%` }}
          />
        )}
        {downsideRule && (
          <div
            className="return-rule buffer-rule"
            data-testid="downside-boundary"
            style={{ top: `${position(downsideRule.rate)}%` }}
          >
            <span>{downsideRule.label}</span>
          </div>
        )}
        {upsideRule && (
          <div
            className="return-rule cap-rule"
            data-testid={
              upside.kind === "cap" ? "cap-boundary" : "trigger-boundary"
            }
            style={{ top: `${position(upsideRule.rate)}%` }}
          >
            <span>{upsideRule.label}</span>
          </div>
        )}

        <div className="return-columns">
          {values.map(({ id, rate }) => (
            <div className="return-column" key={id}>
              <div
                className={`return-bar ${id === "index" ? "index-bar" : rate < 0 ? "loss-bar" : "credit-bar"}`}
                data-testid={`live-${id}-bar`}
                data-return={rate}
                style={{
                  top: `${rate > 0 ? position(rate) : 50}%`,
                  height: `${magnitude(rate)}%`,
                }}
              />
              {id === "credit" && showMitigated && (
                <div
                  className="return-absorbed-gap"
                  data-testid="segment-absorbed"
                  style={{
                    top: `${position(Math.min(0, outcome.rilaReturn))}%`,
                    height: `${magnitude(outcome.absorbedRate)}%`,
                  }}
                />
              )}
              <span
                className={`return-value ${id === "credit" && rate < 0 ? "loss-value" : ""}`}
                data-testid={`live-${id}-bar-label`}
                style={{ top: `${position(rate)}%` }}
              >
                {signedPct(rate)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="return-values" aria-hidden="true">
        {values.map(({ id, label, ending }) => (
          <div key={id}>
            <span>{label}</span>
            <strong data-testid={`chart-${id}-ending`}>
              {currency(ending, true)}
            </strong>
          </div>
        ))}
      </div>
      <figcaption className="sr-only">
        {values
          .map(
            ({ label, rate, ending }) =>
              `${label} ${signedPct(rate)}, ending value ${currency(ending, true)}.`,
          )
          .join(" ")}
        {showMitigated &&
          ` The hatched section shows ${currency(outcome.absorbedDollars, true)} of index loss mitigated.`}
      </figcaption>
    </figure>
  );
}
