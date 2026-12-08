import { EducationalOutcome, RilaProductTerms } from "@/types/product";
import { currency, pct } from "@/lib/formatters";
import { ReturnComparisonChart } from "@/components/charts/ReturnComparisonChart";

export function BufferVisual({
  outcome: o,
  terms,
  focus = false,
}: {
  outcome: EducationalOutcome;
  terms: RilaProductTerms;
  focus?: boolean;
}) {
  const down = o.indexReturn < 0;
  const participation = o.participationAdjustmentRate;
  const investment = o.indexEndingValue - o.indexDollarChange;
  const buffer = terms.protection.kind === "buffer";
  const rows = down
    ? [
        {
          label: buffer
            ? "Absorbed by buffer"
            : terms.protection.kind === "floor"
              ? "Loss limited by floor"
              : "Index loss offset",
          rate: o.absorbedRate,
          amount: o.absorbedDollars,
          id: "absorbed",
          tone: "absorbed-key",
        },
        {
          label: "Your loss",
          rate: o.investorLossRate,
          amount: o.investorLossDollars,
          id: "investor-loss",
          tone: o.investorLossRate > 0 ? "loss-key" : "neutral-key",
        },
        ...(o.rilaReturn > 0
          ? [
              {
                label: "Trigger credit earned",
                rate: o.rilaReturn,
                amount: o.rilaDollarChange,
                id: "trigger-credit",
                tone: "gain-key",
              },
            ]
          : []),
      ]
    : [
        {
          label:
            terms.upside.kind === "trigger"
              ? "Fixed trigger credit"
              : "Credited return",
          rate: o.rilaReturn,
          amount: o.rilaDollarChange,
          id: "credited",
          tone: "gain-key",
        },
        ...(participation !== 0
          ? [
              {
                label:
                  participation < 0
                    ? "Participation reduction"
                    : "Participation uplift",
                rate: Math.abs(participation),
                amount: investment * Math.abs(participation),
                id: "participation-adjustment",
                tone: "neutral-key",
              },
            ]
          : []),
        ...(terms.upside.kind === "cap"
          ? [
              {
                label: "Above cap · not credited",
                rate: o.capReductionRate,
                amount: o.capReductionDollars,
                id: "cap-reduction",
                tone: "cap-key",
              },
            ]
          : []),
      ];

  return (
    <section
      className="buffer-visual"
      data-testid="payoff-chart"
      aria-label="Visual return breakdown"
    >
      <ReturnComparisonChart outcome={o} terms={terms} />
      {!focus && (
        <>
          <div className="breakdown-grid">
            {rows.map(({ label, rate, amount, id, tone }) => (
              <div className={`breakdown ${tone}`} key={id}>
                <span className="key-label">{label}</span>
                <strong data-testid={`${id}-rate`}>{pct(rate)}</strong>
                <span data-testid={`${id}-dollars`}>
                  {currency(amount, true)}
                </span>
              </div>
            ))}
          </div>
          <p
            className="live-explanation"
            data-testid="live-scenario-explanation"
          >
            {o.explanation}
          </p>
        </>
      )}
    </section>
  );
}
