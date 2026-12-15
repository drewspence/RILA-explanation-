# RILA Education

A Next.js and TypeScript tool for illustrating registered index-linked annuity crediting rules in client meetings.

- **Explore** opens with a 10% buffer, 15% cap and −18% index scenario. Change the market or run a stress test.
- **Compare** shows two independently editable strategies and a matched index price-return reference. Expand the payoff chart to see boundaries and changes in relative performance.
- **Portfolio** models a weighted allocation over one crediting period against a 100% index reference.
- **Timing & liquidity** shows when crediting happens and which values require a contract-specific calculation.
- **Presentation view** walks through seven interactive lessons. Advisor edits made in a lesson stay in the presentation. Advisor settings can save strategy terms to the current browser.

See [the experience and calculation notes](docs/educational-experience.md) for formulas, portfolio examples and review considerations.

## Run and verify

```bash
npm ci
npm run dev
npm test
npm run validate:strategies
npm run lint
npx tsc --noEmit
npm run build
npx playwright install chromium
npm run qa:e2e
```

Playwright runs Chromium desktop, tablet and mobile projects. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use an installed browser. Set `PLAYWRIGHT_BASE_URL` to test a running deployment. The pull request workflow builds the app and runs Playwright against the production build.

The app illustrates gross, hypothetical index-linked outcomes. Client-facing use calls for firm review of the assumptions, examples and disclosures, including any advisor-entered contract terms.
