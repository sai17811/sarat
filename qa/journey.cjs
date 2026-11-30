const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: [
      "--no-sandbox",
      "--enable-unsafe-swiftshader",
      "--use-gl=angle",
      "--use-angle=swiftshader-webgl",
    ],
  });
  for (const mode of ["mobile", "desktop", "failure"]) {
    const page = await browser.newPage({
      viewport:
        mode === "mobile"
          ? { width: 390, height: 844 }
          : { width: 1440, height: 900 },
      reducedMotion: mode === "mobile" ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(60000);
    page.on("pageerror", (e) => console.log("pageerror", mode, e.message));
    page.on("console", (e) => {
      if (e.type() === "error")
        console.log("console", mode, e.text().slice(0, 400));
    });
    const paths = [];
    page.on("request", (r) => paths.push(new URL(r.url()).pathname));
    await page.goto(process.argv[2]);
    await page.waitForTimeout(1500);
    assert.equal(await page.locator(".gl canvas").count(), 0);
    assert(!paths.some((x) => x.endsWith(".glb")));
    if (mode === "mobile") assert(!paths.some((x) => x.endsWith(".webm")));
    if (process.env.CAPTURE_DIR)
      await page.screenshot({
        path: process.env.CAPTURE_DIR + "/sar-" + mode + ".png",
      });
    await page.locator(".hero .tk").click();
    await page.getByRole("button", { name: "Best two seats for me" }).click();
    assert.equal(await page.locator(".map [aria-pressed=true]").count(), 2);
    if (mode !== "mobile") {
      if (mode === "failure") await page.route("**/*.glb", (r) => r.abort());
      await page.getByRole("button", { name: "Load 3D seat preview" }).click();
      if (mode === "desktop") {
        await page.locator(".gl.on").waitFor({ timeout: 90000 });
        await page.getByRole("button", { name: "View from my seat" }).click();
        await page.getByText(/^Your view from/).waitFor();
        if (process.env.CAPTURE_DIR)
          await page.screenshot({
            path: process.env.CAPTURE_DIR + "/sar-pov.png",
            timeout: 60000,
          });
        await page
          .getByRole("button", { name: "Back to the seat map" })
          .click();
      } else {
        await page.waitForFunction(
          () =>
            !document.querySelector(".gl") &&
            !document
              .querySelector("#book")
              .textContent.includes("Load 3D seat preview"),
          {},
          { timeout: 45000 },
        );
      }
    }
    await page.getByRole("button", { name: "Continue to pay" }).click();
    await page.getByText("You're booked").waitFor();
    await page.getByRole("button", { name: "Done", exact: true }).click();
    await page.locator(".times button").first().click();
    await page.keyboard.press("Escape");
    await page.locator("#r4 button").click();
    assert.equal(await page.locator(".map .rc[aria-pressed=true]").count(), 1);
    await page.keyboard.press("Escape");
    await page.locator("#evName").fill("Sarathi");
    await page.getByRole("button", { name: "Request a callback" }).click();
    await page.getByText("Enquiry received").waitFor();
    console.log(
      "PASS",
      mode,
      "assets",
      paths.filter((x) => x.endsWith(".glb") || x.endsWith(".webm")),
    );
    await page.close();
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
