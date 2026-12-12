import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
try {
  const p = await browser.newPage({ viewport: { width: 820, height: 600 } }),
    cdp = await p.context().newCDPSession(p);
  await cdp.send("HeapProfiler.enable");
  await p.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget();
    const refs = [];
    __THREE_DEVTOOLS__.addEventListener("observe", ({ detail: o }) => {
      if (o.isScene) refs.push(new WeakRef(o));
    });
    window.tourScenes = () => refs.map((ref) => Boolean(ref.deref()));
  });
  await p.goto(process.env.PARK_URL || "http://127.0.0.1:5198");
  await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
  const enter = async (id) => {
    await p.locator("#playmenu").click();
    await p.locator('[data-station="' + id + '"]').click();
    await p.locator("#leave").waitFor();
    await p.waitForTimeout(220);
  };
  const leave = () => p.locator("#leave").click(),
    scenes = () => p.evaluate(() => tourScenes());
  const before = (await scenes()).length;
  await enter("millgarden");
  const gate = p.locator("[data-mill-gate]");
  while ((await gate.innerText()) !== "闸门 · 关闸") await gate.click();
  await p.locator("#act").click();
  const saved = await p.evaluate(
    () => JSON.parse(render_game_to_text()).millGarden,
  );
  const after = (await scenes()).length;
  assert.ok(after > before);
  await leave();
  for (const id of [
    "reefsub",
    "promenade",
    "papersnow",
    "harbourpilot",
    "whalewatch",
    "flotilla",
  ]) {
    await enter(id);
    await leave();
  }
  await cdp.send("HeapProfiler.collectGarbage");
  const live = await scenes();
  assert.ok(
    live.slice(before, after).every((v) => !v),
    "closed mill scene is still held",
  );
  assert.ok(live.filter(Boolean).length <= before + 3, JSON.stringify(live));
  await enter("millgarden");
  assert.equal(await gate.innerText(), "闸门 · 关闸");
  const restored = await p.evaluate(
    () => JSON.parse(render_game_to_text()).millGarden,
  );
  assert.deepEqual(restored.board, saved.board);
  assert.ok(
    (await scenes()).length > live.length,
    "reentry constructed a new garden",
  );
  console.log(
    "Seven excursions, released old scenes, " +
      live.filter(Boolean).length +
      " live after collection; closed gate and route restored.",
  );
} finally {
  await browser.close();
}
