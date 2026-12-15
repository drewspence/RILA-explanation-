import { EducationalOutcome, RilaProductTerms } from "@/types/product";
import { currency, pct } from "@/lib/formatters";
import { ReturnComparisonChart } from "@/components/charts/ReturnComparisonChart";

function hasVisibleAdjustment(rate: number, amount: number) {
  return rate > 0 && (pct(rate) !== "0%" || currency(amount, true) !== "$0");
}

export function ReturnBreakdown({
  outcome: o,
  terms,
}: {
  outcome: EducationalOutcome;
  terms: RilaProductTerms;
}) {
  const down = o.indexReturn < 0;
  const participation = o.participationAdjustmentRate;
  const investment = o.indexEndingValue - o.indexDollarChange;
  const participationDollars = investment * Math.abs(participation);
  const buffer = terms.protection.kind === "buffer";
  const rows = down
    ? [
        ...(hasVisibleAdjustment(o.absorbedRate, o.absorbedDollars)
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
            ]
          : []),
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
                label: terms.upside.kind === "dualDirection" ? "Decline turned into gain" : "Trigger credit earned",
                rate: o.rilaReturn,
                amount: o.rilaDollarChange,
                id: terms.upside.kind === "dualDirection" ? "direction-credit" : "trigger-credit",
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
        ...(hasVisibleAdjustment(Math.abs(participation), participationDollars)
          ? [
              {
                label:
                  participation < 0
                    ? "Participation reduction"
                    : "Participation uplift",
                rate: Math.abs(participation),
                amount: participationDollars,
                id: "participation-adjustment",
                tone: "neutral-key",
              },
            ]
          : []),
        ...(hasVisibleAdjustment(o.capReductionRate, o.capReductionDollars)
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
  );
}

export function BufferVisual({ outcome, terms }: {
  outcome: EducationalOutcome;
  terms: RilaProductTerms;
}) {
  return (
    <section className="buffer-visual" data-testid="payoff-chart" aria-label="Visual return breakdown">
      <ReturnComparisonChart outcome={outcome} terms={terms} />
      <ReturnBreakdown outcome={outcome} terms={terms} />
      <p className="live-explanation">{outcome.explanation}</p>
    </section>
  );
}
