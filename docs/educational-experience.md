# RILA education and illustration notes

## Starting point and audit

The baseline was production revision `0decdc2`, including the shared-zero vertical comparison from PR #15. The existing slider, keyboard-editable market field, proportional bars, buffer stress cases and separate advisor toggle were useful for live teaching. Earlier PRs showed the pitfalls of dense payoff charts and an oversized advisor surface.

The baseline opened at a −18% index return. Its capped and dual-trigger comparison presets both used a 10% buffer, so each showed −8%. Terms copy already existed for the seven strategies, but the live comparison omitted it. The comparison also drew each strategy on a separate vertical extent and connected sampled trigger values across discontinuities. The main engine already separated participation and cap math. Its visual omitted participation when the selected upside included a cap, omitted a credit in the decline breakdown when a trigger paid, and used buffer language for floors. The stress rows used upward arrows regardless of direction. There was a simplified presentation toggle, with no lesson progression or reset.

## Design

The first screen pairs a single market control and a proportional chart with large, aligned outcomes. Loss and protection details live directly below the plot. The top-level illustrations share the advisor's market scenario outside the presentation. Compare uses a matched starting value and period for both alternatives. The portfolio has its own investment amount and strategy terms. The presentation loads each lesson's hypothetical assumptions and leaves the advisor's existing exploration intact on exit.

The type-led approach borrows hierarchy and restraint from Linear, Stripe Sessions and Pitch, and editorial pacing from the HarbourVest and UC Investments annual reports. The local logo is the official wordmark from the SCA website. Baskervville and Source Sans 3 are distributed under their accompanying Open Font Licenses.

## Calculation architecture

- `lib/calculations/education.ts` evaluates the explicit terms in `types/product.ts`. A buffer offsets the first part of a decline. A floor allows the decline through up to the selected loss limit.
- Positive index performance is multiplied by participation before a cap is applied. For example, a 30% index gain at 80% participation produces 24% before a 15% cap. The participation reduction is 6 percentage points and the cap reduction is 9 percentage points.
- The standard trigger activates at a flat or positive index return. The within-buffer variant activates at or above its inclusive buffer threshold. These are different rules available as separate illustrations. A trigger credit earned in a down market is separate from any index loss offset.
- The seven established strategies map to the shared terms engine. The baseline performance-cap illustration uses a 15% cap. Explicit 12% fixtures in generic cap tests and the distinct Guard default exercise other cap values.
- `lib/calculations/decisionSupport.ts` builds comparison intervals using the engine and exact rule boundaries. It renders trigger jumps using separate line segments and open and filled markers. The current outcome is always evaluated directly at the selected index return.
- The portfolio sums the ending value of the two sleeves. Its return is their weighted sum. At a −25% index return, $300,000 of index exposure ends at $225,000 and $200,000 of 10%-buffer RILA exposure ends at $170,000. The resulting $395,000 is $20,000 above the $375,000 index-only reference. At +25% with a 15% cap, the same mix ends at $605,000, $20,000 below the $625,000 index-only reference.
- Annualized rates use the equivalent compounded growth rate. Cumulative returns apply over the full crediting period. The dashboard rounds displayed dollar values to whole dollars while calculations retain precision.

## Assumptions and firm review

Timing illustrates start, interim, end-of-term and renewal rules without estimating interim withdrawals. Actual contract terms are needed to determine interim adjustments, any surrender charge and withdrawal proceeds. The engine illustrates one term and defers multi-term modeling to keep the live discussion focused and avoid implying known future renewal terms.

Dollar amounts are illustrative and gross of fees, taxes, dividends, expenses or withdrawal effects. The benchmark is an index price return. Presets save terms in browser storage and do not save investment amounts, allocations or market scenarios. Carrier entries require manual entry of a source, date and applicable provisions. Contract rates and product availability must be verified against the applicable contract and current materials. Changes to a loaded contract's terms remove the carrier attribution on the edited illustration.

Review client-facing disclosure and sales-use wording with the firm or supervising broker-dealer, including index presentation, risk and upside balance, fees, surrender and interim provisions, insurer claims-paying ability, and any use of advisor-entered carrier terms. The demo is an educational illustration.

[SEC Investor.gov RILA overview](https://www.investor.gov/introduction-investing/investing-basics/glossary/registered-index-linked-annuity-rila) · [SEC indexed annuity bulletin](https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/updated-investor-bulletin-indexed-annuities) · [Spence, Cassidy & Associates](https://www.scaaz.com/)
