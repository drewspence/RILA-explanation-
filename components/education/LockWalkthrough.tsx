"use client";

import { useState } from "react";

const steps = [
  {
    label: "Start",
    title: "Start at 100.",
    copy: "A 10% buffer absorbs a drop from 100 to 90. A 15% cap limits gains to the rise from 100 to 115. Both apply at term end.",
  },
  {
    label: "Lock",
    title: "Pause while the index is at 110.",
    copy: "You lock the strategy’s value. While locked, you sit out further gains and losses. The lock itself doesn’t move the cap or buffer.",
  },
  {
    label: "Get back in",
    title: "Both lines move up.",
    copy: "You start a new term while the index is at 110. With the same percentages, the buffer now reaches down to 99 and the cap moves up to 126.5.",
  },
];

// Fixed index levels for a 100% participation example, independent of contract balances.
const boundaries = [
  { name: "15% cap", start: 115, reset: 126.5 },
  { name: "Start", start: 100, reset: 110 },
  { name: "10% buffer", start: 90, reset: 99 },
];

export function LockWalkthrough() {
  const [step, setStep] = useState(0);
  const reset = step === 2;
  return (
    <details className="reading-details lock-demo" onToggle={(event) => {
      if (event.currentTarget.open) event.currentTarget.scrollIntoView({ block: "start" });
    }}>
      <summary>Lock &amp; get back in <span>See how the cap and buffer can move up</span></summary>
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
            <p className="lock-example">{reset ? "Same percentages. Higher starting point. Losses beyond the new buffer are still possible." : step === 1 ? "Get back in to set a new starting point." : "What if the index rises to 110? Select Lock."}</p>
          </div>
        </div>
      </div>
      <p>Optional feature. This example assumes immediate re-entry on the same terms. Actual terms and timing can change. The buffer applies only at term end. A lock can also lock in a loss.</p>
    </details>
  );
}
