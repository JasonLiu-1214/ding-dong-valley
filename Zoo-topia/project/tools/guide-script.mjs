// Usage: node tools/guide-script.mjs > /tmp/park-guide-lines.json
// Use the UI strings as lookup keys, and pronounce key names instead of symbols.
import {readFile, readdir} from "node:fs/promises";
import {parseAst} from "rolldown/parseAst";
import {gameHint} from "../src/stamp-guide.js";
import {gameCards} from "../src/game-picker.js";
import {stationNames} from "../src/rebuilt/play-stations.js";
import {stamps} from "../src/activities.js";
import * as lines from "../src/guide-lines.js";

const phrases = new Map();
function add(text, spoken = text) {
  if (typeof text !== "string" || !/[\u3400-\u9fff]/u.test(text)) return;
  phrases.set(text, spoken.replaceAll("← →","向左、向右").replaceAll("↑ ↓","向上、向下")
    .replaceAll("←","左键").replaceAll("→","右键").replaceAll("↑","上键").replaceAll("↓","下键")
    .replaceAll("[ ]","左右方括号键").replaceAll(" / ","或").replaceAll(" · ","，").replaceAll("–","到"));
}
for (const [id,name] of stamps) {
  add(gameHint(id));
  add(name+"。"+gameHint(id));
}
for (const [id,name] of gameCards(stationNames)) add(name+"。"+gameHint(id));
for (const id of ["motor","helmetpaint","scooter","starslide"]) add(gameHint(id));
for (const line of Object.values(lines)) if (typeof line === "string") add(line);
for (const line of [...Object.values(lines.firstMoves), ...Object.values(lines.panelLines), ...Object.values(lines.starSlideLines)]) add(line);

for (const [spot,animal] of [["水草丛","金鱼"],["沉木旁","河虾"],["卵石滩","小龟"]])
  add(spot+" · 找找"+animal, "看看"+spot+"，找找"+animal+"，点相机给它拍张照。");
for (const line of ["和蝴蝶打招呼","拔胡萝卜","给花浇水","点亮星星","摇响风铃","对准圆心","往右一点 →","往左一点 ←","再升高一点 ↑","再降低一点 ↓","三个彩环都穿过啦，准备降落"]) add(line,line.replace(/[←→↑↓]/g,"").trim());
add("左摇杆操纵 · 十字键选项 · A 确认","推左边的小摇杆移动，按十字键来选，按 A 键确定。");
for (const lane of ["左航道","中航道","右航道"])
  add("这道花门在"+lane+"，换条航道试试");

function collectValue(node, save = add) {
  if (!node) return;
  if (node.type === "Literal") save(node.value);
  if (node.type === "ConditionalExpression") {
    collectValue(node.consequent, save);
    collectValue(node.alternate, save);
  }
}
function visit(node, code) {
  if (!node || typeof node !== "object") return;
  if (node.type === "Property" && ["prompt","hint"].includes(node.key?.name)) collectValue(node.value);
  if (node.type === "AssignmentExpression" &&
      code.slice(node.left.start,node.left.end) === '$("#controls span").textContent') collectValue(node.right);
  if (node.type === "CallExpression" && node.callee.name === "button" && node.arguments[0]?.name === "actButton")
    collectValue(node.arguments[1], addAction);
  if (node.type === "CallExpression" &&
      ["hud","hint","feedback","say","status"].includes(node.callee.name ?? node.callee.property?.name))
    collectValue(node.arguments[0]);
  for (const value of Object.values(node)) if (typeof value === "object") visit(value,code);
}
function addAction(label) {
  if (typeof label === "string" && label) add("点一下，"+label+"。");
}
for (const flower of ["向日葵","郁金香","铃兰"]) {
  for (const label of ["种"+flower,"给"+flower+"浇水","换种"+flower]) addAction(label);
}
addAction("选下一盆");
const src = new URL("../src/",import.meta.url);
const files = await readdir(src,{recursive:true});
for (const file of files.filter(path => path.endsWith(".js"))) {
  const code = await readFile(new URL(file,src),"utf8");
  visit(parseAst(code),code);
}
const selected = process.argv.includes("--starslide") ? new Set([
  ...Object.values(lines.starSlideLines), gameHint("starslide"), "星糖盘旋滑梯。"+gameHint("starslide"),
]) : process.argv.includes("--break") ? new Set([lines.restReminder]) : null;
console.log(JSON.stringify(Object.fromEntries([...phrases].filter(([text])=>!selected || selected.has(text))),null,2));
