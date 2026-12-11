import { annualizeReturn } from "@/lib/calculations/decisionSupport";
import { pct } from "@/lib/formatters";
import { termLength } from "./TermsSummary";

export function TermReturns({
  months,
  index,
  credited,
  label = "RILA",
  second,
}: {
  months: number;
  index: number;
  credited: number;
  label?: string;
  second?: { label: string; rate: number };
}) {
  if (months === 12) return null;
  return (
    <details className="reading-details">
      <summary>Cumulative and annualized returns</summary>
      <p>
        The cumulative result covers {termLength(months)}. The annualized result
        is an equivalent compounded yearly rate. Credits are applied according
        to the contract’s term.
      </p>
      <dl className="definition-list">
        <div>
          <dt>Index</dt>
          <dd>
            {pct(index)} cumulative · {pct(annualizeReturn(index, months))}{" "}
            annualized
          </dd>
        </div>
        <div>
          <dt>{label}</dt>
          <dd>
            {pct(credited)} cumulative ·{" "}
            {pct(annualizeReturn(credited, months))} annualized
          </dd>
        </div>
        {second && (
          <div>
            <dt>{second.label}</dt>
            <dd>
              {pct(second.rate)} cumulative ·{" "}
              {pct(annualizeReturn(second.rate, months))} annualized
            </dd>
          </div>
        )}
      </dl>
    </details>
  );
}
