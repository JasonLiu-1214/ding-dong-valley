import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({channel:"chrome",args:["--use-angle=metal"]});
const page = await browser.newPage({viewport:{width:980,height:720}});
const errors = [];
page.on("pageerror", e => errors.push(e.message));
const button = name => page.getByRole("button",{name,exact:true});
const forest = () => page.locator("#load").waitFor({state:"hidden",timeout:90000});
async function desk() {
  await page.locator("#playmenu").click();
  await page.locator("[data-leaf-letter]").click();
}
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("zoo-topia.leaf-mail.v1")));
try {
  await page.goto(process.env.PARK_URL || "http://127.0.0.1:5199/");
  await forest();
  await desk();
  await button("去森林捡叶子").click();
  await page.keyboard.down("w");
  try { await button("拾起枫叶").waitFor({timeout:12000}); }
  finally {await page.keyboard.up("w");}
  await button("拾起枫叶").click();
  await button("回拓印桌").click();
  await button("跟着走").click();
  await button("做树叶拓印").click({timeout:25000});
  await button("给小动物写信").click();
  for (const [recipient,animal] of [["squirrel","松鼠"],["robin","知更鸟"]]) {
    await button("给"+animal+"写信").click();
    assert.equal(await button("装进信封").isDisabled(),true);
    for(let i=0;i<8;i++) await button("拓一笔").click();
    await button("装进信封").click();
    const letter = (await saved()).pending;
    assert.equal(letter.recipient,recipient);
    if(recipient === "squirrel") {
      await page.reload(); await forest(); await desk(); await button("去送信").click();
    }
    await button("跟着走").click();
    await button("把画信交给"+animal).click({timeout:25000});
    assert.equal(await page.locator(".leaf-letter-view img").getAttribute("src"),letter.image);
    assert.equal((await saved()).pending,null);
    await page.locator("#close").click();
    await desk();
  }
  await page.reload(); await forest(); await desk();
  await button("去看挂画").first().click();
  await button("跟着走").click();
  await button("看门口的画信").click({timeout:25000});
  assert.equal(await page.locator(".leaf-letter-view img").getAttribute("src"),(await saved()).delivered.squirrel.image);
  assert.deepEqual(errors,[]);
  console.log("Passed leaf pickup, both deliveries, sealed-letter recovery and gallery revisit.");
} catch(error) {
  console.error(await page.locator("body").innerText().then(t=>t.slice(-1600)));
  console.error(errors);
  throw error;
} finally { await browser.close(); }
