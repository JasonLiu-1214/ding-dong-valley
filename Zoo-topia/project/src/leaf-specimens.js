export const habitats = [
  { name: "林间小径", group: "树木" },
  { name: "溪边草地", group: "草本" },
  { name: "山花小径", group: "花卉" },
];

const specimens = [
  ["maple", "枫叶", "像一只张开的小手。", "#b55238"],
  ["ginkgo", "银杏", "小扇子中间有一道缺口。", "#c59a2e"],
  ["oak", "橡树叶", "叶边一圈都是圆圆的波浪。", "#887039"],
  ["willow", "柳叶", "叶片细长，两头尖尖。", "#759242"],
  ["birch", "白桦叶", "三角形的叶片，边缘有小锯齿。", "#ac9237"],
  ["linden", "椴树叶", "宽宽的心形叶片拖着尖尾巴。", "#839447"],
  ["beech", "山毛榉叶", "侧脉一对对伸向起伏的叶边。", "#b7753d"],
  ["poplar", "白杨叶", "近圆的叶片有一圈小齿。", "#8e9d51"],
  ["ash", "白蜡树叶", "小叶沿着叶轴两边排队。", "#788d44"],
  ["buckeye", "七叶树叶", "七片小叶从一点散开。", "#9a803b"],
  ["clover", "白三叶", "三片圆圆的小叶聚在一起。", "#6e973f"],
  ["wood-sorrel", "酢浆草叶", "三颗小爱心，尖端碰在一起。", "#a0a841"],
  ["plantain", "车前草叶", "几条弧形叶脉一起通向叶尖。", "#68843a"],
  ["mint", "薄荷叶", "尖尖的叶齿围着卵形叶片。", "#62944d"],
  ["pennywort", "铜钱草叶", "像一枚圆硬币，叶脉从中间散开。", "#77a151"],
  ["reed", "芦苇叶", "长长的叶片像弯下来的丝带。", "#919349"],
  ["fern", "蕨叶", "细小的羽片铺成一把绿羽毛。", "#5c894a"],
  ["sorrel", "酸模叶", "叶片的底部带着两个小尖角。", "#819445"],
  ["ryegrass", "黑麦草叶", "狭长的叶片上，细脉并排延伸。", "#7c9d45"],
  ["mugwort", "艾叶", "叶片两侧裂成细长的小瓣。", "#86a286"],
  ["rose", "月季叶", "带锯齿的小叶成对长在叶轴上。", "#497b4d"],
  ["sunflower", "向日葵叶", "宽大的叶片下方伸出三条粗叶脉。", "#89963c"],
  ["violet", "紫花地丁叶", "心形的叶脚连着细长叶柄。", "#668657"],
  ["nasturtium", "旱金莲叶", "圆盾般的叶片上铺着放射状的细脉。", "#679b76"],
  ["cosmos", "波斯菊叶", "叶片分得很细，像一束柔软的线。", "#77914d"],
  ["tulip", "郁金香叶", "叶片宽而修长，中间微微弯折。", "#6d9a87"],
  ["lily-valley", "铃兰叶", "弯曲的细脉沿椭圆叶片向上汇拢。", "#528858"],
  ["chrysanthemum", "菊花叶", "大小不一的裂片围着主叶脉。", "#66834d"],
  ["hydrangea", "绣球叶", "宽宽的叶片有尖顶和清晰的锯齿。", "#578c66"],
  ["geranium", "天竺葵叶", "圆扇般的叶边缀着一圈波浪。", "#87a35b"],
];

export const leaves = Object.fromEntries(specimens.map(([id, name, clue, green], index) =>
  [id, { id, name, clue, green, habitat: Math.floor(index / 10) }],
));

function heritageShape(kind) {
  const outline = new Path2D(),
    veins = new Path2D();
  function line(ax, ay, bx, by) {
    veins.moveTo(ax, ay);
    veins.lineTo(bx, by);
  }
  let stemBase;
  if (kind === "maple") {
    const half = [
      [0, -136],
      [17, -85],
      [38, -102],
      [31, -41],
      [66, -74],
      [67, -52],
      [121, -72],
      [105, -33],
      [137, -34],
      [106, -6],
      [116, 8],
      [61, 51],
      [71, 65],
      [12, 64],
      [4, 76],
    ];
    [
      ...half,
      ...half
        .slice()
        .reverse()
        .map(([x, y]) => [-x, y]),
    ].forEach(([x, y], i) => (i ? outline.lineTo(x, y) : outline.moveTo(x, y)));
    for (const [x, y] of [
      [0, -125],
      [-114, -62],
      [114, -62],
      [-58, -60],
      [58, -60],
      [-99, 12],
      [99, 12],
    ]) {
      line(0, 65, x, y);
      for (let i = 2; i < 7; i++) {
        const f = i / 8,
          px = x * f,
          py = 65 + (y - 65) * f;
        for (const s of [-1, 1]) line(px, py, px + x * 0.09 + s * 12, py - 14);
      }
    }
    stemBase = 68;
  } else if (kind === "ginkgo") {
    outline.moveTo(0, 91);
    outline.bezierCurveTo(-28, 49, -139, 4, -150, -54);
    outline.bezierCurveTo(-137, -93, -57, -126, -9, -110);
    outline.quadraticCurveTo(-3, -93, 0, -77);
    outline.quadraticCurveTo(6, -96, 12, -112);
    outline.bezierCurveTo(54, -125, 138, -96, 151, -53);
    outline.bezierCurveTo(127, 0, 30, 48, 0, 91);
    for (let i = -13; i <= 13; i++) {
      const a = i / 13,
        x = 150 * a,
        y = -110 + 56 * a * a;
      veins.moveTo(0, 89);
      veins.quadraticCurveTo(x * 0.46, 10, x, y);
      veins.moveTo(x * 0.47, 6 + a * a * 15);
      veins.quadraticCurveTo(x * 0.8, -55 + a * a * 31, x + 5, y + 3);
    }
    stemBase = 88;
  } else {
    outline.moveTo(0, -140);
    for (const side of [1, -1]) {
      const half = [
        [35, -123, 39, -96, 23, -83],
        [83, -113, 103, -76, 56, -53],
        [115, -76, 134, -24, 72, -12],
        [138, -18, 119, 28, 61, 38],
        [109, 46, 89, 82, 40, 75],
        [76, 93, 46, 110, 0, 117],
      ];
      if (side === 1) for (const p of half) outline.bezierCurveTo(...p);
      else {
        for (let j = half.length - 1; j >= 0; j--) {
          const [a, b, c, d] = half[j],
            last = j ? half[j - 1].slice(-2) : [0, -140];
          outline.bezierCurveTo(-c, d, -a, b, -last[0], last[1]);
        }
      }
    }
    line(0, 117, 0, -126);
    for (const s of [-1, 1])
      for (const [h, x, y] of [
        [80, 70, 57],
        [55, 97, 6],
        [17, 98, -40],
        [-28, 75, -78],
        [-65, 25, -114],
      ]) {
        line(0, h, s * x, y);
        line(s * x * 0.56, h + (y - h) * 0.56, s * x * 0.7, y - 8);
      }
    stemBase = 110;
  }
  outline.closePath();
  return {outline, veins, stemBase};
}

function segment(path, x, y, x2, y2) {
  path.moveTo(x, y);
  path.lineTo(x2, y2);
}

// Local coordinates run from the petiole (0, 0) to the tip (0, -1).
// Profile samples describe the width at equal intervals along the midrib.
const profiles = {
  spear: [0, .48, .88, 1, .9, .7, .5, .28, 0],
  oval: [0, .7, .95, 1, .96, .84, .66, .38, 0],
  diamond: [0, .72, 1, .92, .74, .54, .34, .16, 0],
  arrow: [0, .94, .78, .66, .64, .57, .45, .25, 0],
  lobed: [0, .45, .88, .53, 1, .6, .84, .44, 0],
};
function blade(shape, x, y, length, breadth, angle, profile, teeth = 0, vein = "feather", bend = 0) {
  const widths = profiles[profile] || profiles.oval;
  const edge = (t) => {
    const i = Math.min(7, Math.floor(t * 8)), f = t * 8 - i;
    return breadth * (widths[i] * (1 - f) + widths[i + 1] * f);
  };
  const axis = t => bend * t * t;
  const point = (t, side) => {
    const tooth = teeth ? .89 + .11 * ((t * teeth) % 1) : 1;
    const w = edge(t) * tooth;
    const heel = profile === "heart" ? .74 : profile === "arrow" ? 1.12 : 0;
    return [axis(t) + side * w, -length * t + heel * w * (1 - t) ** 4];
  };
  const border = new Path2D(), veins = new Path2D();
  border.moveTo(0, 0);
  const n = teeth ? teeth * 4 : 80;
  for (const side of [1, -1]) {
    for (let i = 0; i <= n; i++) border.lineTo(...point(side === 1 ? i / n : 1 - i / n, side));
  }
  border.closePath();
  veins.moveTo(0, 0);
  veins.quadraticCurveTo(0, -length / 2, bend, -length);
  for (const side of [-1, 1]) {
    if (vein === "parallel" || vein === "basal") {
      const count = vein === "parallel" ? 3 : 1;
      for (let i = 1; i <= count; i++) {
        veins.moveTo(0, 0);
        veins.quadraticCurveTo(side * breadth * 1.72 * i / (count + 1), -length * .44, bend, -length * .97);
      }
    }
    if (vein !== "parallel") {
      for (let i = 1; i <= 7; i++) {
        const t = i / 10;
        veins.moveTo(axis(t), -length * t);
        veins.quadraticCurveTo(axis(t) + side * edge(t) * .5, -length * (t + .032), ...point(t + .14, side));
      }
    }
  }
  const pose = new DOMMatrix().translate(x, y).rotate(angle);
  shape.outline.addPath(border, pose);
  shape.veins.addPath(veins, pose);
}

const singleBlades = {
  willow: [237, 26, "spear", 26, "feather", 32],
  birch: [200, 87, "diamond", 23],
  linden: [205, 102, "heart", 25, "basal", -16],
  beech: [211, 72, "oval", 9],
  poplar: [166, 94, "oval", 16],
  plantain: [194, 77, "oval", 0, "parallel"],
  mint: [189, 77, "diamond", 14],
  reed: [246, 29, "spear", 0, "parallel", 66],
  sorrel: [213, 72, "arrow"],
  ryegrass: [245, 15, "spear", 0, "parallel", -37],
  sunflower: [210, 108, "heart", 18, "basal"],
  violet: [170, 74, "heart", 12, "basal"],
  tulip: [232, 50, "spear", 0, "parallel", -30],
  "lily-valley": [217, 62, "oval", 0, "parallel"],
  chrysanthemum: [186, 91, "lobed", 12],
  hydrangea: [212, 94, "oval", 22],
};

function roundBlade(shape, kind) {
  const lobes = kind === "geranium" ? 8 : kind === "pennywort" ? 18 : 9;
  const radius = kind === "pennywort" ? 94 : 111;
  const cy = -18;
  for (let i = 0; i <= 240; i++) {
    const a = i * Math.PI / 120;
    const notch = kind === "geranium" ? 42 * Math.max(0, Math.sin(a)) ** 28 : 0;
    const r = radius * (1 - (1 + Math.cos(a * lobes)) * (kind === "geranium" ? .065 : .014)) - notch;
    const x = r * Math.cos(a), y = cy + r * Math.sin(a) * .91;
    if (!i) shape.outline.moveTo(x, y);
    else shape.outline.lineTo(x, y);
    if (i % 24 === 0) segment(shape.veins, 0, cy + (kind === "geranium" ? 45 : 11), x, y);
  }
  shape.outline.closePath();
  shape.stemBase = cy + (kind === "geranium" ? 45 : 11);
}

function trifoliate(shape, kind) {
  const heart = kind === "wood-sorrel", y = 36;
  for (const angle of [-70, 0, 70]) {
    const p = new Path2D(), v = new Path2D();
    p.moveTo(0, 0);
    p.bezierCurveTo(-15, -10, -79, -69, -41, -96);
    p.quadraticCurveTo(-14, -114, 0, heart ? -76 : -103);
    p.quadraticCurveTo(22, -115, 41, -96);
    p.bezierCurveTo(78, -69, 16, -10, 0, 0);
    p.closePath();
    segment(v, 0, 0, 0, heart ? -76 : -102);
    for (const side of [-1, 1]) for (let i = 1; i < 5; i++)
      segment(v, 0, -15 * i, side * (12 + 6 * i), -18 * i - 14);
    const matrix = new DOMMatrix().translate(0, y).rotate(angle);
    shape.outline.addPath(p, matrix);
    shape.veins.addPath(v, matrix);
  }
  shape.stemBase = y;
}

function dividedLeaf(shape, kind) {
  const base = 107;
  if (kind === "buckeye") {
    for (let i = -3; i <= 3; i++)
      blade(shape, 0, 61, 185 - 22 * Math.abs(i), 24, i * 25, "spear", 18);
    shape.stemBase = 61;
    return;
  }
  const pairs = {ash: 4, rose: 2, fern: 12, cosmos: 8, mugwort: 4}[kind];
  const fine = kind === "cosmos" || kind === "fern";
  const stalk = new Path2D();
  stalk.moveTo(-2, base); stalk.lineTo(-1, -110); stalk.lineTo(2, base); stalk.closePath();
  shape.outline.addPath(stalk);
  for (let i = 0; i < pairs; i++) {
    const t = i / pairs, y = base - 16 - t * (fine ? 194 : 140);
    const len = (fine ? 102 : 92) * (1 - t * .58);
    for (const side of [-1, 1]) {
      const angle = side * (fine ? 62 : 49);
      blade(shape, 0, y, len, fine ? 5 : kind === "rose" ? 29 : 17, angle,
        kind === "mugwort" ? "lobed" : "spear", kind === "rose" ? 13 : 0);
      if (fine) {
        const rad = angle * Math.PI / 180;
        for (let k = 1; k <= 4; k++) {
          const f = k / 6;
          for (const split of [-1, 1])
            blade(shape, Math.sin(rad) * len * f, y - Math.cos(rad) * len * f,
              len * .28, kind === "fern" ? 4 : 1.6, angle + split * 33, "spear");
        }
      }
    }
  }
  blade(shape, 0, fine ? -88 : -44, fine ? 39 : 83, fine ? 5 : 23, 0, "spear", kind === "rose" ? 13 : 0);
  shape.stemBase = base;
}

export function leafShape(kind) {
  if (["maple", "ginkgo", "oak"].includes(kind)) return heritageShape(kind);
  const shape = { outline: new Path2D(), veins: new Path2D(), stemBase: 93 };
  if (singleBlades[kind]) {
    const [length, breadth, profile, teeth, vein, bend] = singleBlades[kind];
    blade(shape, 0, shape.stemBase, length, breadth, 0, profile, teeth, vein, bend);
  } else if (["geranium", "nasturtium", "pennywort"].includes(kind)) {
    roundBlade(shape, kind);
  } else if (["clover", "wood-sorrel"].includes(kind)) {
    trifoliate(shape, kind);
  } else {
    dividedLeaf(shape, kind);
  }
  return shape;
}

export function paintLeaf(canvas, kind, size) {
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.translate(size / 2, size * .487);
  ctx.scale(size * .00307, size * .00307);
  const { outline, veins, stemBase } = leafShape(kind);
  ctx.lineCap = "round";
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#605838";
  ctx.beginPath();
  ctx.moveTo(0, stemBase);
  ctx.quadraticCurveTo(4, 119, -10, 145);
  ctx.stroke();
  ctx.fillStyle = leaves[kind].green;
  ctx.fill(outline);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#524e34";
  ctx.stroke(outline);
  ctx.clip(outline);
  ctx.strokeStyle = "#f7e2a4";
  ctx.lineWidth = 2;
  ctx.stroke(veins);
}

const thumbnails = new Map();
export function leafThumbnail(kind) {
  if (!thumbnails.has(kind)) {
    const canvas = document.createElement("canvas");
    paintLeaf(canvas, kind, 150);
    thumbnails.set(kind, canvas.toDataURL());
  }
  return thumbnails.get(kind);
}
