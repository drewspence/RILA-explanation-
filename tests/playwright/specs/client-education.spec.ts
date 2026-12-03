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
  await expect(page.getByTestId("payoff-table")).toBeVisible();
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
  await page.getByRole("button", { name: "Full screen", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Exit full screen" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Exit presentation" }).click();
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === null))
    .toBe(true);
});
