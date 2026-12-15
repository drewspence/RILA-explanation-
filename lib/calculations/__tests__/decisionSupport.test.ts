import { describe, expect, it } from "vitest";
import { educationalProduct, termsFromStrategy } from "@/lib/products";
import { strategyById } from "@/lib/strategyConfigs";
import {
  annualizeReturn,
  calculatePortfolio,
  comparePayoffs,
} from "../decisionSupport";

describe("portfolio illustrations", () => {
  it.each([
    [-0.25, -0.21, 395000, 20000, 0],
    [0.25, 0.21, 605000, 0, 20000],
    [0, 0, 500000, 0, 0],
  ])(
    "reconciles the $500,000 portfolio at an index return of %s",
    (market, rate, value, mitigated, forgone) => {
      const result = calculatePortfolio(
        educationalProduct,
        market,
        500000,
        0.4,
      );
      expect(result.portfolioReturn).toBeCloseTo(rate);
      expect(result.endingValue).toBeCloseTo(value);
      expect(result.lossMitigated).toBeCloseTo(mitigated);
      expect(result.upsideForgone).toBeCloseTo(forgone);
      expect(result.index.dollarChange + result.rila.dollarChange).toBeCloseTo(
        value - 500000,
      );
      expect(result.index.contribution + result.rila.contribution).toBeCloseTo(
        rate,
      );
    },
  );

  it("handles both allocation endpoints and rejects invalid allocations", () => {
    expect(
      calculatePortfolio(educationalProduct, -1, 100000, 0).endingValue,
    ).toBe(0);
    expect(
      calculatePortfolio(educationalProduct, -1, 100000, 1).endingValue,
    ).toBeCloseTo(10000);
    expect(() =>
      calculatePortfolio(educationalProduct, 0, 100000, 1.01),
    ).toThrow(RangeError);
  });
});

describe("term annualization", () => {
  it("converts 21% cumulative over two years to 10% compounded annualized", () => {
    expect(annualizeReturn(0.21, 24)).toBeCloseTo(0.1);
    expect(annualizeReturn(-1, 36)).toBe(-1);
    expect(annualizeReturn(-0.19, 24)).toBeCloseTo(-0.1);
    expect(() => annualizeReturn(0.15, 0)).toThrow(RangeError);
  });
});

describe("strategy payoff geometry", () => {
  it("exposes buffer boundaries, equal intervals and the crossover at the lower cap", () => {
    const b = {
      ...educationalProduct,
      protection: { kind: "buffer" as const, rate: 0.2 },
      upside: { kind: "cap" as const, cap: 0.08, participationRate: 1 },
    };
    const result = comparePayoffs(educationalProduct, b, -0.5, 0.5);
    expect(result.crossovers.some((x) => Math.abs(x - 0.08) < 1e-9)).toBe(true);
    expect(result.regions).toEqual([
      { from: -0.5, to: -0.1, leader: "B" },
      { from: -0.1, to: 0.08, leader: "Equal" },
      { from: 0.08, to: 0.5, leader: "A" },
    ]);
    expect(result.b.boundaries.map(({ at }) => at)).toContain(-0.2);
  });

  it("preserves inclusive triggers and never interpolates across an index threshold jump", () => {
    const b = termsFromStrategy(strategyById.dualPrecision, {});
    const result = comparePayoffs(educationalProduct, b, -0.5, 0.5);
    expect(
      result.b.segments.find((segment) => segment.to === -0.1)?.end,
    ).toBeCloseTo(0);
    expect(
      result.b.exact.find((point) => point.at === -0.1)?.value,
    ).toBeCloseTo(0.08);
    expect(
      result.b.segments.find((segment) => segment.from === -0.1)?.start,
    ).toBeCloseTo(0.08);
  });
});

describe("payoff and reporting edge cases", () => {
  it("finds a crossover inside a rising market interval", () => {
    const a = termsFromStrategy(strategyById.precision, { triggerRate: 0.075 });
    const b = termsFromStrategy(strategyById.performanceParticipation, {
      participationRate: 1.5,
    });
    const result = comparePayoffs(a, b, -1, 1);
    expect(
      result.crossovers.some((boundary) => Math.abs(boundary - 0.05) < 1e-9),
    ).toBe(true);
    expect(result.regions.at(-1)?.leader).toBe("B");
  });

  it("separates mitigated losses from trigger gains in a decline", () => {
    const terms = termsFromStrategy(strategyById.dualPrecision, {
      triggerRate: 0.08,
    });
    const result = calculatePortfolio(terms, -0.05, 500000, 0.4);
    expect(result.lossMitigated).toBeCloseTo(10000);
    expect(result.differenceInDollars).toBeCloseTo(26000);
    expect(result.rila.dollarChange).toBeCloseTo(16000);
  });

  it("does not show upside forgone when leverage beats the index", () => {
    const terms = termsFromStrategy(strategyById.performanceParticipation, {
      participationRate: 1.5,
    });
    const result = calculatePortfolio(terms, 1, 100000, 0.4);
    expect(result.upsideForgone).toBe(0);
    expect(result.portfolioReturn).toBeCloseTo(1.2);
  });

  it("reports no change in relative credit for identical strategies", () => {
    const profile = comparePayoffs(
      educationalProduct,
      educationalProduct,
      -1,
      1,
    );
    expect(profile.crossovers).toEqual([]);
    expect(profile.regions).toEqual([{ from: -1, to: 1, leader: "Equal" }]);
  });
});
