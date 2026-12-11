import { currency } from ".";

/** Neutralize arithmetic residue at half a cent before currency formatting.
 * Models carry full balances between crediting events. */
function roundBalance(value: number) {
  const cents = Number((Math.abs(value) * 100).toPrecision(15));
  return Math.sign(value) * Math.round(cents) / 100;
}

export function balanceDollars(value: number) {
  return currency(roundBalance(value));
}

export function signedBalanceDollars(value: number) {
  const balance = roundBalance(value) || 0;
  return `${balance > 0 ? "+" : ""}${currency(balance)}`;
}

/** Match the difference a client sees between the two displayed balances. */
export function balanceDifferenceDollars(ending: number, beginning: number) {
  return signedBalanceDollars(roundBalance(ending) - roundBalance(beginning));
}
