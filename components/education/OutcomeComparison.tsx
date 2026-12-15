import { EducationalOutcome, RilaProductTerms } from "@/types/product";
import { currency, signedPct } from "@/lib/formatters";
import { ReturnBreakdown } from "./BufferVisual";
import { ContextualTerms, TermsSummary } from "./TermsSummary";
export function OutcomeComparison({
  outcome: o,
  investment,
  takeaway,
  terms,
  focus = false,
}: {
  outcome: EducationalOutcome;
  investment: number;
  takeaway?: string;
  terms: RilaProductTerms;
  focus?: boolean;
}) {
  return (
    <section
      className="outcome-comparison"
      aria-label="Compare index and RILA outcomes"
    >
      <div className="comparison-heading">
        <h2>
          {focus ? "How it works" : "At term end"}
        </h2>
        <span>{currency(investment, true)} invested</span>
      </div>
      {(takeaway || focus) && <TermsSummary terms={terms} />}
      {focus ? (
        <div className="focus-explanation">
          <p>{o.explanation}</p>
          {o.indexReturn > 0 && o.indexDollarChange > o.rilaDollarChange && (
            <p>
              <strong>
                {currency(o.indexDollarChange - o.rilaDollarChange, true)}
              </strong>{" "}
              of index gains forgone.
            </p>
          )}
          <p>
            Early withdrawals can reduce your value and incur charges.
          </p>
        </div>
      ) : (
        <div className="outcome-grid">
          {[
            {
              label: "RILA strategy",
              rate: o.rilaReturn,
              ending: o.rilaEndingValue,
              kind: "rila",
            },
            {
              label: "Index reference",
              rate: o.indexReturn,
              ending: o.indexEndingValue,
              kind: "index",
            },
          ].map((item) => (
            <article key={item.kind} className={`outcome-card ${item.kind}`}>
              <div className="outcome-label">
                <span>{item.label}</span>
                <strong
                  className={item.rate < 0 ? "loss-text" : ""}
                  data-testid={
                    item.kind === "rila"
                      ? "live-credited-return"
                      : "live-index-return-value"
                  }
                >
                  {signedPct(item.rate)}
                </strong>
              </div>

              <p
                className={`ending-value ${currency(item.ending, true).length > 10 ? "compact" : ""}`}
                data-testid={
                  item.kind === "rila"
                    ? "live-ending-value"
                    : "index-ending-value"
                }
              >
                {currency(item.ending, true)}
              </p>
            </article>
          ))}
        </div>
      )}
      {!focus && !takeaway && (
        <>
          <ReturnBreakdown outcome={o} terms={terms} />
          <details className="calculation-details">
            <summary>How it works</summary>
            <p className="live-explanation" data-testid="live-scenario-explanation">
              {o.explanation}
            </p>
            <ContextualTerms terms={terms} />
          </details>
        </>
      )}
      {takeaway && (
        <p className="lesson-takeaway">
          {takeaway}
        </p>
      )}
      <p className="comparison-note">
        Excludes dividends, fees, taxes and withdrawals. Early values may differ.
      </p>
    </section>
  );
}
