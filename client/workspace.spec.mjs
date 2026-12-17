import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test.use({
  channel: process.env.CI ? undefined : "chrome",
  baseURL: "http://127.0.0.1:8080",
  headless: true,
});
test("register, draft, export, search PDFs and filter history", async ({
  page,
}) => {
  test.setTimeout(70000);
  await page.goto("/");
  await page.getByRole("button", { name: "Create account" }).click();
  const form = page.locator("form");
  await form.getByLabel("Name").fill("Browser test");
  await form.getByLabel("Email").fill(randomUUID() + "@example.com");
  await form.getByLabel("Password").fill(randomUUID());
  await form.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Sign out")).toBeVisible();
  await page.getByLabel("Prompt templates").selectOption({ index: 1 });
  await page.getByLabel("Describe your topic").fill("Venus");
  await page.getByRole("button", { name: "Generate content" }).click();
  await expect(page.getByLabel("Edit output")).toHaveValue(/Venus/);
  for (const name of ["MD", "DOCX"]) {
    const pending = page.waitForEvent("download");
    await page.getByRole("button", { name, exact: true }).click();
    const download = await pending;
    expect(await download.failure()).toBeNull();
    expect(download.suggestedFilename()).toContain(name.toLowerCase());
  }
  const source = await page.context().newPage();
  await page.getByRole("link", { name: "PDF chat" }).click();
  for (const color of ["red", "blue"]) {
    await source.setContent("<p>The planet is " + color + "</p>");
    await page
      .locator("input[type=file]")
      .setInputFiles({
        name: color + ".pdf",
        mimeType: "application/pdf",
        buffer: await source.pdf(),
      });
    await expect(
      page.locator("select[aria-label=Document] option:checked"),
    ).toHaveText(color + ".pdf", { timeout: 15000 });
  }
  await page.getByRole("checkbox").check();
  await page.getByPlaceholder("Enter keywords or a question…").fill("planet");
  await page.getByRole("button", { name: "Search PDF" }).click();
  await expect(page.locator("pre")).toContainText("planet is red");
  await expect(page.locator("pre")).toContainText("planet is blue");
  await page.getByRole("link", { name: "History" }).click();
  await page.getByRole("searchbox").fill("Venus");
  await expect(page.locator("details")).toHaveCount(1);
  await page.locator("summary").click();
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.locator("details")).toHaveCount(0);
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of ["/", "/documents", "/history", "/profile"]) {
    await page.goto(path);
    await expect(page.locator("article")).toBeVisible();
    await expect(page.locator("header a.avatar")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
  }
});
