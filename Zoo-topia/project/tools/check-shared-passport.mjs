import assert from "node:assert/strict";
import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const ctx = await b.newContext({ viewport: { width: 720, height: 550 } }),
    base = process.env.PARK_URL || "http://127.0.0.1:5198/";
  const [one, two, book] = await Promise.all([
    ctx.newPage(),
    ctx.newPage(),
    ctx.newPage(),
  ]);
  const pages = [one, two, book];
  await one.goto(base);
  await one.evaluate(() =>
    localStorage.setItem("zoo-topia.passport.v1", JSON.stringify(["boat"])),
  );
  await Promise.all(
    pages.map(async (p) => {
      await p.goto(base);
      await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
      await p.locator("#journal").click();
    }),
  );
  const jobs = [
    [one, "water", "浇水"],
    [two, "harvest", "拔起来"],
  ];
  await Promise.all(
    jobs.map(async ([p, id, label]) => {
      await p.locator('[data-stamp="' + id + '"]').click();
      await p.locator("[data-guide-go]").click();
      const tap = p.getByRole("button", { name: label, exact: true });
      await tap.click();
      await tap.click();
    }),
  );
  await Promise.all(
    jobs.map(([p, , label]) =>
      p.getByRole("button", { name: label, exact: true }).click(),
    ),
  );
  await book.waitForFunction(
    () => document.querySelectorAll(".stamps .earned").length === 3,
  );
  for (const p of pages) {
    await p.bringToFront();
    await p.waitForFunction(
      () => document.querySelector("#count").textContent === "3",
    );
    assert.deepEqual(
      new Set(
        await p.evaluate(() =>
          JSON.parse(localStorage.getItem("zoo-topia.passport.v1")),
        ),
      ),
      new Set(["boat", "water", "harvest"]),
    );
    assert.equal(await p.locator("#count").innerText(), "3");
  }
  await book.evaluate(() =>
    localStorage.setItem(
      "zoo-topia.passport.v1",
      JSON.stringify(["boat", "water"]),
    ),
  );
  await book.reload();
  await book.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  await book.locator("#journal").click();
  assert.ok(await book.locator('[data-stamp="harvest"].earned').count());
  assert.equal(await book.locator("#count").innerText(), "3");
  console.log(
    "Concurrent real flower and carrot awards, live open journal, legacy stamp and durable receipt recovery passed.",
  );
} finally {
  await b.close();
}
