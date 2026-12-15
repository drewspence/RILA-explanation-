import type { RilaProductTerms } from "@/types/product";
import { calculateEducationalOutcome } from "./education";

export type RenewalTerms = Record<number, RilaProductTerms>;

export type AllocationSlice = {
  id: number;
  name: string;
  weight: number;
  terms: RilaProductTerms;
  renewals: RenewalTerms;
};

/** The editor uses annual observations and terms in whole years. */
export const creditingYears = [1, 2, 3, 6] as const;

export function modelCreditingPath(
  annualReturns: readonly number[],
  startingValue: number,
  terms: RilaProductTerms,
  renewals: RenewalTerms = {},
) {
  const period = terms.creditingPeriodMonths / 12;
  if (!creditingYears.some((years) => years === period))
    throw new RangeError("Use a supported whole-year crediting period.");
  if (!Number.isFinite(startingValue) || startingValue < 0)
    throw new RangeError("The starting value must be nonnegative and finite.");
  if (!annualReturns.length || annualReturns.length > 12)
    throw new RangeError("Enter between 1 and 12 annual returns.");
  if (annualReturns.some((rate) => !Number.isFinite(rate) || rate < -1 || rate > 1))
    throw new RangeError("Annual index returns must be between −100% and +100%.");

  const indexValues = [startingValue];
  for (const rate of annualReturns)
    indexValues.push(indexValues[indexValues.length - 1] * (1 + rate));

  let balance = startingValue;
  const events = [];
  for (let start = 0; start + period <= annualReturns.length; start += period) {
    const end = start + period;
    const multiplier = annualReturns
      .slice(start, end)
      .reduce((value, rate) => value * (1 + rate), 1);
    // Preserve exact trigger boundaries against floating-point product residue.
    const cumulative = period === 1
      ? annualReturns[start]
      : Math.round((multiplier - 1) * 1e12) / 1e12;
    const activeTerms = renewals[start + 1] ?? terms;
    if (activeTerms.creditingPeriodMonths !== terms.creditingPeriodMonths)
      throw new RangeError("Renewal terms must preserve the crediting period.");
    const outcome = calculateEducationalOutcome(activeTerms, cumulative, balance);
    events.push({ startYear: start + 1, endYear: end, beginningValue: balance, terms: activeTerms, outcome });
    balance = outcome.rilaEndingValue;
  }

  return {
    indexValues,
    events,
    horizon: annualReturns.length,
    endingValue: annualReturns.length % period === 0 ? balance : null,
    pendingYears: annualReturns.length % period,
  };
}

export function modelStrategyAllocation(
  investment: number,
  slices: readonly AllocationSlice[],
  returnsForIndex: (index: string) => readonly number[],
) {
  const allocated = slices.reduce((total, slice) => total + slice.weight, 0);
  const balanced = slices.length > 0 && Math.abs(allocated - 1) < 1e-10;
  const allocations = slices.map((slice) => {
    if (!Number.isFinite(slice.weight) || slice.weight < 0 || slice.weight > 1)
      throw new RangeError("Each allocation must be between 0% and 100%.");
    const invested = investment * slice.weight;
    const path = modelCreditingPath(
      returnsForIndex(slice.terms.index.id),
      invested,
      slice.terms,
      slice.renewals,
    );
    const endingValue = slice.weight === 0 ? 0 : path.endingValue;
    const indexEndingValue = path.indexValues[path.indexValues.length - 1];
    const dollarChange = endingValue === null ? null : endingValue - invested;
    return {
      ...slice, ...path, invested, endingValue, indexEndingValue, dollarChange,
      returnRate: endingValue === null || invested === 0 ? null : endingValue / invested - 1,
      contribution: dollarChange === null || investment === 0 ? null : dollarChange / investment,
    };
  });
  const commonHorizon = allocations.every(({ horizon }) => horizon === allocations[0].horizon);
  const allMatured = commonHorizon && allocations.every(({ endingValue }) => endingValue !== null);
  const endingValue = balanced && allMatured
    ? allocations.reduce((sum, slice) => sum + (slice.endingValue ?? 0), 0)
    : null;
  const indexEndingValue = balanced && commonHorizon
    ? allocations.reduce((sum, slice) => sum + slice.indexEndingValue, 0)
    : null;
  return { allocated, allocations, balanced, allMatured, endingValue, indexEndingValue };
}
