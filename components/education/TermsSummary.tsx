import type { RilaProductTerms } from "@/types/product";
import { pct } from "@/lib/formatters";

export function protectionLabel(terms: RilaProductTerms) {
  const { protection } = terms;
  if (protection.kind === "indexProtection") return "No negative index credit";
  return `${pct(Math.abs(protection.rate))} ${protection.kind === "floor" ? "loss floor" : "buffer"}`;
}

export function termLength(months: number) {
  return months === 12
    ? "1 year"
    : months % 12 === 0
      ? `${months / 12} years`
      : `${months} months`;
}

export function upsideLabel(terms: RilaProductTerms) {
  const { upside } = terms;
  if (upside.kind === "dualDirection")
    return `Dual Direction · ${pct(upside.cap)} upside cap${upside.participationRate === 1 ? "" : " · " + pct(upside.participationRate) + " participation"}`;
  if (upside.kind === "trigger" && upside.condition === "withinBuffer")
    return `Dual Precision · ${pct(upside.rate)} fixed credit`;
  if (upside.kind === "trigger") return `${pct(upside.rate)} trigger`;
  if (upside.kind === "participation")
    return `${pct(upside.participationRate)} participation`;
  return `${pct(upside.cap)} cap · ${pct(upside.participationRate)} participation`;
}

export function TermsSummary({ terms }: { terms: RilaProductTerms }) {
  return (
    <div className="terms-summary" aria-label="Hypothetical strategy terms">
      <span>{protectionLabel(terms)}</span>
      <span>{upsideLabel(terms)}</span>
      <span>{termLength(terms.creditingPeriodMonths)} · cumulative</span>
    </div>
  );
}

export function ContextualTerms({ terms }: { terms: RilaProductTerms }) {
  const { protection, upside } = terms;
  return (
    <details className="reading-details">
      <summary>How these terms work</summary>
      <dl className="definition-list">
        {protection.kind === "buffer" && (
          <div>
            <dt>Buffer</dt>
            <dd>
              Absorbs the first {pct(protection.rate)} of index loss at the end
              of the term. You bear any loss beyond that amount.
            </dd>
          </div>
        )}
        {upside.kind === "dualDirection" && (
          <div>
            <dt>Dual Direction</dt>
            <dd>A decline up to and including the buffer becomes an equal gain. Beyond it, that gain disappears and you lose the excess. A flat index earns zero.</dd>
          </div>
        )}
        {protection.kind === "floor" && (
          <div>
            <dt>Floor</dt>
            <dd>
              You bear the initial decline. The loss floor limits the
              index-linked loss to {pct(-protection.rate)} at the end of the
              term.
            </dd>
          </div>
        )}
        {protection.kind === "indexProtection" && (
          <div>
            <dt>Downside rule</dt>
            <dd>
              This illustration applies 0% index credit for a decline. Charges,
              withdrawals and insurer risk can still affect value.
            </dd>
          </div>
        )}
        {(upside.kind === "cap" || upside.kind === "dualDirection") && (
          <div>
            <dt>Cap</dt>
            <dd>
              The most a positive index return can contribute after participation,
              over the entire term.
            </dd>
          </div>
        )}
        {upside.kind !== "trigger" && (
          <div>
            <dt>Participation rate</dt>
            <dd>
              The percentage of a positive index return used in the calculation
              before any cap. It can be above or below 100%.
            </dd>
          </div>
        )}
        {upside.kind === "trigger" && (
          <div>
            <dt>Trigger rate</dt>
            <dd>
              A fixed credit when the index finishes{" "}
              {upside.condition === "withinBuffer"
                ? "at or above the buffer boundary"
                : "flat or higher"}
              . The downside rule applies to declines below that threshold.
            </dd>
          </div>
        )}
        <div>
          <dt>Index price return</dt>
          <dd>
            The change in the index level over the term. Total return also
            reflects reinvested dividends. The index is a reference and cannot
            be bought directly.
          </dd>
        </div>
      </dl>
    </details>
  );
}
