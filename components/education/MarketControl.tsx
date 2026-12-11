"use client";

import { useEffect, useId, useRef, useState } from "react";
import { NumberField } from "./NumberField";
import { marketDomain } from "@/lib/calculations/decisionSupport";
import { pct } from "@/lib/formatters";

const scenarios = [0.25, 0.1, 0, -0.05, -0.1, -0.2, -0.35];
const normalLimit = 0.5;

export function MarketControl({
  value,
  onChange,
  compact = false,
  presentationPresets = false,
}: {
  value: number;
  onChange: (value: number) => void;
  compact?: boolean;
  presentationPresets?: boolean;
}) {
  const sliderId = useId();
  const slider = useRef<HTMLInputElement>(null);
  const [keepExtended, setKeepExtended] = useState(false);
  const outsideNormal = Math.abs(value) > normalLimit;
  const extended = keepExtended || outsideNormal;
  useEffect(() => {
    if (outsideNormal) setKeepExtended(true);
  }, [outsideNormal]);
  const lower = extended ? marketDomain.min : -normalLimit;
  const upper = extended ? marketDomain.max : normalLimit;

  return (
    <section className="market-control" aria-label="Choose an index return">
      <div className="market-adjustment">
        <div className="market-track">
          <label htmlFor={sliderId} className="eyebrow">
            Move the market
          </label>
          <input
            id={sliderId}
            ref={slider}
            data-testid="market-slider"
            aria-label="Index return slider"
            aria-valuetext={`${pct(value)} cumulative index price return. Slider range ${pct(lower)} to ${pct(upper)}.`}
            type="range"
            min={lower}
            max={upper}
            step={0.0001}
            value={value}
            onChange={(event) => onChange(Number(event.target.value))}
          />
          <div className="slider-ticks" aria-hidden="true">
            <span>−{pct(-lower)}</span>
            <span>0%</span>
            <span>+{pct(upper)}</span>
          </div>
        </div>
        <NumberField
          label="Index return"
          value={Math.round(value * 10000) / 100}
          onChange={(v) => onChange(v / 100)}
          min={marketDomain.min * 100}
          max={marketDomain.max * 100}
          testId="market-number"
        />
      </div>
      <div className="market-foot">
        {(!compact || presentationPresets) && (
          <div className="scenario-buttons" data-testid="scenario-presets">
            {(presentationPresets
              ? [-0.25, -0.05, 0, 0.15, 0.3]
              : scenarios
            ).map((v) => (
              <button
                key={v}
                aria-pressed={Math.abs(v - value) < 1e-8}
                onClick={() => onChange(v)}
              >
                {v > 0 ? "+" : ""}
                {pct(v)}
              </button>
            ))}
          </div>
        )}
        {extended && !outsideNormal ? (
          <button
            type="button"
            className="chart-range-button restore-slider"
            onClick={() => {
              setKeepExtended(false);
              slider.current?.focus();
            }}
          >
            Restore ±50% slider
          </button>
        ) : (
          !extended && (
            <span className="market-input-hint">
              Type up to ±{pct(marketDomain.max)}
            </span>
          )
        )}
      </div>
    </section>
  );
}
