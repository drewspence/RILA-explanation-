"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  focusExtent,
  returnChartScale,
} from "@/lib/calculations/returnChartScale";
import { currency, pct, signedPct } from "@/lib/formatters";

type Series = {
  id: string;
  label: string;
  rate: number;
  ending: number;
  tone: string;
  offset?: number;
  detail?: ReactNode;
};

type Guide = { rate: number; label: string; id: string; side: "up" | "down" };

export function ReturnBars({
  title,
  series,
  fullRange,
  guides = [],
  buffer,
  annotation,
}: {
  title: string;
  series: Series[];
  fullRange: number[];
  guides?: Guide[];
  buffer?: number;
  annotation?: ReactNode;
}) {
  const [heldExtent, setHeldExtent] = useState(focusExtent);
  const rates = [
    ...series.map(({ rate }) => rate),
    ...guides.map(({ rate }) => rate),
  ];
  const needed = returnChartScale(rates).extent;
  const { extent, ticks } = returnChartScale(rates, heldExtent);
  const fullExtent = returnChartScale([...rates, ...fullRange]).extent;
  const canFocus = extent > needed;
  const three = series.length === 3;
  const position = (rate: number) => 50 - (rate / extent) * 50;
  const magnitude = (rate: number) => (Math.abs(rate) / extent) * 50;

  useEffect(() => {
    setHeldExtent((previous) => Math.max(previous, needed));
  }, [needed]);

  return (
    <figure
      className={`return-chart ${three ? "return-chart-three" : ""}`}
      aria-label={title}
    >
      <div className="visual-heading">
        <h2>{title}</h2>
        <div className="return-scale">
          <span aria-live="polite">Scale ±{pct(extent)}</span>
          {(canFocus || extent < fullExtent) && (
            <button
              type="button"
              className="chart-range-button"
              onClick={() => setHeldExtent(canFocus ? needed : fullExtent)}
            >
              {canFocus
                ? needed === focusExtent
                  ? "Focus range"
                  : "Fit scenario"
                : "Full range"}
            </button>
          )}
        </div>
      </div>
      {annotation && <div className="return-chart-legend">{annotation}</div>}
      <div
        className="return-plot"
        data-testid={three ? "strategy-return-plot" : "return-plot"}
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
        {buffer !== undefined && (
          <div
            className="return-buffer-zone"
            data-testid="buffer-zone"
            style={{ top: "50%", height: `${magnitude(buffer)}%` }}
          />
        )}
        {guides.map(({ rate, label, id, side }) => (
          <div
            key={id}
            className={`return-rule ${side === "down" ? "buffer-rule" : "cap-rule"}`}
            data-testid={id}
            style={{ top: `${position(rate)}%` }}
          >
            <span>{label}</span>
          </div>
        ))}
        <div className="return-columns">
          {series.map(({ id, rate, tone, offset }) => (
            <div className="return-column" key={id}>
              <div
                className={`return-bar ${tone}`}
                data-testid={`live-${id}-bar`}
                data-return={rate}
                style={{
                  top: `${rate > 0 ? position(rate) : 50}%`,
                  height: `${magnitude(rate)}%`,
                }}
              />
              {offset !== undefined && offset > 0 && (
                <div
                  className="return-absorbed-gap"
                  data-testid="segment-absorbed"
                  style={{
                    top: `${position(Math.min(0, rate))}%`,
                    height: `${magnitude(offset)}%`,
                  }}
                />
              )}
              <span
                className={`return-value ${rate < 0 && id !== "index" ? "loss-value" : ""}`}
                data-sign={rate < 0 ? "negative" : "nonnegative"}
                data-testid={`live-${id}-bar-label`}
                style={{ top: `${position(rate)}%` }}
              >
                {signedPct(rate)}
              </span>
            </div>
          ))}
        </div>
      </div>
      <figcaption className="return-values">
        {series.map(({ id, label, rate, ending, detail, tone }) => (
          <div key={id}>
            <span>
              <i className={tone} aria-hidden="true" /> {label}
            </span>
            <span className="sr-only">
              {" "}
              {signedPct(rate)} return. Ending value{" "}
            </span>
            <strong data-testid={`chart-${id}-ending`}>
              {currency(ending, true)}
            </strong>
            {detail && <small>{detail}</small>}
          </div>
        ))}
      </figcaption>
    </figure>
  );
}
