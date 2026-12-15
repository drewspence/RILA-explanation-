import {
  comparePayoffs,
  marketDomain,
} from "@/lib/calculations/decisionSupport";
import { pct } from "@/lib/formatters";
import type { EducationalOutcome } from "@/types/product";

type Profile = ReturnType<typeof comparePayoffs>;

export function PayoffComparison({
  profile,
  market,
  a,
  b,
}: {
  profile: Profile;
  market: number;
  a: EducationalOutcome;
  b: EducationalOutcome;
}) {
  const { min, max } = marketDomain;
  const displayed = [profile.a, profile.b];
  const values = displayed.flatMap(({ exact, segments }) => [
    ...exact.map(({ value }) => value),
    ...segments.flatMap(({ start, end }) => [start, end]),
  ]);
  const extent = Math.max(1, Math.ceil(Math.max(...values) * 2) / 2);
  const x = (rate: number) => 67 + ((rate - min) / (max - min)) * 642;
  const y = (rate: number) => 295 - ((rate - min) / (extent - min)) * 265;
  const ticks = [...new Set([-1, -0.5, 0, 0.5, 1, extent])];
  const colors = ["var(--strategy-a)", "var(--strategy-b)"];
  return (
    <div className="payoff-content">
      <p className="chart-legend">
        <span className="index-legend">Index price return</span>
        <span className="a-legend">Strategy A</span>
        <span className="b-legend">Strategy B</span>
      </p>
      <svg
        className="payoff-svg"
        viewBox="0 0 738 346"
        role="img"
        aria-label={`Payoff curves. At an index return of ${pct(market)}, Strategy A credits ${pct(a.rilaReturn)} and Strategy B credits ${pct(b.rilaReturn)}. Key boundaries and intervals follow.`}
      >
        <text x="67" y="15">
          Cumulative return
        </text>
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              className={tick === 0 ? "payoff-zero" : "payoff-grid"}
              x1={x(min)}
              x2={x(max)}
              y1={y(tick)}
              y2={y(tick)}
            />
            <text textAnchor="end" x="58" y={y(tick) + 4}>
              {pct(tick)}
            </text>
          </g>
        ))}
        {[-1, -0.5, 0, 0.5, 1].map((tick) => (
          <g key={tick}>
            <line
              className={tick === 0 ? "payoff-zero" : "payoff-grid"}
              x1={x(tick)}
              x2={x(tick)}
              y1={y(extent)}
              y2={y(min)}
            />
            <text textAnchor="middle" x={x(tick)} y="314">
              {pct(tick)}
            </text>
          </g>
        ))}
        <text textAnchor="middle" x={x(0)} y="339">
          Index price return
        </text>
        <path
          className="payoff-index"
          d={`M${x(min)} ${y(min)} L${x(max)} ${y(max)}`}
        />
        {profile.crossovers.map((at) => (
          <line
            key={at}
            className="payoff-boundary"
            x1={x(at)}
            x2={x(at)}
            y1={y(extent)}
            y2={y(min)}
          />
        ))}
        <line
          className="payoff-active"
          x1={x(market)}
          x2={x(market)}
          y1={y(extent)}
          y2={y(min)}
        />
        {displayed.map(({ segments, exact }, index) => (
          <g key={index} stroke={colors[index]} fill="none">
            {segments.map(({ from, to, start, end }) => (
              <path
                key={from}
                className={index ? "payoff-strategy dashed" : "payoff-strategy"}
                d={`M${x(from)} ${y(start)} L${x(to)} ${y(end)}`}
              />
            ))}
            {exact.map(({ at, value }, i) => {
              const limits = [segments[i - 1]?.end, segments[i]?.start];
              const openLimit = limits.find(
                (limit) =>
                  limit !== undefined && Math.abs(value - limit) > 1e-8,
              );
              if (openLimit === undefined) return null;
              return (
                <g key={at}>
                  <circle cx={x(at)} cy={y(openLimit)} r="4" fill="white" />
                  <circle cx={x(at)} cy={y(value)} r="4" fill={colors[index]} />
                </g>
              );
            })}
            <circle
              cx={x(market)}
              cy={y(index === 0 ? a.rilaReturn : b.rilaReturn)}
              r={index ? 4 : 7}
              fill={colors[index]}
              stroke="white"
              strokeWidth="2"
            />
          </g>
        ))}
      </svg>
      <div className="payoff-notes">
        {displayed.map(({ boundaries }, index) => (
          <div key={index}>
            <h3>Strategy {index === 0 ? "A" : "B"} boundaries</h3>
            <ul>
              {boundaries
                .filter(({ label }) => label !== "Flat index")
                .map(({ at, label }) => (
                  <li key={label}>
                    <strong>{pct(at)}</strong> {label.toLowerCase()}
                  </li>
                ))}
            </ul>
          </div>
        ))}
        <div>
          <h3>Where results change</h3>
          <p>
            {profile.crossovers.length
              ? profile.crossovers.map((at) => pct(at)).join(" · ")
              : "No change in relative performance within this range."}
          </p>
        </div>
      </div>
    </div>
  );
}
