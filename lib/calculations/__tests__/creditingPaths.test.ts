import { describe, expect, it } from "vitest";
import {
  modelCreditingPath,
  modelStrategyAllocation,
  type AllocationSlice,
} from "../creditingPaths";
import { balanceDifferenceDollars, balanceDollars } from "../../formatters/illustrations";
import {
  annualAllocationExample,
  annualExample,
  marketCycles,
  mixedAllocationExample,
  modelIndices,
  sixYearExample,
} from "../../scenarioPresets/marketCycles";

const example = marketCycles[0].rates;

describe("crediting paths", () => {
  it("reproduces the requested six-year outcomes without interim point-to-point values", () => {
    const annual = modelCreditingPath(example, 100000, annualExample);
    const six = modelCreditingPath(example, 100000, sixYearExample);
    expect(balanceDollars(annual.indexValues[6])).toBe("$92,901.60");
    expect(balanceDollars(annual.endingValue!)).toBe("$124,381.13");
    expect(balanceDifferenceDollars(annual.endingValue!, annual.indexValues[6])).toBe("+$31,479.53");
    expect(six.endingValue).toBe(100000);
    expect(annual.events.map(({ outcome }) => outcome.rilaReturn)).toEqual([-.10, .15, -.05, .15, 0, .10]);
    expect(six.events).toHaveLength(1);
    expect(six.events[0]).toMatchObject({ startYear: 1, endYear: 6 });
    expect(six.events[0].outcome.indexReturn).toBeCloseTo(-.070984);
  });

  it("shows the index outperforming in a bull path and applies the cumulative cap only at maturity", () => {
    const bull = marketCycles[4].rates;
    const annual = modelCreditingPath(bull, 100000, annualExample);
    const six = modelCreditingPath(bull, 100000, sixYearExample);
    expect(annual.indexValues[6]).toBeGreaterThan(annual.endingValue!);
    expect(six.endingValue).toBe(160000);
    expect(six.events[0].outcome.capReductionRate).toBeGreaterThan(0);
  });

  it("uses an override for its named period and returns to the starting terms afterward", () => {
    const result = modelCreditingPath([.20, .20, .20], 100000, annualExample, {
      2: { ...annualExample, upside: { kind: "cap", cap: .05, participationRate: .5 } },
    });
    expect(result.events.map(({ outcome }) => outcome.rilaReturn)).toEqual([.15, .05, .15]);
    expect(result.endingValue).toBeCloseTo(138862.5);
  });

  it("applies different terms to successive three-year periods at their respective maturities", () => {
    const terms = { ...sixYearExample, creditingPeriodMonths: 36 };
    const result = modelCreditingPath([.2, .2, .2, .2, .2, .2], 100000, terms, {
      4: { ...terms, upside: { kind: "cap", cap: .20, participationRate: 1 } },
    });
    expect(result.events.map(({ startYear, endYear, outcome }) => [startYear, endYear, outcome.rilaReturn]))
      .toEqual([[1, 3, .6], [4, 6, .2]]);
    expect(result.endingValue).toBe(192000);
  });

  it("uses cumulative index movement, including when a trigger boundary is reached", () => {
    const trigger = annualAllocationExample[1].terms;
    const result = modelCreditingPath([-.10, 0], 100000, { ...trigger, creditingPeriodMonths: 24 });
    expect(result.events[0].outcome.indexReturn).toBe(-.10);
    expect(result.endingValue).toBe(108000);
  });

  it("reports a two-year crediting event and no ending value after three years", () => {
    const partial = modelCreditingPath(example.slice(0, 3), 100000, { ...annualExample, creditingPeriodMonths: 24 });
    expect(partial.events.map(({ endYear }) => endYear)).toEqual([2]);
    expect(partial.pendingYears).toBe(1);
    expect(partial.endingValue).toBeNull();
  });
});

describe("strategy allocations", () => {
  it("values each index separately and compares with the original weighted price-return reference", () => {
    const slices: AllocationSlice[] = [
      { ...annualAllocationExample[0], weight: .4 },
      { ...annualAllocationExample[2], weight: .6, terms: { ...annualAllocationExample[2].terms, index: modelIndices[1] } },
    ];
    const result = modelStrategyAllocation(250000, slices, (index) => [index === "sp500" ? -.18 : .30]);
    expect(result.endingValue).toBe(254000);
    expect(result.indexEndingValue).toBe(277000);
    expect(result.allocations.map(({ contribution }) => contribution)).toEqual([-.032, .048]);
  });

  it("adds annual, trigger and six-year contributions only at a consistent maturity", () => {
    const result = modelStrategyAllocation(100000, mixedAllocationExample, () => example);
    expect(result.indexEndingValue).toBeCloseTo(92901.60);
    expect(result.endingValue).toBeCloseTo(result.allocations.reduce((sum, { endingValue }) => sum + endingValue!, 0));
    expect(result.endingValue).toBeCloseTo(113016.811216);
    expect(result.allocations[2].events.map(({ endYear }) => endYear)).toEqual([6]);
    const partial = modelStrategyAllocation(100000, mixedAllocationExample, () => example.slice(0, 5));
    expect(partial.allMatured).toBe(false);
    expect(partial.endingValue).toBeNull();
    expect(partial.allocations[2].contribution).toBeNull();
    expect(partial.allocations[2].events).toEqual([]);
  });

  it("withholds combined outcomes for underfunded or overfunded allocations", () => {
    for (const weight of [.2, .6]) {
      const result = modelStrategyAllocation(250000, [{ ...annualAllocationExample[0], weight }, ...annualAllocationExample.slice(1)], () => [.1]);
      expect(result.balanced).toBe(false);
      expect(result.endingValue).toBeNull();
      expect(result.indexEndingValue).toBeNull();
    }
  });

  it("withholds combined outcomes if the index paths do not share the same horizon", () => {
    const slices = [
      { ...annualAllocationExample[0], weight: .5 },
      { ...annualAllocationExample[2], weight: .5, terms: { ...annualExample, index: modelIndices[1] } },
    ];
    const result = modelStrategyAllocation(100000, slices, (index) => index === "sp500" ? [.05] : [.05, .05]);
    expect(result.endingValue).toBeNull();
    expect(result.indexEndingValue).toBeNull();
  });
});
