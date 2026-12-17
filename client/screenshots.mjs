import { chromium } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
const folder = "../docs/images/";
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 900 },
  });
  await page.goto("http://127.0.0.1:8080/");
  await page.getByRole("button", { name: "Create account" }).click();
  const form = page.locator("form");
  await form.getByLabel("Name").fill("Maya Rao");
  await form.getByLabel("Email").fill(randomUUID() + "@example.com");
  await form.getByLabel("Password").fill(randomUUID());
  await form.getByRole("button", { name: "Create account" }).click();
  await page.getByText("Sign out").waitFor();
  async function capture(name) {
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: folder + name + ".png", fullPage: true });
  }
  await page
    .getByLabel("Describe your topic")
    .fill("Building a community newsletter");
  await page.getByRole("button", { name: "Generate content" }).click();
  await page.getByLabel("Edit output").waitFor();
  await capture("editor");
  const source = await browser.newPage();
  await page.getByRole("link", { name: "PDF chat" }).click();
  for (const [name, sentence] of [
    ["Spring report", "The newsletter reached 840 readers in April."],
    ["Summer report", "The newsletter reached 1,260 readers in August."],
  ]) {
    await source.setContent("<p>" + sentence + "</p>");
    await page
      .locator("input[type=file]")
      .setInputFiles({
        name: name + ".pdf",
        mimeType: "application/pdf",
        buffer: await source.pdf(),
      });
    await page
      .locator("option:checked")
      .filter({ hasText: name })
      .waitFor({ state: "attached" });
  }
  await page.getByRole("checkbox").check();
  await page
    .getByPlaceholder("Enter keywords or a question…")
    .fill("How many readers subscribed to the newsletter?");
  await page.getByRole("button", { name: "Search PDF" }).click();
  await page.locator("pre").waitFor();
  await capture("documents");
  await page.getByRole("link", { name: "History" }).click();
  await page.locator("summary").first().click();
  await capture("history");
} finally {
  await browser.close();
}
