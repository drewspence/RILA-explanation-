"use client";

import { useMemo } from "react";
import { calculateEducationalOutcome } from "@/lib/calculations/education";
import { marketDomain } from "@/lib/calculations/decisionSupport";
import { currency, pct } from "@/lib/formatters";
import type { EducationalOutcome, RilaProductTerms } from "@/types/product";
import { creditingGuides, ReturnBars } from "./ReturnBars";

export function ReturnComparisonChart({
  outcome,
  terms,
  showAnnotation = true,
}: {
  showAnnotation?: boolean;
  outcome: EducationalOutcome;
  terms: RilaProductTerms;
}) {
  const { protection } = terms;
  const fullCredit = useMemo(
    () => calculateEducationalOutcome(terms, marketDomain.max, 1).rilaReturn,
    [terms],
  );
  const mitigation =
    protection.kind === "buffer"
      ? "Buffer absorbed"
      : protection.kind === "floor"
        ? "Floor limited"
        : "Index loss offset";
  return (
    <ReturnBars
      title="Index vs. RILA"
      guides={creditingGuides(terms)}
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
        showAnnotation && outcome.absorbedRate > 0 && (
          <span className="chart-mitigation">
            <i className="absorbed-swatch" aria-hidden="true" />
            {mitigation}{" "}
            <strong>
              {pct(outcome.absorbedRate).replace("%", "")} percentage points ·{" "}
              {currency(outcome.absorbedDollars, true)}
            </strong>
          </span>
        )
      }
    />
  );
}
