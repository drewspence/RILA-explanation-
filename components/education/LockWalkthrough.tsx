"use client";

import { useState } from "react";

const steps = [
  {
    label: "Start",
    title: "Start at 100.",
    copy: "At term end, the buffer covers the first 10% down. The cap limits gains to 15%.",
  },
  {
    label: "Lock",
    title: "Lock at 110.",
    copy: "The index rises to 110. Locking the strategy’s value pauses both gains and losses.",
  },
  {
    label: "Get back in",
    title: "Both lines move up.",
    copy: "The new term starts at 110. The buffer reaches 10% below 110. The cap sits 15% above it.",
  },
];

// Fixed index levels for a 100% participation example, independent of contract balances.
const boundaries = [
  { name: "15% cap", start: 115, reset: 126.5 },
  { name: "Start", start: 100, reset: 110 },
  { name: "10% buffer", start: 90, reset: 99 },
];

export function LockWalkthrough({ standalone = false }: { standalone?: boolean }) {
  const [step, setStep] = useState(0);
  const reset = step === 2;
  const walkthrough = (
    <>
      <div className="lock-layout">
        <div className="lock-figure">
          <p>Hypothetical index levels · 100% participation</p>
          <div className="lock-track" data-step={step} role="img" aria-label={(step > 0 ? "Index rises to 110. " : "") + boundaries.map(({ name, start, reset: next }) =>
            `${name} ${start}${reset ? " moves to " + next : ""}`).join(". ")}>
            {boundaries.map(({ name, start, reset: next }) => (
              <div className="lock-line" key={name}>
                <span style={{ bottom: (start - 80) * 100 / 55 + "%" }}>{name} <b>{start}</b></span>
                {reset && <span style={{ bottom: (next - 80) * 100 / 55 + "%" }}>{name}<b>{next}</b></span>}
              </div>
            ))}
            <svg viewBox="0 0 100 55" preserveAspectRatio="none" aria-hidden="true">
              {reset && boundaries.map(({ start, reset: next }) => (
                <line key={start} x1="44" x2="56" y1={135 - start} y2={135 - next}
                  stroke="#647688" strokeDasharray="4 3" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              ))}
              {step > 0 && <polyline points="0,35 8,33 15,34 25,29 32,30 44,25 56,25"
                stroke="#12283f" strokeWidth="3" fill="none" vectorEffect="non-scaling-stroke" />}
            </svg>
            {step === 1 && <strong className="lock-point">Lock at 110</strong>}
          </div>
          <div className="lock-band"><span>Original term</span><span>{reset ? "New term" : step === 1 ? "Locked" : "Before a lock"}</span></div>
        </div>
        <div className="lock-story">
          <div className="lock-choices" role="group" aria-label="Lock and get back in">
            {steps.map(({ label }, i) => (
              <button type="button" key={label} aria-pressed={step === i} onClick={() => setStep(i)}>
                {i + 1}. {label}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <h2>{steps[step].title}</h2>
            <p>{steps[step].copy}</p>
            {reset && <p className="lock-example">You bear losses beyond the new buffer.</p>}
          </div>
        </div>
      </div>
      <p>Assumes immediate re-entry on the same terms. Availability and terms vary. Locking can secure a loss.</p>
    </>
  );
  if (standalone) return <section className="feature-panel lock-demo lock-page">{walkthrough}</section>;
  return (
    <details className="reading-details lock-demo" onToggle={(event) => {
      if (event.currentTarget.open) event.currentTarget.scrollIntoView({ block: "start" });
    }}>
      <summary>Lock &amp; get back in</summary>
      {walkthrough}
    </details>
  );
}
