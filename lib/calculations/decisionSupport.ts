import {
  calculateDollarReturn,
  calculateEducationalOutcome,
} from "./education";
import type { RilaProductTerms } from "@/types/product";

export const marketDomain = { min: -1, max: 1 };

export function annualizeReturn(cumulativeReturn: number, months: number) {
  if (
    !Number.isFinite(cumulativeReturn) ||
    cumulativeReturn < -1 ||
    !Number.isInteger(months) ||
    months < 1 ||
    months > 120
  ) {
    throw new RangeError(
      "Use a cumulative return of at least −100% and a term of 1–120 months.",
    );
  }
  return Math.expm1((Math.log1p(cumulativeReturn) * 12) / months);
}

export function calculatePortfolio(
  terms: RilaProductTerms,
  marketReturn: number,
  portfolioValue: number,
  rilaWeight: number,
) {
  if (!Number.isFinite(rilaWeight) || rilaWeight < 0 || rilaWeight > 1) {
    throw new RangeError("RILA allocation must be between 0% and 100%.");
  }
  const reference = calculateDollarReturn(portfolioValue, marketReturn);
  const indexWeight = 1 - rilaWeight;
  const indexStart = portfolioValue * indexWeight;
  const rilaStart = portfolioValue * rilaWeight;
  const index = calculateDollarReturn(indexStart, marketReturn);
  const rila = calculateEducationalOutcome(terms, marketReturn, rilaStart);
  const portfolioReturn =
    indexWeight * marketReturn + rilaWeight * rila.rilaReturn;
  const endingValue = index.endingValue + rila.rilaEndingValue;
  const differenceInReturn = rilaWeight * (rila.rilaReturn - marketReturn);
  return {
    reference,
    portfolioReturn,
    endingValue,
    differenceInReturn,
    differenceInDollars: portfolioValue * differenceInReturn,
    lossMitigated: rila.absorbedDollars,
    upsideForgone:
      rilaStart *
      Math.max(0, Math.max(0, marketReturn) - Math.max(0, rila.rilaReturn)),
    index: {
      ...index,
      start: indexStart,
      weight: indexWeight,
      return: marketReturn,
      contribution: indexWeight * marketReturn,
    },
    rila: {
      start: rilaStart,
      weight: rilaWeight,
      return: rila.rilaReturn,
      endingValue: rila.rilaEndingValue,
      dollarChange: rila.rilaDollarChange,
      contribution: rilaWeight * rila.rilaReturn,
    },
  };
}

type Segment = { from: number; to: number; start: number; end: number };
type Boundary = { at: number; label: string };
type Leader = "A" | "B" | "Equal";
type Region = { from: number; to: number; leader: Leader };

function boundaries(terms: RilaProductTerms): Boundary[] {
  const { protection, upside } = terms;
  const result: Boundary[] = [{ at: 0, label: "Flat index" }];
  if (protection.kind === "buffer")
    result.push({ at: -protection.rate, label: "Buffer boundary" });
  if (protection.kind === "floor")
    result.push({ at: protection.rate, label: "Loss floor reached" });
  if (upside.kind === "trigger") {
    const at =
      upside.condition === "withinBuffer" && protection.kind === "buffer"
        ? -protection.rate
        : 0;
    result.push({ at, label: "Trigger starts" });
  }
  if ((upside.kind === "cap" || upside.kind === "dualDirection") && upside.participationRate > 0) {
    result.push({
      at: upside.cap / upside.participationRate,
      label: "Cap reached",
    });
  }
  return result;
}

const nearlyEqual = (a: number, b: number) => Math.abs(a - b) < 1e-10;
const leader = (delta: number): Leader =>
  nearlyEqual(delta, 0) ? "Equal" : delta > 0 ? "A" : "B";

/** Payoffs are affine between rule boundaries. Two interior evaluations recover
 * each one-sided limit without joining across an inclusive trigger jump. */
export function comparePayoffs(
  a: RilaProductTerms,
  b: RilaProductTerms,
  min: number,
  max: number,
) {
  if (
    min < -1 ||
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    min >= max
  ) {
    throw new RangeError("Invalid payoff range.");
  }
  const aBoundaries = boundaries(a);
  const bBoundaries = boundaries(b);
  const points = [
    ...new Set([
      min,
      max,
      ...[...aBoundaries, ...bBoundaries]
        .map(({ at }) => at)
        .filter((at) => at > min && at < max)
        .map((at) => at || 0),
    ]),
  ].sort((x, y) => x - y);

  function payoff(terms: RilaProductTerms, marks: Boundary[]) {
    const credit = (rate: number) =>
      calculateEducationalOutcome(terms, rate, 1).rilaReturn;
    const segments: Segment[] = points.slice(1).map((to, i) => {
      const from = points[i];
      const span = (to - from) / 3;
      const first = credit(from + span);
      const second = credit(to - span);
      return { from, to, start: 2 * first - second, end: 2 * second - first };
    });
    const exact = points.map((at) => ({ at, value: credit(at) }));
    return {
      boundaries: marks.filter(({ at }) => at >= min && at <= max),
      segments,
      exact,
    };
  }

  const left = payoff(a, aBoundaries);
  const right = payoff(b, bBoundaries);
  const regions: Region[] = [];
  function addRegion(from: number, to: number, regionLeader: Leader) {
    const previous = regions[regions.length - 1];
    const boundaryIndex = points.indexOf(from);
    const boundaryLeader =
      boundaryIndex < 0
        ? "Equal"
        : leader(
            left.exact[boundaryIndex].value - right.exact[boundaryIndex].value,
          );
    if (previous?.leader === regionLeader && boundaryLeader === regionLeader)
      previous.to = to;
    else regions.push({ from, to, leader: regionLeader });
  }

  left.segments.forEach(({ from, to, start, end }, i) => {
    const startDelta = start - right.segments[i].start;
    const endDelta = end - right.segments[i].end;
    if (
      leader(startDelta) !== "Equal" &&
      leader(endDelta) !== "Equal" &&
      startDelta * endDelta < 0
    ) {
      const cross = from + ((to - from) * startDelta) / (startDelta - endDelta);
      addRegion(from, cross, leader(startDelta));
      addRegion(cross, to, leader(endDelta));
    } else addRegion(from, to, leader((startDelta + endDelta) / 2));
  });

  const crossovers = [...new Set(regions.slice(1).map(({ from }) => from))];
  return { a: left, b: right, regions, crossovers };
}
