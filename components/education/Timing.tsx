"use client";
import { LockWalkthrough } from "./LockWalkthrough";

import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  CircleHelp,
  Flag,
  RotateCcw,
} from "lucide-react";
import { annualizeReturn } from "@/lib/calculations/decisionSupport";
import { currency, signedPct } from "@/lib/formatters";
import type { EducationalOutcome, RilaProductTerms } from "@/types/product";
import { termLength } from "./TermsSummary";

const stages = [
  {
    label: "Start of term",
    icon: Flag,
    title: "The terms are set for this period.",
    copy: "Your starting index level sets the reference point for this term.",
  },
  {
    label: "During the term",
    icon: CircleHelp,
    title: "An early exit uses different rules.",
    copy: "The insurer sets the interim value. You could lose money even if the index decline is within the buffer.",
  },
  {
    label: "End of term",
    icon: CalendarDays,
    title: "The selected period closes.",
    copy: "The strategy applies its rules to the index change over the full term.",
  },
  {
    label: "At renewal",
    icon: RotateCcw,
    title: "A new term can have different rules.",
    copy: "A new term starts with a new index level. Caps, buffers and participation rates can change.",
  },
];

export function Timing({
  terms,
  outcome,
  initialStage = 0,
}: {
  terms: RilaProductTerms;
  outcome: EducationalOutcome;
  initialStage?: number;
}) {
  const [selected, setSelected] = useState(initialStage);
  const stage = stages[selected];
  return (
    <section
      className="feature-panel timing-panel"
      aria-label="Crediting and liquidity timeline"
    >
      <div
        className="timeline-controls"
        role="group"
        aria-label="Select a stage of the crediting period"
      >
        {stages.map(({ label, icon: Icon }, index) => (
          <button
            key={label}
            type="button"
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
          >
            <span>
              <Icon size={20} aria-hidden="true" />
            </span>
            {label}
          </button>
        ))}
      </div>
      <div className="timeline-reading" aria-live="polite">
        <div>
          <p className="eyebrow">
            {stage.label} · {termLength(terms.creditingPeriodMonths)}{" "}
            illustration
          </p>
          <h2>{stage.title}</h2>
          <p>{stage.copy}</p>
        </div>
        <aside>
          {selected === 0 && (
            <>
              <span>Before the index moves</span>
              <strong>Starting level</strong>
              <p>
                Any buffer or floor in this illustration applies to the
                end-of-term index-linked credit.
              </p>
            </>
          )}
          {selected === 1 && (
            <>
              <span>Early withdrawal value</span>
              <strong>Contract-specific calculation required</strong>
              <p>
                Check the insurer’s current interim value, any withdrawal
                limits, and any surrender charge before taking money out.
              </p>
            </>
          )}
          {selected === 2 && (
            <>
              <span>Illustrated end-of-term value</span>
              <strong>{currency(outcome.rilaEndingValue, true)}</strong>
              <p>
                {signedPct(outcome.indexReturn)} index price return{" "}
                <ArrowRight size={15} aria-hidden="true" />{" "}
                {signedPct(outcome.rilaReturn)} credited, cumulative
              </p>
              {terms.creditingPeriodMonths !== 12 && (
                <p>
                  {signedPct(
                    annualizeReturn(
                      outcome.rilaReturn,
                      terms.creditingPeriodMonths,
                    ),
                  )}{" "}
                  equivalent annualized rate
                </p>
              )}
            </>
          )}
          {selected === 3 && (
            <>
              <span>Next period</span>
              <strong>Terms may change</strong>
              <p>
                Check the renewal notice and the contract’s rules for changing
                or reallocating strategy segments.
              </p>
            </>
          )}
        </aside>
      </div>
      <div className="timing-notes">
        <LockWalkthrough />
        <details className="reading-details">
          <summary>
            Could a surrender charge still apply after a term ends?
          </summary>
          <p>
            Yes. A surrender period is the time during which the contract may
            charge for taking money out. It can span several crediting periods.
            Amounts and any exceptions depend on the contract. Taxes or tax
            penalties may also apply.
          </p>
        </details>
        <details className="reading-details">
          <summary>What does a multi-year cap mean?</summary>
          <p>
            A 15% cumulative cap over two years limits the illustrated gain to
            15% for the full two years. That is about{" "}
            {signedPct(annualizeReturn(0.15, 24))} annualized if the cap is
            reached. Annualized simply expresses the equivalent rate of
            compounding.
          </p>
        </details>
        <details className="reading-details">
          <summary>Who stands behind the contract?</summary>
          <p>
            Contract guarantees depend on the issuing insurer’s claims-paying
            ability, meaning its ability to meet the obligations in the
            contract. The insurer’s prospectus and contract describe the rules
            and risks.
          </p>
        </details>
      </div>
    </section>
  );
}
