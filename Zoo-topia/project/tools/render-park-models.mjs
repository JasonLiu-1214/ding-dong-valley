import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile, access } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const project = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(project, "output/playwright/model-studies");
const gallery = resolve(project, "public/rebuilt/catalog");
await mkdir(gallery, { recursive: true });
const sets = [
  [
    "rabbit",
    "兔芽",
    [
      ["正面", 0.1],
      ["向前走", -0.88],
      ["背面 · 书包", 2.93],
      ["坐姿", 0.61],
    ],
  ],
  [
    "butterfly",
    "花径蝴蝶",
    [
      ["左前方", -0.66],
      ["翅面", 0.05],
      ["右后方", 2.72],
    ],
  ],
  [
    "horse",
    "雕花木马",
    [
      ["侧面", 0],
      ["马头与缰绳", 1.02],
      ["背侧", -2.63],
    ],
  ],
  [
    "wheel",
    "星愿摩天轮",
    [
      ["正面", 0.02],
      ["右前方", 0.87],
      ["左后方", -2.45],
    ],
  ],
  [
    "carousel",
    "花冠旋转木马",
    [
      ["入口", 0.06],
      ["侧面", 1.49],
      ["后方", 2.98],
    ],
  ],
  [
    "coaster",
    "山谷列车",
    [
      ["入口", 0.22],
      ["侧面", 1.37],
      ["后方", 3.1],
    ],
  ],
  [
    "treehouse",
    "风铃橡树屋",
    [
      ["树根入口", 0.08],
      ["西侧露台", -1.19],
      ["背侧枝杈", 2.61],
    ],
  ],
  [
    "boarding",
    "进站与登乘",
    [
      ["吊舱门关闭", 0],
      ["吊舱门打开", 0],
      ["木马入场门", 0],
      ["小火车压杆", 0],
    ],
  ],
  [
    "ride-lights",
    "游乐场夜灯",
    [
      ["轮缘与吊舱", 0.32],
      ["木马灯棚", 0.53],
      ["风铃露台", 0.22],
      ["山谷轨道", -0.47],
    ],
  ],
];
const angles = [
  ["正面", 0.04],
  ["右前侧", 0.89],
  ["背面", 3.0],
  ["左侧", -1.4],
];
for (const [id,name] of [["mother","兔妈妈"],["father","兔爸爸"]]){
  sets.push([id,name,[["正面",0],["侧面",-Math.PI/2],["背面",Math.PI]]]);
}
const catalogGroups = {
  人物与动物: [
    "rabbit", "mother", "father",
    "butterfly",
    "horse",
    "giraffe",
    "listener",
    "curler",
    "blue-friend",
    "pink-friend",
  ],
  建筑和室内: [
    "castle",
    "salon",
    "museum",
    "atrium",
    "treehouse",
    "shop",
    "clock",
    "garden-gate",
    "pond",
  ],
  设施和座舱: [
    "wheel",
    "carousel",
    "coaster",
    "bus",
    "scooter",
    "zx6r",
    "boarding",
    "ride-lights",
  ],
  园景与陈设: [
    "valley",
    "salon-set",
    "music-box",
    "heart-switch",
    "paper-boat",
    "teapot-can",
  ],
};
for (const [id, name] of Object.entries({
  castle: "小兔子的城堡",
  salon: "城堡客厅",
  museum: "森林博物馆",
  atrium: "黄金树大厅",
  giraffe: "长颈鹿馆藏",
  listener: "环耳馆藏",
  curler: "卷尾馆藏",
  "blue-friend": "蓝发屋脊玩偶",
  "pink-friend": "粉发屋脊玩偶",
  bus: "兔芽校园巴士",
  scooter: "滑板车与骑手",
  zx6r: "Kawasaki Ninja ZX-6R · KRT",
  shop: "青瓦花店",
  clock: "时钟小亭",
  "garden-gate": "兔耳游艺屋",
  pond: "兔子喷水池",
  valley: "乐园河谷",
  "salon-set": "客厅家具组",
  "music-box": "客厅音乐盒",
  "heart-switch": "爱心灯台",
  "paper-boat": "折纸小船",
  "teapot-can": "花房浇水壶",
}))
  sets.push([id, name, angles]);
const types = {
  ".js": "text/javascript",
  ".webp": "image/webp",
  ".png": "image/png",
};
const shell = `<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#eee2cd;color:#42372c;font:18px -apple-system,"PingFang SC",sans-serif}#frames{display:block}header{height:60px;padding:15px 28px 12px;background:#f7edde;font-size:23px;font-weight:650}footer{display:flex;background:#f7edde;height:48px;align-items:center}footer span{flex:1;text-align:center}</style><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><header></header><main id="frames"></main><footer></footer>`;
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname === "/") {
    res
      .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
      .end(shell);
    return;
  }
  if (url.pathname === "/favicon.ico") {
    res.writeHead(204).end();
    return;
  }
  const pub = url.pathname.startsWith("/rebuilt/");
  const name = resolve(
    project + (pub ? "/public" : ""),
    "." + decodeURIComponent(url.pathname),
  );
  if (
    !name.startsWith(resolve(project) + sep) ||
    (!pub && !/^\/(src|node_modules\/three)\//.test(url.pathname))
  ) {
    res.writeHead(404).end();
    return;
  }
  try {
    let body = await readFile(name);
    if (name.endsWith(".js") && url.pathname.startsWith("/src/"))
      body = body.toString().replaceAll("import.meta.env.BASE_URL", '"/"');
    res
      .writeHead(200, {
        "Content-Type": types[extname(name)] || "application/octet-stream",
      })
      .end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await mkdir(output, { recursive: true });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const [id, title, views] of sets) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(id))
      continue;
    const perPanel = 470,
      width = perPanel * views.length,
      height = 470,
      faults = [];
    const page = await browser.newPage({
      viewport: { width, height: height + 108 },
      deviceScaleFactor: 1,
    });
    page.on("pageerror", (err) => faults.push(err.message));
    page.on("console", (m) => {
      if (m.type() === "error") faults.push(m.text());
    });
    await page.goto("http://127.0.0.1:" + server.address().port);
    await page.evaluate(
      async ({ id, title, views, perPanel, width, height }) => {
        const T = await import("three"),
          A = await import("/src/rebuilt/rides.js"),
          {makeNinjaZX6R} = await import("/src/rebuilt/ninja-zx6r.js"),
          {makeScooter} = await import("/src/rebuilt/scooter.js"),
          { makeHeroRabbit, plushMapsReady } = await import("/src/hero-rabbit.js");
        await plushMapsReady;
        document.querySelector("header").textContent = title;
        for (const [name] of views) {
          const s = document.createElement("span");
          s.textContent = name;
          document.querySelector("footer").append(s);
        }
        const r = new T.WebGLRenderer({
          antialias: true,
          preserveDrawingBuffer: true,
        });
        r.setSize(width, height);
        r.setScissorTest(true);
        r.toneMapping = T.ACESFilmicToneMapping;
        r.toneMappingExposure = 1.025;
        r.shadowMap.enabled = true;
        r.shadowMap.type = T.PCFSoftShadowMap;
        document.querySelector("main").append(r.domElement);
        const constructors = {
          zx6r: () => makeNinjaZX6R().g,
          scooter: () => {
            const group = makeScooter();
            const rider = makeHeroRabbit();
            rider.userData.scooting = true;
            rider.position.y = .19;
            group.add(rider);
            rider.userData.grip(group.userData.handles);
            rider.userData.update(0,0,false);
            return group;
          },
          rabbit: makeHeroRabbit,
          mother: () => makeHeroRabbit({character:"mother"}),
          father: () => makeHeroRabbit({character:"father"}),
          butterfly: A.makeButterfly,
          horse: A.makeHorse,
          wheel: A.makeWheel,
          carousel: A.makeCarousel,
          coaster: A.makeCoaster,
          treehouse: A.makeTreehouse,
        };
        if (!constructors[id] && !["ride-lights", "boarding"].includes(id)) {
          const [
            land,
            castle,
            museum,
            market,
            courtyard,
            props,
            terrain,
            shuttle,
            room,
          ] = await Promise.all(
            [
              "/src/rebuilt/landmarks.js",
              "/src/rebuilt/rabbit-palace.js",
              "/src/rebuilt/petal-museum.js",
              "/src/rebuilt/market.js",
              "/src/rebuilt/courtyards.js",
              "/src/rebuilt/objects.js",
              "/src/rebuilt/garden.js",
              "/src/rebuilt/school-bus.js",
              "/src/rebuilt/salon-furniture.js",
            ].map((path) => import(path)),
          );
          Object.assign(constructors, {
            castle: land.makeCastle,
            salon: land.makeCastleRoom,
            museum: land.makeMuseum,
            atrium: land.makeMuseumRoom,
            shop: () => market.cottage(0),
            clock: market.clockKiosk,
            "garden-gate": courtyard.bunnyPavilion,
            pond: courtyard.fountainCourt,
            "salon-set": room.makeSalonFurniture,
            "music-box": props.musicCase,
            "heart-switch": market.wishSwitch,
            "paper-boat": props.paperBoat,
            "teapot-can": props.wateringCan,
            bus: () => {
              const root = shuttle.makeSchoolBus(terrain.groundY);
              root.userData.update(0);
              const body = root.userData.vehicle;
              body.removeFromParent();
              body.position.set(0, 0, 0);
              body.rotation.set(0, 0, 0);
              return body;
            },
            valley: terrain.makeLandscape,
            "blue-friend": () => castle.makeRooftopFriend(true),
            "pink-friend": () => castle.makeRooftopFriend(false),
          });
          for (const species of ["giraffe", "listener", "curler"])
            constructors[species] = () => {
              const g = new T.Group();
              museum.sculpture(g, 0, 0, 0, 1, species);
              return g;
            };
        }
        const scene = new T.Scene(),
          night = id === "ride-lights";
        scene.background = new T.Color(night ? 0x283c52 : 0xead9bd);
        const floor = new T.Mesh(
          new T.PlaneGeometry(240, 240),
          new T.MeshStandardMaterial({
            color: night ? 0x446070 : 0xdcceb7,
            roughness: 1,
          }),
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        scene.add(floor);
        const hemi = new T.HemisphereLight(
          night ? 0xc2d2ed : 0xfff4e2,
          night ? 0x688397 : 0xc6b49e,
          night ? 0.63 : 1.42,
        );
        scene.add(hemi);
        const key = new T.DirectionalLight(
          night ? 0xb8d3f2 : 0xffe8ca,
          night ? 0.84 : 2.43,
        );
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        key.shadow.normalBias = 0.012;
        key.shadow.bias = -0.00017;
        scene.add(key, key.target);
        const fill = new T.DirectionalLight(0xffe7c9, night ? 0.13 : 0.74);
        fill.position.set(3, 4, -4);
        scene.add(fill);
        for (let i = 0; i < views.length; i++) {
          const name =
            id === "boarding"
              ? ["wheel", "wheel", "carousel", "coaster"][i]
              : id === "ride-lights"
                ? ["wheel", "carousel", "treehouse", "coaster"][i]
                : id;
          const manager = T.DefaultLoadingManager;
          let started = false,
            complete;
          const loaded = new Promise((ok) => (complete = ok));
          manager.onStart = () => {
            started = true;
          };
          manager.onLoad = () => complete();
          const subject = constructors[name]();
          if (started) await loaded;
          if (id === "rabbit")
            subject.userData.update(
              i === 1 ? 0.23 : 1.2,
              i === 1 ? 1 : 0,
              i === 3,
            );
          else subject.userData.update?.(name === "butterfly" ? 0 : 0);
          if (id === "salon") subject.userData.setCutaway(true);
          subject.userData.setLightLevel?.(night ? 1 : 0.15);
          if (id === "boarding") subject.userData.setDoor(i === 0 ? 0 : 1, 0);
          scene.add(subject);
          subject.updateWorldMatrix(true, true);
          const b = new T.Box3().setFromObject(subject),
            size = b.getSize(new T.Vector3()),
            center = b.getCenter(new T.Vector3());
          const v = new T.PerspectiveCamera(34, perPanel / height, 0.017, 210),
            az = views[i][1],
            pitch =
              id === "salon" || id === "salon-set"
                ? 0.7
                : id === "valley"
                  ? 0.43
                  : id === "butterfly"
                    ? i === 1
                      ? 1.36
                      : 0.67
                    : id === "rabbit"
                      ? 0.062
                      : 0.185;
          const framing = Math.max(size.y * 1.18, size.x * 1.24, size.z * 1.24);
          const dist = framing / (2 * Math.tan((v.fov * Math.PI) / 360));
          const delta = new T.Vector3(
            Math.sin(az) * Math.cos(pitch),
            Math.sin(pitch),
            Math.cos(az) * Math.cos(pitch),
          );
          if (id === "boarding") {
            let eyeAt, look;
            if (i < 2) {
              eyeAt = [0.37, 2.1, 2.55];
              look = [0, 1.57, 0.13];
            } else if (i === 2) {
              eyeAt = [0.88, 1.81, 6.65];
              look = [0, 0.77, 3.85];
            } else {
              eyeAt = [1.73, 2.39, 5.63];
              look = [0.04, 1.67, 3.45];
            }
            v.position.set(...eyeAt);
            center.set(...look);
          } else {
            v.position.copy(center).addScaledVector(delta, dist);
          }
          if (id === "atrium") {
            const positions = [
                [0, 2.2, 5.7],
                [-5.7, 2.6, 3.8],
                [5.7, 3.4, -5.1],
                [0, 2.0, 4.1],
              ],
              targets = [
                [0, 2.7, -3.55],
                [0.4, 2.8, -3.3],
                [-1.0, 2.4, 0.1],
                [0, 5.3, -0.5],
              ];
            v.fov = 69;
            v.position.set(...positions[i]);
            center.set(...targets[i]);
            v.updateProjectionMatrix();
          } else if (id === "valley") {
            center.set(0, 2, -2);
            v.far = 550;
            v.position.copy(center).addScaledVector(delta, 104);
            v.updateProjectionMatrix();
          }
          v.lookAt(center);
          const shadowArea =
            id === "rabbit" || id === "butterfly" || id === "horse" ? 2 : 32;
          key.position
            .copy(center)
            .add(new T.Vector3(-0.55, 1.02, 0.8).multiplyScalar(shadowArea));
          key.target.position.copy(center);
          Object.assign(key.shadow.camera, {
            left: -shadowArea,
            right: shadowArea,
            top: shadowArea,
            bottom: -shadowArea,
            near: 0.01,
            far: shadowArea * 4.1,
          });
          key.shadow.camera.updateProjectionMatrix();
          floor.position.y =
            id === "rabbit" ? b.min.y - 0.0008 : b.min.y - 0.014;
          r.setScissor(i * perPanel, 0, perPanel, height);
          r.setViewport(i * perPanel, 0, perPanel, height);
          r.render(scene, v);
          scene.remove(subject);
        }
      },
      { id, title, views, perPanel, width, height },
    );
    const rendered = await page.screenshot({
      path: resolve(output, id + ".jpg"),
      quality: 92,
    });
    const webp = await page.evaluate(async (base64) => {
      const image = new Image();
      image.src = "data:image/jpeg;base64," + base64;
      await image.decode();
      const c = document.createElement("canvas");
      c.width = Math.min(image.width, 1800);
      c.height = Math.round((image.height * c.width) / image.width);
      c.getContext("2d").drawImage(image, 0, 0, c.width, c.height);
      return c.toDataURL("image/webp", 0.85).split(",")[1];
    }, rendered.toString("base64"));
    await writeFile(
      resolve(gallery, id + ".webp"),
      Buffer.from(webp, "base64"),
    );
    await page.close();
    if (faults.length) throw Error(id + ": " + faults.join("\n"));
    console.log(id + ".jpg");
  }
} finally {
  await browser.close();
  server.close();
}

const available = new Map();
for (const [id, title] of sets) {
  try {
    await access(resolve(output, id + ".jpg"));
  } catch {
    continue;
  }
  try {
    await access(resolve(gallery, id + ".webp"));
    available.set(id, title);
  } catch {}
}
const sections = Object.entries(catalogGroups)
  .map(
    ([group, ids]) =>
      "<section><h2>" +
      group +
      "</h2><div>" +
      ids
        .filter((id) => available.has(id))
        .map(
          (id) =>
            '<a href="' +
            id +
            '.webp"><img src="' +
            id +
            '.webp" width="1600" height="510" loading="lazy" alt="' +
            available.get(id) +
            '的多视角实机模型图"></a>',
        )
        .join("") +
      "</div></section>",
  )
  .join("");
await writeFile(
  resolve(gallery, "index.html"),
  '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Zoo Topia 动物乌托邦 · 模型图册</title><style>*{box-sizing:border-box}body{margin:0 auto;max-width:1440px;padding:32px clamp(16px,4vw,70px) 64px;color:#28473c;background:#f5efe2;font:16px system-ui,sans-serif}header{display:flex;align-items:center;justify-content:space-between}h1{font:600 clamp(28px,4vw,48px) Georgia,"Songti SC",serif}h2{font-size:20px;font-weight:550;margin:32px 0 12px}a{color:inherit}section div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:14px}section a{display:flex;background:#f7edde;align-items:center;border-radius:8px;overflow:hidden}img{width:100%;height:auto;display:block}</style><header><h1>模型图册</h1><a href="/">回到乐园</a></header>' +
    sections +
    "</html>",
);
