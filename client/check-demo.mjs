import { preview } from "vite";
import { chromium } from "@playwright/test";
import { strict as assert } from "node:assert";
const url = process.argv[2];
const server = url
  ? null
  : await preview({
      base: "/CreatorFlow-AI/",
      build: { outDir: "dist-demo" },
      preview: { host: "127.0.0.1", port: 4187, strictPort: true },
    });
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
});
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(url || "http://127.0.0.1:4187/CreatorFlow-AI/");
  await page.getByText("Reset demo").waitFor({ timeout: 12000 });
  await page.getByLabel("Describe your topic").fill("Comets");
  await page.getByRole("button", { name: "Generate content" }).click();
  assert.match(await page.getByLabel("Edit output").inputValue(), /Comets/);
  await page.getByRole("link", { name: "PDF chat" }).click();
  const source = await browser.newPage();
  await source.setContent("<p>Mercury orbits the Sun.</p>");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "planets.pdf",
      mimeType: "application/pdf",
      buffer: await source.pdf(),
    });
  await page
    .getByPlaceholder("Enter keywords or a question…")
    .fill("Mercury", { timeout: 12000 });
  await page.getByRole("button", { name: "Search PDF" }).click();
  assert.match(await page.locator("pre").innerText(), /Mercury orbits/);
  console.log("Demo template and PDF search passed");
} finally {
  await browser.close();
  server?.httpServer.close();
}
