const trimZeros = (value: string) =>
  value.replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");

export const pct = (value: number, digits = 2) => {
  const rounded = (value * 100).toFixed(digits);
  return Number(rounded) === 0 ? "0%" : `${trimZeros(rounded)}%`;
};

export const pctInput = (decimal: number, digits = 2) =>
  trimZeros((decimal * 100).toFixed(digits));

export const uiPercentToDecimal = (percent: number) => percent / 100;

export const decimalToUiPercent = (decimal: number) => decimal * 100;

export const currency = (value: number, roundToDollar = false) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: roundToDollar ? 0 : 2,
    minimumFractionDigits: roundToDollar ? 0 : 2,
  }).format(value);

export const signedPct = (value: number) => {
  const rounded = pct(value);
  const formatted = rounded === "0%" && value !== 0 ? pct(value, 10) : rounded;
  return `${value > 0 && formatted !== "0%" ? "+" : ""}${formatted}`;
};
export const signedCurrency = (value: number) =>
  `${value >= 0.5 ? "+" : ""}${currency(Math.abs(value) < 0.5 ? 0 : value, true)}`;
