import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow } from "../helpers/uiAssertions";

test("builds a one-year allocation and validates weights before combining", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("RILA Education");
  await expect(page.getByRole("img", { name: /Spence|Cassidy/i })).toHaveCount(0);
  await page.getByRole("button", { name: "Build an Allocation", exact: true }).click();
  await expect(page.getByTestId("allocation-ending")).toHaveText("$238,000.00");
  await expect(page.getByTestId("allocation-index-ending")).toHaveText("$205,000.00");

  await page.getByText("Configure allocations and crediting terms", { exact: true }).click();
  const plan = page.getByRole("region", { name: "10% buffer strategy", exact: true });
  await plan.getByLabel("Allocation weight", { exact: true }).fill("50");
  await expect(page.getByTestId("allocation-ending")).toHaveText("—");
  await expect(page.getByText(/enter weights totaling 100%/)).toBeVisible();
  await plan.getByLabel("Allocation weight", { exact: true }).fill("40");

  await page.getByLabel("Enter allocations in").selectOption("dollars");
  await expect(plan.getByLabel("Allocation amount")).toHaveValue("$100,000");
  await plan.getByRole("button", { name: "Duplicate 10% buffer strategy" }).click();
  await expect(page.getByLabel("Strategy name")).toHaveCount(4);
  await page.getByRole("button", { name: "Remove 10% buffer strategy copy" }).click();
  await expect(page.getByLabel("Strategy name")).toHaveCount(3);
  await page.getByRole("button", { name: "Add strategy" }).click();
  await expect(page.getByLabel("Strategy name")).toHaveCount(4);
  await page.getByRole("button", { name: "Remove Strategy 4" }).click();

  const deeper = page.getByRole("region", { name: "20% buffer strategy", exact: true });
  await deeper.getByLabel("Underlying index").selectOption("nasdaq100");
  await page.getByLabel("Set index returns independently").check();
  await page.getByLabel("Nasdaq-100 price return").fill("30");
  await expect(page.getByTestId("allocation-ending")).toHaveText("$246,000.00");
  await expect(page.getByTestId("allocation-index-ending")).toHaveText("$253,000.00");
  await expectNoHorizontalOverflow(page);
});

test("the cycle follows the sample, expands an annual credit and illustrates a bull-market trade-off", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Multi-Year RILA", exact: true }).click();
  await expect(page.getByTestId("cycle-index-ending")).toHaveText("$92,901.60");
  await expect(page.getByTestId("cycle-rila-ending")).toHaveText("$124,381.13");
  await expect(page.getByTestId("cycle-difference")).toHaveText("+$31,479.53");
  await page.getByRole("button", { name: "Year 3", exact: true }).click();
  await expect(page.locator(".year-detail summary")).toContainText("Year 3");
  await expect(page.getByTestId("live-credit-bar-label")).toHaveText("-5%");
  await page.getByLabel("Year 3 return", { exact: true }).fill("-20");
  await expect(page.getByTestId("live-credit-bar-label")).toHaveText("-10%");
  await expect(page.getByLabel("Hypothetical market path")).toHaveValue("custom");
  await page.getByLabel("Year 3 return", { exact: true }).fill("-15");
  await expect(page.locator(".path-preset option:checked")).toHaveText("Repeated market declines");
  await page.getByLabel("Hypothetical market path").selectOption({ label: "Strong bull market" });
  await expect(page.getByText("Index reference finishes ahead")).toBeVisible();

  await page.getByText(/Configure annual strategy ·/).click();
  await page.getByText("Future renewal terms", { exact: true }).click();
  await page.getByText("Year 2 · Starting terms", { exact: true }).click();
  await page.getByLabel("Renewal override — Year 2 only").check();
  await page.locator(".renewal-editor").getByLabel("Upside cap", { exact: true }).fill("5");
  await expect(page.getByRole("row", { name: /^Year 2 / })).toContainText("+5%");
  await page.getByLabel("Hypothetical market path").selectOption("0");
  await page.locator(".renewal-editor").getByLabel("Upside cap", { exact: true }).fill("10");
  await expect(page.getByTestId("cycle-rila-ending")).toHaveText("$118,973.25");
  await expect(page.getByRole("row", { name: /^Year 4 / })).toContainText("+15%");
  await expectNoHorizontalOverflow(page);
});

test("maturity comparison withholds an incomplete mixed result and preserves it in chart focus", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Multi-Year RILA", exact: true }).click();
  await page.getByRole("button", { name: "Crediting Term Comparison", exact: true }).click();
  await expect(page.getByTestId("term-index-ending")).toHaveText("$92,901.60");
  await expect(page.getByTestId("term-annual-ending")).toHaveText("$124,381.13");
  await expect(page.getByTestId("term-longer-ending")).toHaveText("$100,000.00");
  await expect(page.getByTestId("allocation-ending")).toHaveText("$113,016.81");
  const schedule = page.getByRole("region", { name: "Crediting schedule by year" });
  await expect(schedule.getByRole("row", { name: /^Six-year buffer strategy/ }).getByText("Credited return 0%")).toHaveCount(1);
  await page.getByLabel("Horizon", { exact: true }).fill("5");
  await expect(page.getByTestId("allocation-ending")).toHaveText("—");
  await expect(page.getByTestId("term-longer-ending")).toHaveText("Term open");
  await page.getByRole("button", { name: "Chart focus", exact: true }).click();
  await expect(page.getByTestId("allocation-ending")).toHaveText("—");
  await page.getByRole("button", { name: "Exit chart focus", exact: true }).click();
  await page.getByLabel("Horizon", { exact: true }).fill("6");
  await expect(page.getByTestId("allocation-ending")).toHaveText("$113,016.81");
  await expectNoHorizontalOverflow(page);
});

test("the presentation includes one-year allocation and market cycle lessons", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Presentation view", exact: true }).click();
  await page.getByRole("button", { name: /^Lesson 8:/ }).click();
  await expect(page.getByTestId("allocation-ending")).toHaveText("$238,000.00");
  await page.getByRole("button", { name: "Next lesson" }).click();
  await expect(page.getByTestId("cycle-rila-ending")).toHaveText("$124,381.13");
  await page.getByRole("button", { name: "Finish presentation" }).click();
  await expect(page.getByRole("button", { name: "Explore", exact: true })).toHaveAttribute("aria-current", "page");
});

test("term tables reveal overflow and advisor controls open in view", async ({ page }, testInfo) => {
  const sizes = {
    "chromium-desktop": { width: 1280, height: 720 },
    "chromium-tablet": { width: 800, height: 900 },
    "chromium-mobile": { width: 390, height: 844 },
  };
  await page.setViewportSize(sizes[testInfo.project.name as keyof typeof sizes]);
  await page.goto("/");
  await page.getByRole("button", { name: "Multi-Year RILA", exact: true }).click();
  await page.getByRole("button", { name: "Crediting Term Comparison" }).click();
  const actions = page.locator(".header-actions button");
  const tops = await actions.evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);
  await expectNoHorizontalOverflow(page);

  for (const horizon of ["6", "12"]) {
    await page.getByLabel("Horizon", { exact: true }).fill(horizon);
    for (const [name, last] of [
      ["Crediting schedule by year", `Year ${horizon}`],
      ["Returns and contributions by strategy", "Contribution"],
    ]) {
      const region = page.getByRole("region", { name });
      await region.scrollIntoViewIfNeeded();
      const overflow = await region.evaluate(el => el.scrollWidth > el.clientWidth);
      if (overflow) {
        await expect(region).toHaveAccessibleDescription(/Scroll sideways/);
        await region.focus();
        await region.press("End");
      }
      await expect(region.getByRole("columnheader", { name: last, exact: true })).toBeInViewport({ ratio: 0.99 });
    }
  }
  await page.getByLabel("Horizon", { exact: true }).fill("6");
  const settings = page.getByRole("button", { name: "Advisor settings" });
  await settings.click();
  const panel = page.locator("#tool-advisor");
  await expect(panel.getByLabel("Enter allocations in")).toBeInViewport();
  await panel.locator(":scope > summary").click();
  await expect(settings).toHaveAttribute("aria-expanded", "false");
  await settings.click();
  await expect(panel.getByLabel("Enter allocations in")).toBeInViewport();
  await expectNoHorizontalOverflow(page);
});

test("lock walkthrough moves boundaries only on re-entry and leaves results unchanged", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Timing & liquidity" }).click();
  await page.locator(".lock-demo summary").click();
  await page.getByRole("button", { name: "2. Lock" }).click();
  await expect(page.getByText("Lock at 110", { exact: true })).toBeVisible();
  await expect(page.locator(".lock-line b")).toHaveText(["115", "100", "90"]);
  await page.getByRole("button", { name: "3. Get back in" }).click();
  await expect(page.locator(".lock-line b")).toHaveText(["115", "126.5", "100", "110", "90", "99"]);
  await expectNoHorizontalOverflow(page);
  await page.getByRole("button", { name: "Multi-Year RILA", exact: true }).click();
  await page.locator(".lock-demo summary").click();
  await page.getByRole("button", { name: "3. Get back in" }).click();
  await expect(page.getByTestId("cycle-rila-ending")).toHaveText("$124,381.13");
  await expectNoHorizontalOverflow(page);
});
