import { balanceDollars } from "@/lib/formatters/illustrations";

function axis(values: number[]) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = Math.max(high - low, high * .1, 1);
  const raw = span / 4;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((n) => n * magnitude >= raw) ?? 10) * magnitude;
  const bottom = Math.max(0, Math.floor((low - step * .15) / step) * step);
  const top = Math.ceil((high + step * .15) / step) * step;
  return {
    bottom,
    top,
    ticks: Array.from({ length: Math.round((top - bottom) / step) + 1 }, (_, i) => bottom + step * i),
  };
}

function axisMoney(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2,
  }).format(amount);
}

export function GrowthChart({ index, credited, selectedYear, onSelect }: {
  index: number[];
  credited: number[];
  selectedYear: number;
  onSelect: (year: number) => void;
}) {
  const { bottom, top, ticks } = axis([...index, ...credited]);
  const x = (year: number) => 10 + year / (index.length - 1) * 980;
  const y = (value: number) => 400 * (top - value) / (top - bottom);
  const points = (values: number[]) => values.map((value, i) => `${x(i)},${y(value)}`).join(" ");

  return (
    <figure className="growth-figure" aria-label="Growth of the starting investment">
      <div className="growth-heading">
        <h2>Growth of the starting investment</h2>
        <span>Year {selectedYear} · Index {balanceDollars(index[selectedYear])} · RILA {balanceDollars(credited[selectedYear])}</span>
      </div>
      <div className="growth-graph">
        {ticks.map((tick) => (
          <div aria-hidden="true" className="growth-gridline" key={tick} style={{ top: `${y(tick) / 4}%` }}>
            <span>{axisMoney(tick)}</span>
          </div>
        ))}
        <svg viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true">
          <line className="growth-selected" x1={x(selectedYear)} x2={x(selectedYear)} y1={0} y2={400} />
          <polyline className="growth-index-line" points={points(index)} />
          <polyline className="growth-rila-line" points={points(credited)} />
          {credited.map((value, i) => <circle key={i} className="growth-dot" cx={x(i)} cy={y(value)} r={i === selectedYear ? 6 : 4.5} />)}
        </svg>
      </div>
      <figcaption className="growth-years">
        {index.map((value, i) => (
          <div key={i} style={{ left: `${x(i) / 10}%` }}>
            {i === 0 ? <span>Start</span> : (
              <button type="button" aria-pressed={selectedYear === i} onClick={() => onSelect(i)}
                aria-label={`Select year ${i}. Index ${balanceDollars(value)}, RILA ${balanceDollars(credited[i])}`}>
                <span className="growth-year-word">Year </span>{i}
              </button>
            )}
          </div>
        ))}
        <p className="growth-key">Dots mark annual credits. Lines connect year-end observations.</p>
      </figcaption>
    </figure>
  );
}
