import { EducationalOutcome, RilaProductTerms } from "@/types/product";
import { currency, signedPct } from "@/lib/formatters";
import { TermsSummary } from "./TermsSummary";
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
  terms?: RilaProductTerms;
  focus?: boolean;
}) {
  return (
    <section
      className="outcome-comparison"
      aria-label="Compare index and RILA outcomes"
    >
      <div className="comparison-heading">
        <h2>
          {focus ? "What shaped the outcome" : "Your end-of-term outcome"}
        </h2>
        <span>{currency(investment, true)} invested</span>
      </div>
      {terms && <TermsSummary terms={terms} />}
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
            Buffers and floors apply to end-of-term credits. Interim values can
            differ, and early withdrawals may incur surrender charges.
            Guarantees depend on the issuer’s claims-paying ability.
          </p>
        </div>
      ) : (
        <div className="outcome-grid">
          {[
            {
              label: "RILA strategy",
              rate: o.rilaReturn,
              ending: o.rilaEndingValue,
              change: o.rilaDollarChange,
              kind: "rila",
            },
            {
              label: "Index reference",
              rate: o.indexReturn,
              ending: o.indexEndingValue,
              change: o.indexDollarChange,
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
              <span className="ending-label">Ending value</span>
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
              <div className="dollar-change">
                <span>
                  {item.change < 0
                    ? "Loss"
                    : item.change > 0
                      ? "Gain"
                      : "Change"}
                </span>
                <strong>{currency(Math.abs(item.change), true)}</strong>
              </div>
            </article>
          ))}
        </div>
      )}
      {takeaway && (
        <p className="lesson-takeaway">
          <strong>Takeaway</strong> {takeaway}
        </p>
      )}
      <p className="comparison-note">
        Hypothetical price returns exclude dividends. Both outcomes exclude
        fees, taxes and withdrawals. Values are rounded to whole dollars.
      </p>
    </section>
  );
}
