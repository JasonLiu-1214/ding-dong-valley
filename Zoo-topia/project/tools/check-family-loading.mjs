import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { chromium } from "playwright";

for (const role of ["child", "father", "mother"]) {
  const base = new URL(
    "../public/rebuilt/rabbit-family/" + role + ".glb",
    import.meta.url,
  );
  const [original, packed] = await Promise.all([
    readFile(base),
    readFile(new URL(base.href + ".gz")),
  ]);
  assert.ok(packed.length < original.length);
  assert.deepEqual(gunzipSync(packed), original);
}
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  for (const scenario of ["encoded", "legacy", "missing"]) {
    const page = await browser.newPage({
      viewport: { width: 900, height: 620 },
    });
    const requested = [];
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    if (scenario === "legacy")
      await page.addInitScript(() => {
        window.DecompressionStream = undefined;
      });
    await page.route("**/rabbit-family/*.glb*", async (route) => {
      const url = new URL(route.request().url()),
        file = url.pathname.split("/").pop();
      requested.push(file);
      if (scenario === "missing" && file.startsWith("father."))
        return route.abort();
      if (scenario === "encoded" && file === "mother.glb.gz") {
        const bytes = await readFile(
          new URL(
            "../public/rebuilt/rabbit-family/mother.glb",
            import.meta.url,
          ),
        );
        return route.fulfill({
          body: bytes,
          contentType: "application/octet-stream",
        });
      }
      if (scenario === "missing" && file === "mother.glb.gz")
        return route.abort();
      return route.continue();
    });
    await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
    await page.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    if (scenario === "encoded")
      assert.ok(
        requested.length === 3 && requested.every((f) => f.endsWith(".gz")),
      );
    if (scenario === "legacy")
      assert.ok(
        requested.length === 3 && requested.every((f) => f.endsWith(".glb")),
      );
    if (scenario === "missing") {
      assert.ok(
        requested.includes("father.glb") && requested.includes("mother.glb"),
      );
      await page.locator("#playmenu").click();
      await page.locator('[data-outing="motor"]').click();
      await page.waitForFunction(
        () => JSON.parse(render_game_to_text()).outing.speed > 1.5,
      );
      await page.getByRole("button", { name: "沿路停车" }).click();
      await page.getByRole("button", { name: "下车走走" }).click();
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log(
    "All family GLBs are byte-identical after unpacking; compressed, already decoded, legacy and missing-model paths passed.",
  );
} finally {
  await browser.close();
}
