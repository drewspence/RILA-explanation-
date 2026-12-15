"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  focusExtent,
  returnChartScale,
} from "@/lib/calculations/returnChartScale";
import { currency, pct, signedPct } from "@/lib/formatters";
import type { RilaProductTerms } from "@/types/product";

type Series = {
  id: string;
  label: string;
  rate: number;
  ending: number;
  tone: string;
  offset?: number;
  detail?: ReactNode;
  zeroNote?: string;
};

type Guide = {
  rate: number;
  label: string;
  id: string;
  side: "up" | "down";
  strategy?: "A" | "B";
};

export function creditingGuides(terms: RilaProductTerms, strategy?: "A" | "B") {
  const { protection, upside } = terms;
  const prefix = strategy ? `strategy-${strategy.toLowerCase()}-` : "";
  const guides: Guide[] = [];
  if (protection.kind !== "indexProtection") {
    guides.push({
      id: `${prefix}downside-boundary`,
      side: "down",
      label: `${pct(Math.abs(protection.rate))} ${protection.kind === "buffer" ? "buffer" : "loss floor"}`,
      rate: protection.kind === "buffer" ? -protection.rate : protection.rate,
      strategy,
    });
  }
  if (upside.kind !== "participation") {
    guides.push({
      id: `${prefix}${upside.kind}-boundary`,
      side: "up",
      label:
        (upside.kind === "cap" || upside.kind === "dualDirection")
          ? `${pct(upside.cap)} cap`
          : `${pct(upside.rate)} trigger`,
      rate: (upside.kind === "cap" || upside.kind === "dualDirection") ? upside.cap : upside.rate,
      strategy,
    });
  }
  return guides;
}

export function ReturnBars({
  title,
  series,
  fullRange,
  guides = [],
  buffer,
  annotation,
  endingFormatter = (value) => currency(value, true),
}: {
  title: string;
  series: Series[];
  fullRange: number[];
  guides?: Guide[];
  buffer?: number;
  annotation?: ReactNode;
  endingFormatter?: (value: number) => string;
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
          <span aria-live="polite">
            {three && extent < fullExtent
              ? `Zoomed view (±${pct(extent)})`
              : `Scale ±${pct(extent)}`}
          </span>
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
        {guides.map(({ rate, label, id, side, strategy }) => (
          <div
            key={id}
            className={`return-rule ${side === "down" ? "buffer-rule" : "cap-rule"}`}
            data-testid={id}
            data-strategy={strategy}
            style={{ top: `${position(rate)}%` }}
          >
            <span>{strategy ? `${strategy} · ${label}` : label}</span>
          </div>
        ))}
        <div className="return-columns">
          {series.map(({ id, rate, tone, offset, zeroNote }) => (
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
              {rate === 0 && zeroNote && (
                <small className="return-zero-note">{zeroNote}</small>
              )}
            </div>
          ))}
        </div>
      </div>
      <figcaption className="return-values">
        {series.map(({ id, label, rate, ending, detail, tone, zeroNote }) => (
          <div key={id}>
            <span>
              <i className={tone} aria-hidden="true" /> {label}
            </span>
            <span className="sr-only">
              {" "}
              {signedPct(rate)} return. Ending value{" "}
            </span>
            <strong data-testid={`chart-${id}-ending`}>
              {endingFormatter(ending)}
            </strong>
            {rate === 0 && zeroNote && (
              <span className="sr-only">{zeroNote}.</span>
            )}
            {detail && <small>{detail}</small>}
          </div>
        ))}
      </figcaption>
    </figure>
  );
}
