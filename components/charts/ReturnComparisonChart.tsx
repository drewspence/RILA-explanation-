"use client";

import { useMemo } from "react";
import { calculateEducationalOutcome } from "@/lib/calculations/education";
import { marketDomain } from "@/lib/calculations/decisionSupport";
import { currency, pct } from "@/lib/formatters";
import type { EducationalOutcome, RilaProductTerms } from "@/types/product";
import { ReturnBars } from "./ReturnBars";

export function ReturnComparisonChart({
  outcome,
  terms,
}: {
  outcome: EducationalOutcome;
  terms: RilaProductTerms;
}) {
  const { protection, upside } = terms;
  const fullCredit = useMemo(
    () => calculateEducationalOutcome(terms, marketDomain.max, 1).rilaReturn,
    [terms],
  );
  const guides = [];
  if (protection.kind !== "indexProtection") {
    guides.push({
      id: "downside-boundary",
      side: "down" as const,
      label: `${pct(Math.abs(protection.rate))} ${protection.kind === "buffer" ? "buffer" : "loss floor"}`,
      rate: protection.kind === "buffer" ? -protection.rate : protection.rate,
    });
  }
  if (upside.kind !== "participation") {
    guides.push({
      id: upside.kind === "cap" ? "cap-boundary" : "trigger-boundary",
      side: "up" as const,
      label:
        upside.kind === "cap"
          ? `${pct(upside.cap)} cap`
          : `${pct(upside.rate)} trigger`,
      rate: upside.kind === "cap" ? upside.cap : upside.rate,
    });
  }
  const mitigation =
    protection.kind === "buffer"
      ? "Buffer absorbed"
      : protection.kind === "floor"
        ? "Floor limited"
        : "Index loss offset";
  return (
    <ReturnBars
      title="Index vs. RILA return"
      guides={guides}
      buffer={protection.kind === "buffer" ? protection.rate : undefined}
      fullRange={[marketDomain.min, marketDomain.max, fullCredit]}
      series={[
        {
          id: "index",
          label: "Index reference",
          rate: outcome.indexReturn,
          ending: outcome.indexEndingValue,
          tone: "index-bar",
        },
        {
          id: "credit",
          label: "RILA strategy",
          rate: outcome.rilaReturn,
          ending: outcome.rilaEndingValue,
          tone: outcome.rilaReturn < 0 ? "loss-bar" : "credit-bar",
          offset: outcome.absorbedRate,
        },
      ]}
      annotation={
        outcome.absorbedRate > 0 && (
          <span className="chart-mitigation">
            <i className="absorbed-swatch" aria-hidden="true" />
            {mitigation}{" "}
            <strong>
              {pct(outcome.absorbedRate).replace("%", "")} pts ·{" "}
              {currency(outcome.absorbedDollars, true)}
            </strong>
          </span>
        )
      }
    />
  );
}
