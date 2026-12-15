"use client";

import { useEffect, useState, type FormEvent } from "react";
import { validateProductTerms } from "@/lib/calculations/education";
import type { RilaProductTerms } from "@/types/product";
import { protectionLabel, upsideLabel } from "./TermsSummary";

const storageKey = "sca-rila-term-presets-v1";
type Preset = { id: string; terms: RilaProductTerms };

function validSource(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function readPresets(): Preset[] {
  const parsed: unknown = JSON.parse(
    window.localStorage.getItem(storageKey) ?? "[]",
  );
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((entry): entry is Preset => {
    try {
      if (
        typeof entry?.id !== "string" ||
        typeof entry.terms?.id !== "string" ||
        typeof entry.terms.label !== "string"
      )
        return false;
      const { contract } = entry.terms;
      if (
        contract &&
        [contract.effectiveDate, contract.surrenderDescription].some(
          (value) => value !== undefined && typeof value !== "string",
        )
      )
        return false;
      if (
        !["buffer", "floor", "indexProtection"].includes(
          entry.terms.protection.kind,
        ) ||
        !["cap", "participation", "trigger", "dualDirection"].includes(entry.terms.upside.kind)
      )
        return false;
      if (
        entry.terms.source !== "hypothetical" &&
        !(
          entry.terms.source === "contract" &&
          validSource(entry.terms.contract?.prospectusUrl)
        )
      )
        return false;
      validateProductTerms(entry.terms);
      return true;
    } catch {
      return false;
    }
  });
}

export function TermPresets({
  terms,
  onLoad,
}: {
  terms: RilaProductTerms;
  onLoad: (terms: RilaProductTerms) => void;
}) {
  const [presets, setPresets] = useState<Preset[]>([]);
  const [selection, setSelection] = useState("");
  const [notice, setNotice] = useState("");
  const [manual, setManual] = useState(false);

  useEffect(() => {
    try {
      setPresets(readPresets());
    } catch {
      setNotice("Saved terms are unavailable in this browser.");
    }
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next: RilaProductTerms = {
      ...terms,
      id: "custom",
      label: "Hypothetical saved terms",
      source: "hypothetical",
      carrier: undefined,
      productName: undefined,
      contract: undefined,
    };
    if (manual) {
      const get = (name: string) => String(form.get(name) ?? "").trim();
      const source = get("source");
      const carrier = get("carrier");
      const product = get("product");
      const effectiveDate = get("effective");
      const provisions = get("provisions");
      if (
        !validSource(source) ||
        !carrier ||
        !product ||
        !effectiveDate ||
        !provisions
      ) {
        setNotice(
          "Enter the carrier, product, effective date, an HTTPS or HTTP source, and applicable contract provisions.",
        );
        return;
      }
      next.source = "contract";
      next.label = `${carrier} · ${product}`;
      next.carrier = carrier;
      next.productName = product;
      next.contract = {
        prospectusUrl: source,
        effectiveDate,
        surrenderDescription: provisions,
      };
    }
    try {
      const id = globalThis.crypto.randomUUID();
      const nextPresets = [...readPresets(), { id, terms: next }];
      window.localStorage.setItem(storageKey, JSON.stringify(nextPresets));
      setPresets(nextPresets);
      setSelection(id);
      setNotice("Saved terms on this browser.");
    } catch {
      setNotice("This browser could not save the terms.");
    }
  }

  function recall() {
    const selected = presets.find(({ id }) => id === selection);
    if (!selected) return;
    onLoad(selected.terms);
    setNotice("Loaded saved terms. The investment amount is unchanged.");
  }

  function remove() {
    try {
      const retained = readPresets().filter(({ id }) => id !== selection);
      window.localStorage.setItem(storageKey, JSON.stringify(retained));
      setPresets(retained);
      setSelection("");
      setNotice("Removed saved terms.");
    } catch {
      setNotice("This browser could not remove the saved terms.");
    }
  }

  return (
    <details className="reading-details preset-settings">
      <summary>Save and recall strategy terms</summary>
      <p>
        This browser stores the strategy terms only. Keep client details out of
        contract notes.
      </p>
      <form onSubmit={save}>
        <label className="preset-toggle">
          <input
            type="checkbox"
            checked={manual}
            onChange={(event) => setManual(event.target.checked)}
          />{" "}
          Add a carrier source for the current terms
        </label>
        {manual && (
          <div className="settings-grid manual-source">
            <label className="select-field">
              Carrier
              <input name="carrier" required maxLength={80} />
            </label>
            <label className="select-field">
              Contract or product name
              <input name="product" required maxLength={100} />
            </label>
            <label className="select-field">
              Effective date
              <input name="effective" type="date" required />
            </label>
            <label className="select-field">
              Contract or rate-sheet URL
              <input name="source" type="url" required maxLength={500} />
            </label>
            <label className="select-field contract-notes">
              Applicable provisions
              <textarea
                name="provisions"
                required
                maxLength={450}
                placeholder="Strategy, fee, surrender and interim value provisions"
              />
            </label>
          </div>
        )}
        <button type="submit" className="secondary-button">
          Save current terms
        </button>
      </form>
      {presets.length > 0 && (
        <div className="preset-recall">
          <label className="select-field">
            Saved terms
            <select
              aria-label="Saved terms"
              value={selection}
              onChange={(event) => setSelection(event.target.value)}
            >
              <option value="">Choose saved terms</option>
              {presets.map(({ id, terms: saved }) => (
                <option key={id} value={id}>
                  {saved.source === "contract"
                    ? `${saved.label} (${saved.contract?.effectiveDate})`
                    : `${protectionLabel(saved)} · ${upsideLabel(saved)}`}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="secondary-button"
            disabled={!selection}
            onClick={recall}
          >
            Load terms
          </button>
          <button
            type="button"
            className="quiet-button"
            disabled={!selection}
            onClick={remove}
          >
            Remove
          </button>
        </div>
      )}
      {notice && (
        <p className="preset-notice" aria-live="polite">
          {notice}
        </p>
      )}
    </details>
  );
}
