import { ChevronDown } from "lucide-react";
import { pct } from "@/lib/formatters";
import type { RilaProductTerms } from "@/types/product";
import { StrategyChoice } from "./AdvisorSettings";
import { termLength } from "./TermsSummary";

function RateChoice({ label, rate, choices, onChange }: {
  label: string;
  rate: number;
  choices: number[];
  onChange: (value: number) => void;
}) {
  const values = Array.from(new Set([...choices, rate])).sort((a, b) => a - b);
  return (
    <label className="rate-choice">
      {label}
      <select aria-label={`Quick change ${label.toLowerCase()}`} value={rate}
        onChange={(event) => onChange(Number(event.target.value))}>
        {values.map(value => <option key={value} value={value}>{pct(value)}</option>)}
      </select>
      <ChevronDown size={15} aria-hidden="true" />
    </label>
  );
}

export function QuickTerms({ terms, onChange }: {
  terms: RilaProductTerms;
  onChange: (terms: RilaProductTerms) => void;
}) {
  const { protection, upside } = terms;
  return (
    <div className="quick-terms" role="group" aria-label="Strategy terms">
      <StrategyChoice quick terms={terms} onChange={onChange} />
      {protection.kind === "indexProtection" ? <span>No negative index credit</span> : (
        <RateChoice label={protection.kind === "buffer" ? "Buffer" : "Loss floor"}
          choices={[0, .05, .1, .15, .2, .25, .3]} rate={Math.abs(protection.rate)}
          onChange={rate => onChange({ ...terms, protection: protection.kind === "buffer"
            ? { kind: "buffer", rate } : { kind: "floor", rate: -rate } })} />
      )}
      {(upside.kind === "cap" || upside.kind === "dualDirection") && (
        <RateChoice label="Cap" rate={upside.cap} choices={[.05, .08, .1, .12, .15, .2, .25, .3]}
          onChange={cap => onChange({ ...terms, upside: { ...upside, cap } })} />
      )}
      {upside.kind === "trigger" ? (
        <>
          <RateChoice label="Trigger" rate={upside.rate} choices={[.04, .06, .08, .1, .12]}
            onChange={rate => onChange({ ...terms, upside: { ...upside, rate } })} />
          {upside.condition === "nonNegative" && <span>Flat or higher</span>}
        </>
      ) : (
        <RateChoice label="Participation" rate={upside.participationRate} choices={[.5, .75, .8, 1, 1.25, 1.5, 2]}
          onChange={participationRate => onChange({ ...terms, upside: { ...upside, participationRate } })} />
      )}
      <span>{termLength(terms.creditingPeriodMonths)}{terms.creditingPeriodMonths !== 12 && " · cumulative"}</span>
    </div>
  );
}
