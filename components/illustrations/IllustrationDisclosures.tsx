export function IllustrationDisclosures({ renewal = false }: { renewal?: boolean }) {
  return (
    <p className="illustration-footnote">
      Excludes dividends, fees, taxes, withdrawals and rebalancing. Early withdrawals may incur charges. Issuer risk applies.
      {renewal && " Renewal terms may vary."}
    </p>
  );
}
