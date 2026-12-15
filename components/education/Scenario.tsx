"use client";

import { useEffect, useState } from "react";
import { outcomeAccessibleSummary } from "@/lib/calculations/education";
import type { EducationalOutcome, RilaProductTerms } from "@/types/product";
import { ReturnComparisonChart } from "@/components/charts/ReturnComparisonChart";
import { MarketControl } from "./MarketControl";
import { OutcomeComparison } from "./OutcomeComparison";
import { ContextualTerms } from "./TermsSummary";
import { TermReturns } from "./TermReturns";

export function Scenario({
  terms,
  investment,
  outcome,
  setMarket,
  takeaway,
  focus = false,
}: {
  terms: RilaProductTerms;
  investment: number;
  outcome: EducationalOutcome;
  setMarket: (market: number) => void;
  takeaway?: string;
  focus?: boolean;
}) {
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    const timer = setTimeout(
      () => setAnnouncement(outcomeAccessibleSummary(outcome)),
      250,
    );
    return () => clearTimeout(timer);
  }, [outcome]);

  return (
    <section
      className="scenario-workspace"
      aria-label="Interactive RILA scenario"
      id="scenario-workspace"
    >
      <div className="scenario-chart">
        <MarketControl
          value={outcome.indexReturn}
          onChange={setMarket}
          compact={Boolean(takeaway)}
          presentationPresets={focus}
        />
        <div className="buffer-visual" data-testid="payoff-chart">
          <ReturnComparisonChart outcome={outcome} terms={terms} showAnnotation={focus} />
        </div>
      </div>
      <aside className="scenario-outcomes">
        <OutcomeComparison
          focus={focus}
          outcome={outcome}
          investment={investment}
          takeaway={takeaway}
          terms={terms}
        />
        {!focus && (takeaway || terms.source === "contract" || terms.creditingPeriodMonths !== 12) && (
          <div className="outcome-notes">
            {terms.source === "contract" && (
              <details className="reading-details">
                <summary>Advisor-entered carrier terms and source</summary>
                <p>
                  {terms.label} · effective {terms.contract?.effectiveDate}.{" "}
                  {terms.contract?.surrenderDescription}
                </p>
                <p>
                  This remains a gross illustration. Verify current terms and
                  fees against the source.
                </p>
                <p>
                  <a
                    href={terms.contract?.prospectusUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open contract or rate sheet
                  </a>
                </p>
              </details>
            )}
            {takeaway && <ContextualTerms terms={terms} />}
            <TermReturns
              months={terms.creditingPeriodMonths}
              index={outcome.indexReturn}
              credited={outcome.rilaReturn}
            />
          </div>
        )}
      </aside>
      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </div>
    </section>
  );
}
