import assert from "node:assert/strict";
import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--use-angle=metal"],
});
const url = process.env.PARK_URL || "http://127.0.0.1:5198";
async function inspect(w, h) {
  const p = await b.newPage({
    viewport: { width: w, height: h },
    hasTouch: true,
    isMobile: true,
  });
  const click = async (n) => n.tap();
  const button = (name) => p.getByRole("button", { name, exact: true });
  async function controls(phase) {
    const covered = await p.evaluate(() =>
      [
        ...document.querySelectorAll(
          ".actions button,.lenses button,#pad button,#gamekeys button",
        ),
      ]
        .filter((x) => x.checkVisibility() && !x.disabled)
        .flatMap((b) => {
          const r = b.getBoundingClientRect(),
            hit = document.elementFromPoint(
              r.x + r.width / 2,
              r.y + r.height / 2,
            );
          return b.contains(hit) ? [] : [b.ariaLabel || b.textContent];
        }),
    );
    assert.deepEqual(
      covered,
      [],
      w + " × " + h + " " + phase + ": " + covered.join(", "),
    );
  }
  async function play(id) {
    await click(p.locator("#playmenu"));
    await click(p.locator('[data-game-id="' + id + '"]'));
    await p.locator("dialog[open]").waitFor({ state: "hidden" });
    await p.waitForTimeout(200);
  }
  try {
    await p.goto(url);
    await p.locator("#load").waitFor({ state: "hidden", timeout: 90000 });
    await play("motor");
    await controls("riding");
    await click(button("沿路停车"));
    await controls("motorcycle stop");
    await click(button("下车走走"));
    await play("promenade");
    await controls("cruise");
    await click(button("到甲板散步"));
    await controls("deck movement and destinations");
    await click(button("继续游园"));
    await play("cablecar");
    await controls("station");
    await click(button("继续游园"));
    await play("papersnow");
    await controls("craft choices");
    await click(button("剪这里"));
    await click(button("慢慢展开"));
    await controls("unfolding");
  } finally {
    await p.close();
  }
}
try {
  for (const [w, h] of [
    [320, 640],
    [375, 780],
    [740, 360],
    [844, 390],
    [768, 1024],
  ])
    await inspect(w, h);
  console.log(
    "All visible controls can be hit at their centers in five portrait, landscape and tablet viewports.",
  );
} finally {
  await b.close();
}
