const returnScales = [
  { extent: 0.3, intervals: 3 },
  { extent: 0.6, intervals: 3 },
  { extent: 1, intervals: 4 },
  { extent: 1.5, intervals: 3 },
  { extent: 2, intervals: 4 },
  { extent: 3, intervals: 3 },
  { extent: 5, intervals: 4 },
  { extent: 10, intervals: 4 },
];

export const focusExtent = returnScales[0].extent;

/** Both series use a single symmetric scale. Expand by defined steps and
 * retain the expanded extent while the user moves the market. */
export function returnChartScale(rates: number[], minimumExtent = focusExtent) {
  const required = Math.max(minimumExtent, ...rates.map(Math.abs));
  const { extent, intervals } = returnScales.find(
    (scale) => scale.extent >= required,
  ) ?? { extent: Math.ceil(required / 5) * 5, intervals: 4 };
  const ticks = Array.from(
    { length: intervals * 2 + 1 },
    (_, index) => ((intervals - index) * extent) / intervals,
  );
  return { extent, ticks };
}
