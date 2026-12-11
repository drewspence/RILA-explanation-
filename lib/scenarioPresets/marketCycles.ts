import type { RilaProductTerms } from "@/types/product";
import type { AllocationSlice } from "@/lib/calculations/creditingPaths";
import { educationalProduct, termsFromStrategy } from "@/lib/products";
import { strategyById } from "@/lib/strategyConfigs";

export const modelIndices = [
  { id: "sp500", label: "S&P 500", returnBasis: "price" },
  { id: "nasdaq100", label: "Nasdaq-100", returnBasis: "price" },
  { id: "russell2000", label: "Russell 2000", returnBasis: "price" },
  { id: "eafe", label: "MSCI EAFE", returnBasis: "price" },
] as const;

export const marketCycles = [
  { name: "Repeated market declines", rates: [-.20, .20, -.15, .15, -.10, .10] },
  { name: "Crash followed by recovery", rates: [-.40, .32, .25, .17, .10, .08] },
  { name: "Prolonged bear market", rates: [-.17, -.12, -.19, -.05, .07, .05] },
  { name: "Volatile sideways market", rates: [.20, -.20, .25, -.18, .10, -.09] },
  { name: "Strong bull market", rates: [.25, .20, .30, .18, .22, .28] },
  { name: "Moderate growth with occasional corrections", rates: [.12, .10, -.12, .13, .09, .11] },
  { name: "Early losses followed by strong gains", rates: [-.22, -.14, .27, .32, .24, .19] },
];

export const annualExample: RilaProductTerms = {
  ...educationalProduct,
  index: modelIndices[0],
};

export const sixYearExample: RilaProductTerms = {
  ...annualExample,
  creditingPeriodMonths: 72,
  protection: { kind: "buffer", rate: .20 },
  upside: { kind: "cap", cap: .60, participationRate: 1 },
};

const trigger: RilaProductTerms = {
  ...termsFromStrategy(strategyById.dualPrecision, {}),
  index: annualExample.index,
  label: "Hypothetical within-buffer trigger",
};

export const annualAllocationExample: AllocationSlice[] = [
  { id: 1, name: "10% buffer strategy", weight: .4, terms: annualExample, renewals: {} },
  { id: 2, name: "Within-buffer trigger", weight: .2, terms: trigger, renewals: {} },
  {
    id: 3, name: "20% buffer strategy", weight: .4, renewals: {},
    terms: { ...annualExample, protection: { kind: "buffer", rate: .20 },
      upside: { kind: "cap", cap: .08, participationRate: 1 } },
  },
];

export const maturityAllocationExample: AllocationSlice[] = [
  { ...annualAllocationExample[0], weight: .5 },
  { id: 2, name: "Six-year buffer strategy", weight: .5, terms: sixYearExample, renewals: {} },
];

export const mixedAllocationExample: AllocationSlice[] = [
  annualAllocationExample[0],
  annualAllocationExample[1],
  { ...maturityAllocationExample[1], id: 3, weight: .4 },
];
