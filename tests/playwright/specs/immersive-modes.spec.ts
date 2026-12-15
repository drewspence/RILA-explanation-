import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "../helpers/uiAssertions";

test("guided entry survives missing fullscreen and returns to each originating tab", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, "requestFullscreen", {
      configurable: true,
      value: undefined,
    });
    localStorage.setItem("sca-rila-term-presets-v1", "{malformed");
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Advisor settings" }).click();
  await page
    .getByText("Save and recall strategy terms", { exact: true })
    .click();
  await expect(
    page.getByText("Saved terms are unavailable in this browser."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Advisor settings" }).click();
  for (const tab of ["Explore", "Compare", "Portfolio", "Timing & liquidity"]) {
    await page.getByRole("button", { name: tab, exact: true }).click();
    await page.getByRole("button", { name: "Presentation view" }).click();
    await expect(page.getByTestId("live-ending-value")).toHaveText("$100,000");
    await page
      .getByRole("button", { name: "Full screen", exact: true })
      .click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Full screen is unavailable" }),
    ).toContainText("Full screen is unavailable");
    await page.getByRole("button", { name: /^Lesson 7:/ }).click();
    await page.getByRole("button", { name: /^Lesson 1:/ }).click();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: tab, exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("button", { name: "Presentation view" }),
    ).toBeFocused();
  }
  expect(errors).toEqual([]);
});

test("focus retains market and terms across Explore and comparison, with keyboard exit", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Advisor settings" }).click();
  await page.getByLabel("Starting investment").fill("$250,000");
  await page.getByLabel("Crediting period", { exact: true }).fill("2");
  await page.getByRole("button", { name: "Advisor settings" }).click();
  await page.getByTestId("market-number").fill("-25");
  await page.getByRole("button", { name: "Chart focus" }).click();
  await expect(
    page.getByRole("heading", { name: "Explore the return" }),
  ).toBeFocused();
  await expect(page.getByTestId("chart-credit-ending")).toHaveText("$212,500");
  await expect(page.getByText("2 years · cumulative")).toBeVisible();
  await page.getByRole("button", { name: "+30%", exact: true }).click();
  await expect(page.getByTestId("chart-credit-ending")).toHaveText("$287,500");
  await page.getByTestId("market-slider").focus();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("market-number")).toHaveValue("30");
  await expect(page.getByRole("button", { name: "Chart focus" })).toBeFocused();

  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await page.getByRole("button", { name: "Chart focus" }).click();
  await expect(page.getByTestId("chart-strategy-b-ending")).toHaveText(
    "$270,000",
  );
  await expect(page.getByTestId("payoff-table")).toHaveCount(0);
  await expectNoHorizontalOverflow(page);
  await page.getByRole("button", { name: "Exit chart focus" }).click();
  await expect(
    page.getByRole("button", { name: "Compare", exact: true }),
  ).toHaveAttribute("aria-current", "page");
});

test("invalid saved contract metadata is rejected while valid presets remain usable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const terms = {
      id: "fixture",
      label: "Advisor-entered terms",
      source: "contract",
      index: { id: "index", label: "Index", returnBasis: "price" },
      creditingPeriodMonths: 12,
      protection: { kind: "buffer", rate: 0.1 },
      upside: { kind: "cap", cap: 0.15, participationRate: 1 },
      contract: {
        prospectusUrl: "https://example.org/",
        effectiveDate: "2026-01-01",
      },
    };
    localStorage.setItem(
      "sca-rila-term-presets-v1",
      JSON.stringify([
        { id: "valid", terms },
        { id: "invalid", terms: { ...terms, label: { invalid: true } } },
      ]),
    );
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Advisor settings" }).click();
  await page
    .getByText("Save and recall strategy terms", { exact: true })
    .click();
  await expect(page.locator('option[value="invalid"]')).toHaveCount(0);
  await page.getByLabel("Saved terms").selectOption("valid");
  await page.getByRole("button", { name: "Load terms" }).click();
  await page.getByRole("button", { name: "Presentation view" }).click();
  await expect(page.getByTestId("chart-credit-ending")).toHaveText("$100,000");
});
