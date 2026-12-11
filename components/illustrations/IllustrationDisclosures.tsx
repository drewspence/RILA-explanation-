export function IllustrationDisclosures({ renewal = false }: { renewal?: boolean }) {
  return (
    <p className="illustration-footnote">
      Hypothetical index price returns exclude dividends. Results exclude fees,
      taxes, withdrawals, transfers and rebalancing. A RILA can lose money and
      can give up part of an index gain. Interim or surrender values can differ
      from end-of-term illustrations. Early withdrawals may incur charges.
      Guarantees depend on the issuer’s claims-paying ability. Allocating within
      one contract does not diversify issuer risk.
      {renewal && " Future crediting terms can change at renewal. The terms shown are assumptions."}
    </p>
  );
}
