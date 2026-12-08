"use client";

import { useEffect, useState } from "react";
import { outcomeAccessibleSummary } from "@/lib/calculations/education";
import type { EducationalOutcome, RilaProductTerms } from "@/types/product";
import { BufferVisual } from "./BufferVisual";
import { MarketControl } from "./MarketControl";
import { OutcomeComparison } from "./OutcomeComparison";
import { ContextualTerms, TermsSummary } from "./TermsSummary";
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
        <BufferVisual outcome={outcome} terms={terms} focus={focus} />
      </div>
      <aside className="scenario-outcomes">
        <OutcomeComparison
          focus={focus}
          outcome={outcome}
          investment={investment}
          takeaway={takeaway}
          terms={takeaway || focus ? terms : undefined}
        />
        {!focus && (
          <div className="outcome-notes">
            {!takeaway && <TermsSummary terms={terms} />}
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
            <ContextualTerms terms={terms} />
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
