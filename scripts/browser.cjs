const { chromium, expect } = require("playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const output = process.env.QA_OUTPUT || ".qa/browser";
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({
      viewport: { width: 1536, height: 1100 },
    }),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  async function downloadJson(button) {
    const pending = page.waitForEvent("download");
    await button.click();
    const result = await pending;
    return JSON.parse(fs.readFileSync(await result.path(), "utf8"));
  }
  try {
    await page.goto(process.env.DEMO_URL || "http://127.0.0.1:5084/");
    await expect(
      page.getByRole("heading", { name: "Escherichia coli", exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(output, "cases-desktop.png"),
      fullPage: true,
    });
    await page.locator('[data-drug="Ceftriaxone"]').selectOption("S");
    await expect(page.locator(".comparison.differs")).toHaveText(
      "Различается в примере",
    );
    await page.getByRole("link", { name: /02 GS-126/ }).click();
    await expect(
      page.getByRole("heading", { name: "Klebsiella pneumoniae", exact: true }),
    ).toBeVisible();
    await expect(page.locator("main")).toContainText("blaKPC-2");
    await expect(page.locator("main")).not.toContainText("blaCTX-M-15");
    await expect(page.locator('[data-drug="Ceftriaxone"]')).toHaveValue("U");
    await page.getByRole("link", { name: /01 GS-125/ }).click();
    await expect(page.locator('[data-drug="Ceftriaxone"]')).toHaveValue("S");
    const exported = await downloadJson(
      page.getByRole("button", { name: "Скачать JSON", exact: true }),
    );
    if (
      exported.case_id !== "GS-125" ||
      exported.ast[0].category !== "S" ||
      exported.mode !== "fictional-case"
    )
      throw Error("Case export mismatch");
    const htmlPending = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Скачать HTML", exact: true })
      .click();
    const html = await htmlPending;
    if (
      !fs
        .readFileSync(await html.path(), "utf8")
        .includes("Различается в примере")
    )
      throw Error("HTML export is stale");
    await page
      .getByRole("button", { name: "Сбросить случай", exact: true })
      .click();
    await expect(page.locator('[data-drug="Ceftriaxone"]')).toHaveValue("R");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#print-report")).toBeVisible();
    await expect(page.locator(".sidebar")).not.toBeVisible();
    await page.emulateMedia({ media: "screen" });
    await page.getByRole("link", { name: /03 GS-127/ }).click();
    await expect(
      page.getByRole("button", { name: "Скачать JSON", exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: "Открыть учебные результаты" })
      .click();
    await expect(page.locator("main")).toContainText("маркеры не указаны");
    await page
      .getByRole("link", { name: "FASTA-лаборатория", exact: true })
      .click();
    await page.getByRole("button", { name: "Загрузить учебный FASTA" }).click();
    await page.getByRole("button", { name: "Рассчитать статистику" }).click();
    await expect(page.locator("#fasta-results .stat").first()).toContainText(
      "2",
    );
    const fasta = await downloadJson(
      page.getByRole("button", { name: "Скачать JSON", exact: true }),
    );
    if (fasta.mode !== "fasta-statistics" || fasta.records.length !== 2)
      throw Error("FASTA export mismatch");
    await page.locator("#fasta-input").fill(">bad\nACGTX");
    await expect(page.locator("#fasta-results .stat")).toHaveCount(0);
    await page.getByRole("button", { name: "Рассчитать статистику" }).click();
    await expect(page.getByRole("alert")).toContainText("Допустимы только");
    await page.locator("#fasta-file").setInputFiles({
      name: "sample.fa",
      mimeType: "text/plain",
      buffer: Buffer.from(">local<img src=x>\nGCNN"),
    });
    await page.getByRole("button", { name: "Рассчитать статистику" }).click();
    await expect(page.locator("#fasta-results")).toContainText("100.0%");
    await expect(page.locator("#fasta-results img")).toHaveCount(0);
    await expect(page.locator("#fasta-results")).toContainText(
      "local<img src=x>",
    );
    await page
      .getByRole("link", { name: "ML-эксперимент", exact: true })
      .click();
    await expect(page.locator('[data-cell="tn"]')).toHaveText("125TN");
    await expect(page.locator('[data-cell="tp"]')).toHaveText("56TP");
    await page.locator("#threshold").focus();
    await page.locator("#threshold").press("Home");
    await expect(page.locator('[data-cell="tn"]')).toHaveText("0TN");
    await page.locator("#threshold").press("End");
    await expect(page.locator('[data-cell="tp"]')).toHaveText("0TP");
    await page.locator("#threshold").press("Home");
    for (let i = 0; i < 50; i++)
      await page.locator("#threshold").press("ArrowRight");
    await page.screenshot({
      path: path.join(output, "research-desktop.png"),
      fullPage: true,
    });
    await page.getByRole("button", { name: "ҚАЗ", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "kk");
    await expect(page.locator("h1")).toHaveText(
      "Эксперименттен тексерілетін метрикаларға.",
    );
    await page.setViewportSize({ width: 390, height: 844 });
    for (const name of ["cases", "fasta", "research", "about"]) {
      await page.locator(`.main-nav a[href="#${name}"]`).click();
      if (
        !(await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ))
      )
        throw Error(`Mobile overflow: ${name}`);
    }
    await page.locator('.main-nav a[href="#research"]').click();
    await page.screenshot({
      path: path.join(output, "research-mobile-kk.png"),
      fullPage: true,
    });
    await page.goBack();
    await expect(page.locator(".main-nav [aria-current]")).toHaveAttribute(
      "href",
      "#about",
    );
    await page.goto(
      (process.env.DEMO_URL || "http://127.0.0.1:5084/") + "#main",
    );
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Escherichia coli", exact: true }),
    ).toBeVisible();
    if (errors.length) throw Error(JSON.stringify(errors));
    const result = {
      passed: true,
      url: process.env.DEMO_URL || "http://127.0.0.1:5084/",
      checks: [
        "independent cases",
        "AST comparison",
        "current JSON and HTML exports",
        "case reset",
        "print layout",
        "pending case gating",
        "FASTA parsing and upload",
        "stale results cleared",
        "input errors",
        "Python/browser metrics parity",
        "threshold exploration",
        "RU/KK",
        "mobile pages",
        "history navigation",
        "escaped sequence headers",
        "skip-link reload",
      ],
      consoleErrors: errors,
    };
    fs.writeFileSync(
      path.join(output, "result.json"),
      JSON.stringify(result, null, 2),
    );
    console.log(JSON.stringify(result));
  } catch (error) {
    await page.screenshot({
      path: path.join(output, "failure.png"),
      fullPage: true,
    });
    console.error(error);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
