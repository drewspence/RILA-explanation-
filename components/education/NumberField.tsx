"use client";
import { useEffect, useId, useRef, useState } from "react";
import { currency } from "@/lib/formatters";

/** Retain invalid edits without committing them to the financial model. */
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 0.01,
  suffix = "%",
  testId,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  testId?: string;
}) {
  const id = useId();
  const money = suffix === "USD";
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState("");
  const lastSubmitted = useRef(value);
  useEffect(() => {
    if (lastSubmitted.current !== value) {
      lastSubmitted.current = value;
      setDraft(null);
      setError("");
    }
  }, [value]);

  const display = money
    ? currency(value, Number.isInteger(value))
    : String(Number(value.toFixed(10)));
  return (
    <div className="number-field">
      <label htmlFor={id}>{label}</label>
      <div className={`number-input ${error ? "invalid" : ""}`}>
        <input
          id={id}
          data-testid={testId}
          type={money ? "text" : "number"}
          inputMode="decimal"
          value={draft ?? display}
          min={min}
          max={max}
          step={step}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          onBlur={() => {
            if (!error) setDraft(null);
          }}
          onChange={(e) => {
            const text = e.target.value;
            setDraft(text);
            const numeric = money
              ? text.trim().replace(/^\$/, "").replaceAll(",", "")
              : text;
            const next = Number(numeric);
            const units = next / step;
            if (
              numeric === "" ||
              (money && !/^-?\d*(\.\d{0,2})?$/.test(numeric)) ||
              !Number.isFinite(next) ||
              next < min ||
              next > max ||
              (!money && Math.abs(units - Math.round(units)) > 1e-8)
            ) {
              setError(
                `Enter ${step === 1 ? "a whole number" : "a value with up to two decimal places"} from ${min} to ${max}. The last valid value is still shown in the results.`,
              );
              return;
            }
            setError("");
            lastSubmitted.current = next;
            onChange(next);
          }}
        />
        {suffix && !money && <span>{suffix}</span>}
      </div>
      {error && (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
