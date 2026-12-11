import { termsFromStrategy } from "@/lib/products";
import { strategyById, strategyConfigs } from "@/lib/strategyConfigs";
import type { RilaProductTerms } from "@/types/product";
import type { StrategyId } from "@/types/strategy";
import { TermFields } from "./AdvisorSettings";

export function StrategyPicker({
  label,
  terms,
  onChange,
}: {
  label: string;
  terms: RilaProductTerms;
  onChange: (terms: RilaProductTerms) => void;
}) {
  const config = strategyConfigs.find(({ id }) => id === terms.id);
  return (
    <>
      <label className="select-field">
        {label}
        <select
          aria-label={label}
          value={config?.id ?? "custom"}
          onChange={(event) => {
            const selected = strategyById[event.target.value as StrategyId];
            if (selected)
              onChange({
                ...termsFromStrategy(selected, {}),
                index: terms.index,
                creditingPeriodMonths: terms.creditingPeriodMonths,
              });
          }}
        >
          <option value="custom" disabled>
            Custom illustration
          </option>
          {strategyConfigs.map(({ id, label: name }) => (
            <option value={id} key={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <div className="settings-grid strategy-fields">
        <TermFields
          terms={terms}
          onChange={(updated) =>
            onChange({
              ...updated,
              id:
                updated.protection.kind !== terms.protection.kind ||
                updated.upside.kind !== terms.upside.kind ||
                (updated.upside.kind === "trigger" &&
                  terms.upside.kind === "trigger" &&
                  updated.upside.condition !== terms.upside.condition)
                  ? "custom"
                  : updated.id,
            })
          }
        />
      </div>
    </>
  );
}
