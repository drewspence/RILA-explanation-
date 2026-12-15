import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "../helpers/uiAssertions";

test("guide configures every lesson and exits back to the advisor's scenario", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByTestId("market-number").fill("-40");
  await page.getByRole("button", { name: "Presentation view" }).click();
  for (const value of ["$100,000", "$85,000", "$108,000", "$115,000"]) {
    await expect(page.getByTestId("live-ending-value")).toHaveText(value);
    await page.getByRole("button", { name: "Next lesson" }).click();
  }
  await expect(
    page.getByRole("heading", { name: "What if I need my money early?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "During the term" }).click();
  await expect(
    page.getByText("Contract-specific calculation required", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next lesson" }).click();
  await expect(
    page.getByRole("heading", {
      name: "How much protection should I consider?",
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next lesson" }).click();
  await expect(page.getByTestId("portfolio-ending")).toHaveText("$395,000");
  await page.getByRole("button", { name: "Previous lesson" }).click();
  await expect(page.getByTestId("strategy-return-plot")).toBeVisible();
  await page.getByRole("button", { name: "Restart presentation" }).click();
  await expect(page.getByTestId("live-ending-value")).toHaveText("$100,000");
  await page.getByRole("button", { name: "Exit presentation" }).click();
  await expect(page.getByTestId("live-ending-value")).toHaveText("$70,000");
  await expectNoHorizontalOverflow(page);
});

test("comparison explains ties and reveals shared payoff boundaries", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page.getByTestId("chart-compare-index-ending")).toHaveText(
    "$82,000",
  );
  await expect(page.getByTestId("chart-strategy-a-ending")).toHaveText(
    "$92,000",
  );
  await expect(page.getByTestId("chart-strategy-b-ending")).toHaveText(
    "$100,000",
  );
  const plot = page.getByTestId("strategy-return-plot");
  for (const [id, label] of [
    ["strategy-a-downside-boundary", "A · 10% buffer"],
    ["strategy-a-cap-boundary", "A · 15% cap"],
    ["strategy-b-downside-boundary", "B · 20% buffer"],
    ["strategy-b-cap-boundary", "B · 8% cap"],
  ]) {
    const guide = plot.getByTestId(id);
    await expect(guide).toBeVisible();
    await expect(guide).toHaveText(label);
  }
  await expect(plot.getByText("No loss in this scenario")).toBeVisible();
  await expect(page.getByText("Zoomed view (±30%)")).toBeVisible();
  await page.getByRole("button", { name: "Full range" }).click();
  await expect(page.getByText("Scale ±100%", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Focus range" }).click();
  await expect(page.getByTestId("payoff-table")).toBeHidden();
  await page
    .getByText("View detailed values and trade-offs", { exact: true })
    .click();
  await expect(page.getByTestId("payoff-table")).toContainText("$92,000");
  await expect(page.getByTestId("payoff-table")).toContainText("$100,000");
  await page.getByTestId("market-number").fill("0");
  await expect(page.getByTestId("strategy-summary")).toContainText(
    "Same credited return",
  );
  await page
    .getByText("View payoff across market outcomes", { exact: true })
    .click();
  await expect(page.getByRole("img", { name: /Payoff curves/ })).toBeVisible();
  await expect(page.getByText("8% cap reached", { exact: true })).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("portfolio computes both sides of the trade-off and preserves currency inputs", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Portfolio", exact: true }).click();
  await expect(page.getByLabel("Total portfolio value")).toHaveValue(
    "$500,000",
  );
  await page.getByTestId("market-number").fill("-25");
  await expect(page.getByTestId("portfolio-ending")).toHaveText("$395,000");
  await expect(page.getByTestId("portfolio-difference")).toContainText(
    "+$20,000",
  );
  await page.getByTestId("market-number").fill("25");
  await expect(page.getByTestId("portfolio-ending")).toHaveText("$605,000");
  await expect(page.getByTestId("portfolio-difference")).toContainText(
    "-$20,000",
  );
  await page.getByLabel("RILA allocation slider").focus();
  await page.getByLabel("RILA allocation slider").press("End");
  await expect(page.getByTestId("portfolio-ending")).toHaveText("$575,000");
  await expectNoHorizontalOverflow(page);
});

test("separates participation and cap reductions and shows eligible negative trigger gains", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Advisor settings" }).click();
  await page.getByLabel("Participation rate", { exact: true }).fill("50");
  await page.getByTestId("market-number").fill("25");
  await expect(page.getByTestId("live-credited-return")).toHaveText("+12.5%");
  await expect(page.getByTestId("live-ending-value")).toHaveText("$112,500");
  await expect(page.getByTestId("participation-adjustment-rate")).toHaveText(
    "12.5%",
  );
  await expect(page.getByTestId("participation-adjustment-dollars")).toHaveText(
    "$12,500",
  );
  await expect(page.getByTestId("cap-reduction-dollars")).toHaveCount(0);
  await expect(page.getByText("Above cap · not credited", { exact: true })).toHaveCount(0);
  await page.getByLabel("Participation rate", { exact: true }).fill("80");
  await page.getByTestId("market-number").fill("30");
  await expect(page.getByTestId("participation-adjustment-dollars")).toHaveText(
    "$6,000",
  );
  await expect(page.getByTestId("cap-reduction-dollars")).toHaveText("$9,000");
  await expect(page.getByTestId("live-ending-value")).toHaveText("$115,000");
  await page.getByLabel("Upside rule", { exact: true }).selectOption("trigger");
  await page
    .getByLabel("Trigger condition", { exact: true })
    .selectOption("withinBuffer");
  await page.getByTestId("market-number").fill("-10");
  await expect(page.getByTestId("trigger-credit-dollars")).toHaveText("$8,000");
  await expect(page.getByTestId("live-ending-value")).toHaveText("$108,000");
  await page.getByTestId("market-number").fill("-10.01");
  await expect(page.getByTestId("trigger-credit-dollars")).toHaveCount(0);
  await expect(page.getByTestId("live-ending-value")).toHaveText("$99,990");
  await page.getByRole("button", { name: "Reset to defaults" }).click();
  await expect(page.getByTestId("live-ending-value")).toHaveText("$92,000");
});

test("currency, saved terms and annualized outcomes remain consistent after reload", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Advisor settings" }).click();
  await page.getByLabel("Starting investment").fill("$125,000.50");
  await page.getByLabel("Starting investment").blur();
  await expect(page.getByLabel("Starting investment")).toHaveValue(
    "$125,000.50",
  );
  await page.getByLabel("Upside cap", { exact: true }).fill("21");
  await page.getByLabel("Crediting period", { exact: true }).fill("2");
  await page.getByTestId("market-number").fill("30");
  await page
    .getByText("Cumulative and annualized returns", { exact: true })
    .click();
  await expect(
    page.getByText("21% cumulative · 10% annualized", { exact: true }),
  ).toBeVisible();
  await page
    .getByText("Save and recall strategy terms", { exact: true })
    .click();
  await page.getByRole("button", { name: "Save current terms" }).click();
  await expect(page.getByText("Saved terms on this browser.")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Advisor settings" }).click();
  await page
    .getByText("Save and recall strategy terms", { exact: true })
    .click();
  await page
    .getByLabel("Saved terms", { exact: true })
    .selectOption({ index: 1 });
  await page.getByRole("button", { name: "Load terms" }).click();
  await expect(page.getByLabel("Starting investment")).toHaveValue("$100,000");
  await expect(page.getByLabel("Upside cap", { exact: true })).toHaveValue(
    "21",
  );
});

test("presentation fits essential controls and figures into a laptop screen share", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "chromium-desktop",
    "Laptop layout check",
  );
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await page.getByRole("button", { name: "Presentation view" }).click();
  await expect(
    page.getByRole("button", { name: "Next lesson" }),
  ).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId("live-ending-value")).toBeInViewport({
    ratio: 1,
  });
  await expect(page.getByTestId("market-slider")).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId("return-plot")).toBeInViewport({ ratio: 1 });
  expect(
    (await page.getByTestId("return-plot").boundingBox())!.height,
  ).toBeGreaterThanOrEqual(300);
  await expect(page.locator(".terms-summary")).toBeInViewport({ ratio: 1 });
  await expect(
    page.locator(".outcome-comparison .comparison-note"),
  ).toBeInViewport({ ratio: 1 });

  await page.getByRole("button", { name: "Full screen", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Exit full screen" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Exit presentation" }).click();
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === null))
    .toBe(true);
});

test("focused return chart preserves scale and separates labels from mitigated losses", async ({
  page,
}) => {
  await page.goto("/");
  const plot = page.getByTestId("return-plot");
  const market = page.getByTestId("market-number");
  const slider = page.getByTestId("market-slider");
  await expect(plot).toHaveAttribute("data-extent", "0.3");
  await expect(slider).toHaveAttribute("min", "-0.5");
  await expect(slider).toHaveAttribute("max", "0.5");

  for (const [rate, credit, ending] of [
    [-5, 0, "$100,000"],
    [-18, -8, "$92,000"],
    [-25, -15, "$85,000"],
    [-50, -40, "$60,000"],
    [0, 0, "$100,000"],
    [10, 10, "$110,000"],
    [30, 15, "$115,000"],
  ] as const) {
    await market.fill(String(rate));
    await expect(page.getByTestId("live-credit-bar")).toHaveAttribute(
      "data-return",
      String(credit / 100),
    );
    await expect(page.getByTestId("chart-credit-ending")).toHaveText(ending);
    const { axis, bars, hatch, label } = await plot.evaluate((root) => {
      const measure = (name: string) =>
        root.querySelector(`[data-testid="${name}"]`)?.getBoundingClientRect();
      return {
        axis: {
          height: root.getBoundingClientRect().height,
          extent: Number((root as HTMLElement).dataset.extent),
        },
        bars: ["live-index-bar", "live-credit-bar"].map(
          (name) => measure(name)!.height,
        ),
        hatch: measure("segment-absorbed")?.toJSON(),
        label: measure("live-credit-bar-label")!.toJSON(),
      };
    });
    expect(bars[0]).toBeCloseTo(
      (Math.abs(rate / 100) * axis.height) / (2 * axis.extent),
      1,
    );
    expect(bars[1]).toBeCloseTo(
      (Math.abs(credit / 100) * axis.height) / (2 * axis.extent),
      1,
    );
    if (hatch) {
      expect(hatch.height + bars[1]).toBeCloseTo(bars[0], 1);
      expect(label.left).toBeGreaterThan(hatch.right);
    }
  }
  await expect(plot).toHaveAttribute("data-extent", "0.6");
  await page.getByRole("button", { name: "Focus range" }).click();
  await expect(plot).toHaveAttribute("data-extent", "0.3");
  await page.getByRole("button", { name: "Full range" }).click();
  await expect(plot).toHaveAttribute("data-extent", "1");
  await expect(page.getByRole("button", { name: "Focus range" })).toBeFocused();

  await market.fill("-75.5");
  await expect(slider).toHaveValue("-0.755");
  await expect(slider).toHaveAttribute("min", "-1");
  await expect(slider).toHaveAttribute("max", "1");
  await market.fill("-25");
  await expect(slider).toHaveValue("-0.25");
  await expect(slider).toHaveAttribute("min", "-1");
  await page.getByRole("button", { name: "Restore ±50% slider" }).click();
  await expect(slider).toHaveAttribute("min", "-0.5");
  await expect(slider).toHaveValue("-0.25");
  await expect(slider).toBeFocused();
  await expectNoHorizontalOverflow(page);
});

test("meeting controls update the illustration and carry through to settings", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Quick change buffer" }).selectOption({ label: "20%" });
  await expect(page.getByTestId("live-ending-value")).toHaveText("$100,000");
  await expect(page.getByTestId("absorbed-dollars")).toHaveText("$18,000");
  await page.getByRole("button", { name: "+25%", exact: true }).click();
  await page.getByRole("combobox", { name: "Quick change cap" }).selectOption({ label: "8%" });
  await expect(page.getByTestId("live-ending-value")).toHaveText("$108,000");
  await page.getByRole("combobox", { name: "Quick change participation" }).selectOption({ label: "50%" });
  await expect(page.getByTestId("cap-reduction-dollars")).toHaveText("$4,500");
  await page.getByRole("button", { name: "Advisor settings" }).click();
  await expect(page.getByLabel("Participation rate", { exact: true })).toHaveValue("50");
  await page.getByRole("button", { name: "Advisor settings" }).click();
  await page.getByRole("button", { name: "Lock & get back in" }).click();
  await page.getByRole("button", { name: "3. Get back in" }).click();
  await expect(page.getByText("Both lines move up.")).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.getByRole("button", { name: "Explore", exact: true }).click();
  await expect(page.getByTestId("live-ending-value")).toHaveText("$108,000");
});

test("meeting strategies distinguish a fixed credit from a reflected loss", async ({ page }) => {
  await page.goto("/");
  const strategy = page.getByRole("combobox", { name: "Strategy", exact: true });
  const market = page.getByTestId("market-number");
  const ending = page.getByTestId("live-ending-value");
  await strategy.selectOption("dualPrecision");
  for (const r of ["-10", "-5", "0", "25"]) {
    await market.fill(r);
    await expect(ending).toHaveText("$108,000");
  }
  await market.fill("-18");
  await expect(ending).toHaveText("$92,000");
  await strategy.selectOption("dualDirection");
  for (const [r, result] of [["-18", "$92,000"], ["-10", "$110,000"], ["-5", "$105,000"], ["0", "$100,000"], ["25", "$115,000"]]) {
    await market.fill(r);
    await expect(ending).toHaveText(result);
  }
  await expectNoHorizontalOverflow(page);
});
