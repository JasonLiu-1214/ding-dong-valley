import {makeFlowerCart,seedNames} from "./flower-cart.js";
import {flowerPictures, flowerTool} from "../flower-tools.js";
import {markChoice} from "../play-pictures.js";
import {makeCableRoute} from "./cable-route.js";
import {groundY,shellPort} from "./garden-terrain.js";
import {makeStarScope,makeTelescope} from "./star-scope.js";
import {habitats, makePondHatch} from "./pond-hatch.js";
import {makeSnowFriend} from "./snow-friend.js";
import {makeKiteMeadow} from "./kite-meadow.js";
import * as T from "three";
import {
  v,
  finish,
  piece,
  lathe,
  ring,
  wire,
  oval,
  box,
  bake,
} from "./craft.js";
import { paperBoat } from "./objects.js";
const brass = finish("#bb995a", 0.51, 0.35);
const notes = [523.25, 587.33, 659.25, 783.99],
  names = ["桃花杯", "柳叶杯", "蓝铃杯", "金盏杯"];
const colors = ["#d5828b", "#71a185", "#75a7c7", "#dca84d"];
export const newStamps = [
  ["motorferry","双岬号过海骑士","ship"],
  ["squirrel","红松鼠的冬粮","leaf"],
  ["sailplane","山谷滑翔员","wind"],
  ["sandcastle","月牙湾造堡师","castle"],
  ["harbourpilot","海湾小船长","ship"],
  ["reefsub","海底观察员","fish"],
  ["millgarden","溪谷引水师","flower-2"],
  ["papersnow","雪花剪纸师","snowflake"],
  ["promenade","海湾甲板探险家","ship"],
  ["mirrors","万花窗工匠","sparkles"],
  ["sailboat","海风小舵手","sailboat"],
  ["butterflies","蝴蝶观察员","flower-2"],
  ["orchardtrain","果园送货员","rail"],
  ["iceskate","冰上画家","snowflake"],
  ["cablecar","四季缆车乘客","mountain"],
  ["flotilla","荷灯领航员","sailboat"],
  ["beacon","海湾灯语师","sun"],
  ["seaplane","海湾飞行邮差","plane"],
  ["whalewatch","观鲸记录员","ship"],
  ["fireduet","萤火合奏家","music-2"],
  ["skywriter","云上小画家","plane"],
  ["canallock","小小船闸员","ship"],
  ["snowsled","雪谷滑行家","snowflake"],
  ["paperglider","纸翼试飞员","plane"],
  ["flowercart","花车园艺师","flower-2"],
  ["shellcove","海湾守灯人","shell"],
  ["stargaze","极光观星员","moon-star"],
  ["woodrail","果园小站长","rail"],
  ["pond","溪底观察员","fish"],
  ["kite","山风送铃","wind"],
  ["snowfriend","雪地朋友","snowflake"],
  ["teatune", "茶杯小乐师", "music-2"],
  ["regatta", "花溪领航员", "sailboat"],
  ["vitrail", "彩窗修复师", "star"],
];
export const stationNames = {
  motorferry:"骑摩托坐渡轮",squirrel:"红松鼠的藏果林",sailplane:"云雀号山谷滑翔",sandcastle:"月牙湾沙堡滩",harbourpilot:"云汐号靠泊小船长",reefsub:"泡泡号海底潜航",millgarden:"溪谷水车园",papersnow:"雪花剪纸屋",promenade:"海湾游轮漫步",mirrors:"博物馆万花筒",sailboat:"海湾小帆船",butterflies:"蝴蝶的玻璃花房",orchardtrain:"坐我的果园小火车",iceskate:"松铃冰刀画",cablecar:"四季山谷缆车",flotilla:"海湾星灯船会",beacon:"我的灯塔灯语",seaplane:"水上飞机送邮包",whalewatch:"乘游轮去看鲸",fireduet:"萤火合奏台",skywriter:"飞机画天空",canallock:"游轮过船闸",snowsled:"雪谷双道雪橇",paperglider:"纸飞机试飞场",flowercart:"我的小花车",shellcove:"贝壳湾渡船",stargaze:"极光寻星台",pond:"溪底观察舱",woodrail:"木轨小火车",
  kite:"风铃风筝",
  snowfriend:"雪地朋友",
  teatune: "茶杯合奏",
  regatta: "花溪划船",
  vitrail: "拼一扇花窗",
};
export const lockTableStop=[-4.05,19.28];
function lockTable(parent){
 const g=new T.Group(),x=lockTableStop[0],z=lockTableStop[1]-1.02;
 for(const px of [-.65,.65])for(const pz of [-.31,.31])box(g,0x8f7352,px,.33,pz,.11,.65,.11);
 box(g,0xc99f6b,0,.66,0,1.62,.14,.82);
 for(const sign of [-1,1]){
   const h=sign<0?.76:.87;box(g,0x8eb2a6,sign*.50,h,0,.56,.056,.43);
   for(const side of [-1,1])box(g,0xb7aa90,sign*.5,h+.013,side*.24,.58,.13,.073);
   box(g,0x7b654b,sign*.29,.86,0,.038,.23,.42);
   ring(g,sign<0?0x638b92:0xb66c51,sign*.43,.90,.29,.084,.014);
   box(g,0x94734f,sign*.43,.85,.28,.028,.21,.034);
 }
 box(g,0x75a7a3,0,.786,0,.53,.065,.42);
 oval(g,0x497e72,0,.837,0,.18,.049,.073);box(g,0xf0d9ac,-.012,.9,0,.17,.075,.094);
 box(g,0xa9684c,0,.943,0,.19,.024,.105);
 const model=bake(g);model.position.set(x,groundY(x,z),z);parent.add(model);
}
function ferryPier(parent) {
  const [x,z]=shellPort, y=groundY(x,z);
  const pier=new T.Group();
  for (let i=0;i<9;i++)
    box(pier, i%3 ? 0xb99a76 : 0xc8ac83,0,-.074,-.54-i*.196,1.46,.093,.184);
  for (const px of [-.69,.69])for(const pz of [-.65,-2.03])
    lathe(pier,0x937755,px,-1.32,pz,[[.062,0],[.062,1.66],[.042,1.70]],10);
  const signX=.9;
  box(pier,0x936f54,signX,.53,-.32,.082,1.11,.082);
  box(pier,0x578780,signX,1.03,-.32,.73,.56,.085);
  for (const side of [-1,1])for(let i=-3;i<=3;i++){
    const a=i*.204;
    oval(pier,0xffdfaa,signX+Math.sin(a)*.129,1.022+Math.cos(a)*.049,-.32+side*.059,.03,.14,.014).rotation.z=-a;
  }
  const mesh=bake(pier);
  mesh.name="贝壳湾渡口";
  mesh.position.set(x,y,z);
  parent.add(mesh);
}
function porcelain(i) {
  const g = new T.Group(),
    body = finish(colors[i], 0.11, 0.33);
  lathe(
    g,
    body,
    0,
    0,
    0,
    [
      [0.001, 0.025],
      [0.148, 0.025],
      [0.181, 0.048],
      [0.164, 0.059],
      [0.11, 0.06],
      [0.087, 0.075],
      [0.092, 0.105],
      [0.125, 0.135],
      [0.141, 0.205],
      [0.137, 0.255],
      [0.128, 0.258],
      [0.122, 0.198],
      [0.101, 0.135],
      [0.065, 0.109],
      [0, 0.109],
    ],
    32,
  );
  ring(g, brass, 0, 0.257, 0, 0.132, 0.007, true);
  ring(g, brass, 0, 0.052, 0, 0.166, 0.006, true);
  const handle = ring(g, body, 0.136, 0.18, 0, 0.06, 0.015);
  handle.scale.set(0.84, 1, 1);
  lathe(
    g,
    finish("#ae7950", 0.09, 0.24),
    0,
    0.203,
    0,
    [
      [0, 0],
      [0.119, 0],
      [0.121, 0.002],
    ],
    28,
  );
  for (let j = 0; j < 5; j++) {
    const a = (j * Math.PI * 2) / 5;
    oval(
      g,
      "#f7dea3",
      0.124 * Math.sin(a),
      0.153,
      0.124 * Math.cos(a),
      0.014,
      0.023,
      0.014,
    );
  }
  return bake(g);
}
function makeTea(house) {
  const root = new T.Group();
  root.position.set(-0.42, 0.83, 0.23);
  house.add(root);
  const tray = lathe(
    root,
    "#7c5a43",
    0,
    0,
    0,
    [
      [0, 0.0],
      [0.97, 0.0],
      [1, 0.011],
      [0.99, 0.038],
      [0.91, 0.048],
      [0, 0.04],
    ],
    48,
  );
  tray.scale.z = 0.34;
  const cups = names.map((name, i) => {
    const cup = porcelain(i);
    cup.position.set((i - 1.5) * 0.43, 0.045, -0.035 * Math.cos(i * 2));
    cup.name = name;
    root.add(cup);
    return cup;
  });
  return { root, cups };
}
function petalShape() {
  const sh = new T.Shape();
  sh.moveTo(0, -0.28);
  sh.bezierCurveTo(-0.15, -0.12, -0.23, 0.035, -0.18, 0.16);
  sh.bezierCurveTo(-0.15, 0.28, -0.07, 0.329, 0, 0.37);
  sh.bezierCurveTo(0.16, 0.24, 0.24, 0.125, 0.175, 0.004);
  sh.quadraticCurveTo(0.1, -0.15, 0, -0.28);
  return sh;
}
function makeWindow(museum) {
  const root = new T.Group();
  root.position.set(-2.05, 2.2, -1.6);
  museum.add(root);
  const frame = new T.Group();
  root.add(frame);
  lathe(
    frame,
    "#7a6a54",
    0,
    -1.93,
    0,
    [
      [0, 0.01],
      [0.78, 0.01],
      [0.72, 0.13],
      [0.24, 0.2],
      [0.16, 0.24],
      [0.117, 1.0],
    ],
    32,
  );
  box(frame, "#316961", 0, 0, -0.085, 1.88, 1.88, 0.12);
  const tiles = [];
  for (let i = 0; i < 4; i++) {
    const x = i % 2 ? 0.44 : -0.44,
      y = i < 2 ? 0.44 : -0.44;
    const tile = new T.Group();
    tile.position.set(x, y, 0.016);
    root.add(tile);
    tiles.push(tile);
    const backing = finish(
      ["#b8d3c6", "#ecc6b0", "#c9c5df", "#eed7a3"][i],
      0.18,
      0.31,
    );
    box(tile, backing, 0, 0, 0, 0.837, 0.837, 0.052);
    for (const a of [-1, 1]) {
      box(tile, brass, a * 0.402, 0, 0.033, 0.018, 0.806, 0.014);
      box(tile, brass, 0, a * 0.403, 0.034, 0.805, 0.018, 0.014);
    }
    const petal = new T.Group();
    tile.add(petal);
    petal.rotation.z = Math.atan2(-x, y); // point starts at the center seam and fans towards the outside.
    const sh = petalShape(),
      path = sh.getPoints(32);
    piece(
      petal,
      new T.ExtrudeGeometry(sh, {
        depth: 0.018,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.006,
        bevelSegments: 2,
      }),
      finish(colors[i], 0.13, 0.29),
      0,
      0,
      0.059,
    );
    wire(
      petal,
      brass,
      path.map((p) => [p.x, p.y, 0.095]),
      0.011,
    );
    wire(
      petal,
      brass,
      [
        [0, -0.53, 0.086],
        [0, -0.23, 0.097],
        [-0.009, 0.04, 0.1],
        [0, 0.275, 0.095],
      ],
      0.014,
    );
    for (const s of [-1, 1])
      wire(
        petal,
        brass,
        [
          [0, -0.13, 0.1],
          [s * 0.075, -0.005, 0.101],
          [s * 0.14, 0.089, 0.1],
        ],
        0.009,
      );
  }
  for (const a of [-1, 1]) {
    box(frame, brass, a * 0.895, 0, 0.02, 0.055, 1.8, 0.12);
    box(frame, brass, 0, a * 0.895, 0.02, 1.78, 0.055, 0.12);
  }
  oval(frame, brass, 0, 0, 0.127, 0.097, 0.097, 0.041);
  return { root, tiles };
}
function makeCourse(outdoors, riverZ) {
  const root = new T.Group(),
    boat = paperBoat();
  boat.scale.setScalar(0.83);
  root.add(boat);
  const marks = [];
  for (let i = 0; i < 3; i++) {
    const gate = new T.Group();
    root.add(gate);
    for (const s of [-1, 1]) {
      lathe(
        gate,
        "#6b6455",
        0,
        0,
        s * 0.48,
        [
          [0.09, -0.06],
          [0.105, 0.03],
          [0.035, 0.09],
          [0.026, 0.6],
        ],
        16,
      );
      oval(gate, colors[i], 0, 0.63, s * 0.48, 0.069, 0.099, 0.069);
    }
    wire(
      gate,
      brass,
      [
        [0, 0.53, -0.48],
        [0, 0.91, -0.29],
        [0, 1.01, 0],
        [0, 0.91, 0.29],
        [0, 0.53, 0.48],
      ],
      0.022,
    );
    marks.push(gate);
  }
  outdoors.add(root);
  root.visible = false;
  return { root, boat, marks, riverZ };
}
function shuffled() {
  return Math.floor(Math.random() * 4);
}
export function makePlayStations({
  house,
  museum,
  outdoors,
  riverZ,
  avatar,
  hud,
  tone,
  stamp,
  refresh,
  say,
  spark,
  gesture,
  getPhoto,
  vehicleCall,cutCamera,openLanternAtCove,playSample,scopeSky, readSky, backdrop,showPanel,closePanel,
  hasPhoto,festivalFlag,visitInvitation,letSnow,openIceRink,openSideGame,
  takePhoto,
}) {
  const tea = makeTea(house),
    window = makeWindow(museum),
    course = makeCourse(outdoors, riverZ);
  lockTable(outdoors);ferryPier(outdoors);makePondHatch(outdoors);makeTelescope(outdoors);
  const cableRoute=makeCableRoute(outdoors);
  const sceneFactories = new Map();
  const sceneImports = {
    motorferry:()=>import("./ferry-ride.js").then(m=>m.makeFerryRide),
    squirrel:()=>import("./squirrel-hollow.js").then(m=>m.squirrelHollow),
    sailplane:()=>import("./soaring-club.js").then(m=>m.makeSoaringClub),
    sandcastle:()=>import("./sandcastle-beach.js").then(m=>m.sandcastleBeach),
    harbourpilot:()=>import("./harbour-captain.js").then(m=>m.makeHarbourCaptain),
    reefsub:()=>import("./reef-expedition.js").then(m=>m.makeReefExpedition),
    millgarden:()=>import("./mill-garden.js").then(m=>m.makeMillGarden),
    papersnow:()=>import("./snow-paper-studio.js").then(m=>m.makeSnowPaperStudio),
    promenade:()=>import("./promenade-cruise.js").then(m=>m.makePromenadeCruise),
    mirrors:()=>import("./mirror-workshop.js").then(m=>m.makeMirrorWorkshop),
    sailboat:()=>import("./sailing-club.js").then(m=>m.makeSailingClub),
    butterflies:()=>import("./butterfly-study.js").then(m=>m.butterflyStudy),
    orchardtrain:()=>import("./orchard-train.js").then(m=>({build:m.makeOrchardTrain,readLayout:m.readTrack})),
    iceskate:()=>import("./ice-dance.js").then(m=>m.makeIceDance),
    cablecar:()=>import("./season-tram.js").then(m=>m.makeSeasonTram),
    flotilla:()=>import("./festival-flotilla.js").then(m=>m.makeFestivalFlotilla),
    beacon:()=>import("./lantern-room.js").then(m=>m.makeLanternRoom),
    seaplane:()=>import("./seaplane.js").then(m=>m.makeSeaplane),
    whalewatch:()=>import("./whale-watch.js").then(m=>m.makeWhaleWatch),
    fireduet: () => import("./firefly-duet.js").then(m=>m.makeFireflyDuet),
    skywriter: () => import("./skywriting.js").then(m=>m.makeSkywriting),
    canallock: () => import("./canal-lock.js").then(m=>m.makeCanalLock),
    snowsled: () => import("./snow-sled.js").then(m=>m.makeSnowSled),
    paperglider: () => import("./paper-glider.js").then(m=>m.makePaperGlider),
    shellcove: () => import("./shell-cove.js").then(m=>m.makeShellCove),
    woodrail: () => import("./wood-rail.js").then(m=>m.makeWoodRail),
    pond: () => import("./pond-survey.js").then(m=>m.makePondSurvey),
  };
  function prepare(id) {
    if (!sceneImports[id] || sceneFactories.has(id)) return null;
    return sceneImports[id]().then(factory=>sceneFactories.set(id, factory));
  }
  const flowerCart=makeFlowerCart(outdoors,{hint:feedback,refresh,tone,stamp,photo:takePhoto});
  let ferry,squirrels,soar,sand,captain,reef,mill,paperSnow,promenade,mirrors,sailing,study, orchard, orchardLayout, survey, railway, scope, cove, glider, sled, lock, writer, duet,whales,seaplane,lantern,flotilla,tram,ice,previousWorld=null,activeWorld=null;
  const controls = document.getElementById("gamekeys");
  let state = null, kite = null;
  const snowFriend=makeSnowFriend(outdoors,{
    progress:(part,pct)=>feedback((part==="body"?"滚个大雪球做肚子":"滚个小雪球做脑袋")+" · "+pct+"%"),
    decorate:()=>{
      feedback("给雪人选帽子和围巾");
      buttons([
        ["换帽子",()=>feedback(snowFriend.changeHat())],
        ["换围巾",()=>feedback(snowFriend.changeScarf())],
        ["摆好雪人",()=>{
          if(snowFriend.save())mark("snowfriend");
          else feedback("浏览器没能保存，雪人还在这里");
        }],
      ]);
    },
  });
  function feedback(msg) {
    hud(msg);
  }
  function buttons(list) {
    controls.replaceChildren();
    controls.classList.remove("swallow-stages");
    controls.hidden = !list.length;
    list.forEach(([name, fn, color], i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      b.setAttribute("aria-label", name);
      b.dataset.choice = String(i);
      markChoice(b, state?.id, i, name);
      if (color) b.style.setProperty("--choice", color);
      b.onclick = fn;
      controls.append(b);
    });
  }
  function mark(id) {
    state.done = true;
    stamp(id);
    tone(785);
    tone(1046, 0.17, 0.65);
    gesture("cheer", 1.2);
    buttons([]);
    feedback(
      {
        stargaze: "三幅星图都点亮啦，极光观星员章已收入手册！",
        pond: "三位溪底朋友的照片都收进手册啦！",
        snowfriend: "你的雪人住在小院里啦！",
        kite: "三个风铃都响啦，山风送铃章已收入手册！",
        teatune: "杯子唱完了，茶杯小乐师盖章！",
        regatta: "三座花门都通过了，纸船靠岸啦！",
        vitrail: "四片玻璃拼成了花，彩窗亮啦！",
      }[id],
    );
    refresh();
  }
  function playPhrase() {
    const s = state;
    if (!s || s.id !== "teatune" || s.done) return;
    s.listening = true;
    s.tick = -0.36;
    s.cursor = 0;
    s.input = 0;
    s.wrong = false;
    s.pause = 0;
    s.retry = 0;
    feedback("听旋律，看哪几只杯子依次亮起来");
  }
  function pressCup(i) {
    const s = state;
    if (!s || s.done || s.listening) return;
    pulse(i);
    if (i !== s.seq[s.input]) {
      s.wrong = true;
      feedback("再听一次，先找第一只发亮的杯子");
      s.retry = 0.84;
      return;
    }
    s.input++;
    if (s.input === s.seq.length) {
      if (s.round === 3) {
        mark("teatune");
        return;
      }
      s.round++;
      s.seq.push((s.seq.at(-1) + 1 + Math.floor(Math.random() * 3)) % 4);
      s.listening = true;
      s.pause = 0.92;
      feedback("接对了！下一句多一个音");
    } else feedback("接着敲 · " + s.input + " / " + s.seq.length);
  }
  function pulse(i) {
    state.pulses[i] = 0.47;
    tone(notes[i], 0, 0.62);
    spark(tea.cups[i].getWorldPosition(v()).add(v(0, 0.28, 0)), 4);
    gesture("reach", 0.33);
  }
  function paintGlass() {
    for (const [i, b] of [...controls.children].entries())
      b.setAttribute("aria-pressed", String(state.turn[i] === 0));
  }
  function tileTurn(i) {
    const s = state;
    if (s.done) return;
    s.turn[i] = (s.turn[i] + 1) % 4;
    s.rot[i] += Math.PI / 2;
    tone(notes[i], 0, 0.22);
    gesture("reach", 0.3);
    paintGlass();
    const count = s.turn.filter((v) => v === 0).length;
    feedback("让四根金色花茎在中央相接 · " + count + " / 4");
    if (count === 4) {
      spark(window.root.position.clone(), 32);
      mark("vitrail");
    }
  }
  const laneNames = ["左航道", "中航道", "右航道"];
  const stations = [10.6, 6.3, -1.45, -8.0];
  const laneOffset = (lane) => (1 - lane) * 0.77;
  function changeLane(n) {
    if (state.done || state.rowing) return;
    state.lane = Math.max(0, Math.min(2, n));
    paintLane();
  }
  function paintLane() {
    [...controls.children].forEach((b, i) => {
      if (i < 3) b.setAttribute("aria-pressed", String(i === state.lane));
    });
  }
  function paddle() {
    if (state.done || state.rowing) return;
    if (state.lane !== state.order[state.gate]) {
      feedback(
        "这道花门在" + laneNames[state.order[state.gate]] + "，换条航道试试",
      );
      tone(330, 0, 0.22);
      return;
    }
    state.rowing = true;
    state.progress = 0;
    feedback("划呀划，穿过花门！");
    gesture("wave", 0.66);
    tone(523, 0, 0.45);
  }
  function selectHabitat(i) {
    survey.select(i);
    habitats.forEach((h, j) => {
      const b = controls.children[j];
      b.setAttribute("aria-pressed", String(i === j));
      b.textContent = h.spot + (hasPhoto(h.photo) ? " ✓" : "");
    });
    const count = habitats.filter(h => hasPhoto(h.photo)).length;
    feedback(survey.habitat.spot + " · 找找" + survey.habitat.animal + "　" + count + " / 3");
  }
  function shootPond() {
    if (state?.id !== "pond" || state.done) return;
    if (!survey.ready) { say("等观察窗停稳，再拍一张"); return; }
    takePhoto(survey.habitat.photo);
  }
  function pondSaved() {
    if (habitats.every(h => hasPhoto(h.photo))) mark("pond");
    else selectHabitat(survey.index);
  }
  function enterLantern(){
    lantern??=sceneFactories.get("beacon")({backdrop,readSky,cutCamera,hint:feedback,refresh,stamp,photo:takePhoto,tone});
    previousWorld=activeWorld;activeWorld=lantern;
    buttons(Array.from({length:6},(_,i)=>[String(i+1),()=>lantern.slot(i)]));
    [...controls.children].forEach((b,i)=>{b.dataset.lampSlot=String(i);b.setAttribute("aria-label","第"+(i+1)+"扇灯窗");});
    lantern.start();
  }
  function coveDoor(){buttons([["打开灯室",openLanternAtCove],["去海湾扬帆",()=>openSideGame("sailboat")],["登上海湾游轮",()=>openSideGame("promenade")],["去沙滩堆沙堡",()=>openSideGame("sandcastle")]]);}
  function returnToBalcony(){
    if(previousWorld!==cove||!previousWorld)return;
    activeWorld=previousWorld;previousWorld=null;coveDoor();cutCamera();feedback("回到贝壳湾灯塔");refresh();
  }
  function start(id,summit=false) {
    stop();
    state = { id, done: false };
    if(id==="motorferry"){
      ferry??=sceneFactories.get(id)({avatar,backdrop,readSky,refresh,hint:feedback,tone,stamp,photo:takePhoto,showPanel,closePanel,openSideGame});
      activeWorld=ferry;
      buttons([["前轮绑带",()=>ferry.tie("front")],["后轮绑带",()=>ferry.tie("rear")],["拍过海明信片",ferry.snap],["带上岛邮袋",ferry.post]]);
      ferry.start();
    }
    if(id==="squirrel"){
      squirrels??=sceneFactories.get(id)({refresh,hint:feedback,tone,stamp,photo:takePhoto,getPhoto,showPanel,closePanel});
      activeWorld=squirrels;
      buttons([["藏果手记",squirrels.notebook],["请松鼠带路",squirrels.assist],["拍松鼠观察照",squirrels.shot]]);
      squirrels.start();
    }
    if(id==="sailplane"){
      soar??=sceneFactories.get(id)({avatar,backdrop,readSky,hint:feedback,tone,refresh,stamp,photo:takePhoto,showPanel,closePanel});
      activeWorld=soar;
      buttons([["滑翔航图",soar.chart],["向阳草甸盘旋",()=>soar.guide(0)],["枫林山脊盘旋",()=>soar.guide(1)],["翼面减速板",soar.brake]]);
      soar.start();
    }
    if(id==="sandcastle"){
      sand??=sceneFactories.get(id)({backdrop,readSky,refresh,hint:feedback,tone,stamp,photo:takePhoto,showPanel,closePanel});
      activeWorld=sand;
      buttons([["挖水沟",()=>sand.choose(0)],["倒扣沙桶",()=>sand.choose(1)],["印贝壳",()=>sand.choose(2)],["抹平沙面",()=>sand.choose(3)],["撤回上一步",sand.undo],["帮我接一段水沟",sand.guide],["我的沙堡图",sand.chart],["叶子船",sand.leafBook]]);
      sand.start();
    }
    if(id==="harbourpilot"){
      captain??=sceneFactories.get(id)({avatar,backdrop,readSky,refresh,hint:feedback,tone,stamp,photo:takePhoto,showPanel,closePanel});
      activeWorld=captain;
      buttons([["靠泊航图",captain.chart],["车钟",captain.selectEngine],["向左侧推",()=>captain.nudge(-1)],["向右侧推",()=>captain.nudge(1)],["请领航员带路",captain.assist],["鸣船笛",()=>{captain.horn();vehicleCall?.("horn");}]]);
      captain.start();
    }
    if(id==="reefsub"){
      reef??=sceneFactories.get(id)({avatar,refresh,hint:feedback,tone,stamp,showPanel,closePanel,photo:takePhoto,getPhoto,readSky});
      activeWorld=reef;
      buttons([["潜航海图",reef.book],["调桨",reef.gear],["打开观察窗",reef.observe],["自己掌舵",reef.steer]]);
      reef.start();
    }
    if(id==="millgarden"){
      mill??=sceneFactories.get(id)({refresh,hint:feedback,tone,stamp,showPanel,photo:takePhoto});
      activeWorld=mill;
      buttons([["换水槽形状",mill.replace],["调闸门",mill.gate],["帮我接一段",mill.help],["我的水道图",mill.book],["拍花园明信片",mill.snap],["看看花圃",mill.visitFlower]]);
      mill.start();
    }
    if(id==="papersnow"){
      paperSnow??=sceneFactories.get(id)({refresh,hint:feedback,tone,stamp,showPanel,closePanel,letSnow});
      activeWorld=paperSnow;
      buttons([...[ "圆孔","三角","月牙","柳叶" ].map((name,i)=>[name,()=>paperSnow.select(i)]),["剪口大小",paperSnow.changeSize],["撤回一剪",paperSnow.undo],["换纸色",paperSnow.color],["我的雪花册",paperSnow.book],["让它飘进乐园",paperSnow.apply]]);
      paperSnow.start();
    }
    if(id==="promenade"){
      promenade??=sceneFactories.get(id)(avatar,{openBridge:()=>openSideGame("harbourpilot"),boardSub:()=>openSideGame("reefsub"),backdrop,readSky,hint:feedback,refresh,stamp,photo:takePhoto,tone,cutCamera});
      activeWorld=promenade;
      buttons([["去船头",()=>promenade.go(0)],["去船尾",()=>promenade.go(1)],["上观景台",()=>promenade.go(2)],["出港航行",promenade.sail],["拍甲板明信片",promenade.snap],["调望远镜倍率",promenade.zoom],["找伴船的海鸟",promenade.subject],["登上观察潜艇",()=>openSideGame("reefsub")],["去驾驶台",()=>openSideGame("harbourpilot")]]);
      promenade.start();
    }
    if(id==="mirrors"){
      mirrors??=sceneFactories.get(id)(museum.userData.mirrorExhibit,{refresh,hint:feedback,stamp,tone,showPanel,closePanel,cutCamera,photo:takePhoto});
      activeWorld=mirrors;
      buttons([...[4,6,8].map(n=>[n+"瓣",()=>mirrors.setMirrors(n)]),...mirrors.names.map((n,i)=>["放"+n,()=>mirrors.add(i)]),["取出一片",mirrors.remove],["轻轻摇",mirrors.shake],["定住花纹",mirrors.freeze],["我的万花窗",mirrors.book],["看看彩光",mirrors.light]]);
      mirrors.start();
    }
    if(id==="sailboat"){
      sailing??=sceneFactories.get(id)(avatar,{backdrop,readSky,hint:feedback,refresh,stamp,photo:takePhoto,tone,cutCamera,showPanel});
      activeWorld=sailing;
      buttons([...sailing.routes.map((n,i)=>[n,()=>sailing.select(i)]),...sailing.styles.map((n,i)=>[n,()=>sailing.setStyle(i)]),["收一点帆",()=>sailing.changeSheet(-1)],["放一点帆",()=>sailing.changeSheet(1)],["自动调帆",sailing.autoSheet],["我的航海图",sailing.log],["拍返航合影",sailing.snap],["换一侧看",sailing.swapSide]]);
      sailing.start();
    }
    if(id==="butterflies"){
      study??=sceneFactories.get(id)({getPhoto,photo:takePhoto,showPanel,closePanel,refresh,hint:feedback,stamp,tone,cutCamera,visitor:(kind,visit)=>{
        flowerCart.invite(kind);if(visit)openSideGame("flowercart");
      }});
      activeWorld=study;
      buttons([["帝王蝶",()=>study.select(0)],["黑凤蝶",()=>study.select(1)],...["卵","幼虫","蛹","成蝶"].map((name,i)=>[name,()=>study.inspect(i)]),["下一盆",study.advance],["打开观察册",study.notebook],["定格观察",study.toggle],["虚化背景",study.toggleFocus]]);
      study.start();
    }
    if(id==="orchardtrain"){
      const layout=Array.isArray(summit)?summit:undefined;
      const saved=layout??sceneFactories.get(id).readLayout();
      const signature=saved.join();
      if(!orchard||orchardLayout!==signature){
        orchard=sceneFactories.get(id).build(avatar,{backdrop,readSky,stamp,photo:takePhoto,hint:feedback,refresh,cutCamera,tone},saved);
        orchardLayout=signature;
      }
      activeWorld=orchard;buttons([["一篮苹果",()=>orchard.load(0)],["一篮梨",()=>orchard.load(1)],["取回一篮",orchard.undo],["换车速",orchard.faster],["拉响汽笛",orchard.whistle],["回到搭轨桌",()=>openSideGame("woodrail")],["拍送货合影",orchard.snap]]);
      orchard.start();
    }
    if(id==="iceskate"){
      ice??=sceneFactories.get(id)(avatar,{hint:feedback,refresh,stamp,photo:takePhoto,tone,showPanel,closePanel,cutCamera});
      activeWorld=ice;
      buttons([
        ...ice.names.map((name, i) => [name, () => ice.setMode(i)]),
        ["我的冰刀画", ice.album],
        ["收进冰刀画", ice.save],
        ["拍冰场合影", ice.snap],
        ["换条路线", () => ice.setMode(ice.mode)],
        ["俯视冰场", ice.toggleView],
      ]);
      ice.start();
    }
    if(id==="cablecar"){
      tram??=sceneFactories.get(id)(cableRoute,avatar,{hint:feedback,refresh,cutCamera,tone,stamp,photo:takePhoto,readSky,scopeSky});
      activeWorld=tram;buttons([...tram.moods.map((m,i)=>[m.name,()=>tram.mood(i)]),["拍空中明信片",tram.snap]]);
      tram.start(summit);
    }
    if(id==="flotilla"){
      flotilla??=sceneFactories.get(id)({hint:feedback,refresh,stamp,photo:takePhoto,tone,cutCamera,showPanel,visit:visitInvitation,unlocked:festivalFlag});
      activeWorld=flotilla;
      buttons([...flotilla.names.map((name,i)=>[name,()=>flotilla.choose(i)]),["船会请柬",flotilla.invite],["拍灯会明信片",flotilla.snap],["回码头换船",flotilla.dock]]);
      flotilla.start();
    }
    if(id==="beacon")enterLantern();
    if(id==="seaplane"){
      seaplane??=sceneFactories.get(id)(avatar,{backdrop,readSky,cutCamera,hint:feedback,refresh,stamp,photo:takePhoto,tone,showPanel,closePanel,openSideGame});
      activeWorld=seaplane;
      buttons([...seaplane.routes.map((route,i)=>[route.name,()=>seaplane.select(i)]),["收小油门",()=>seaplane.throttle(-1)],["加大油门",()=>seaplane.throttle(1)],["进驾驶舱",seaplane.changeView],["岛邮投递簿",seaplane.book],["海湾飞行图",seaplane.chart],["机腹观察镜",seaplane.flightLens],["拍地标观察照",seaplane.shutter]]);
      seaplane.start();
    }
    if(id==="whalewatch"){
      whales??=sceneFactories.get(id)(avatar,{backdrop,readSky,showPanel,getPhoto,cutCamera,hint:feedback,refresh,stamp,photo:takePhoto});
      activeWorld=whales;
      buttons([...whales.sites.map((s,i)=>[s.name,()=>whales.to(i)]),["翻开手记",()=>whales.scoped?whales.setScope():whales.book()]]);
      whales.start();
    }
    if(id==="fireduet"){
      duet??=sceneFactories.get(id)({play:playSample,hint:feedback,refresh,stamp,showPanel,closePanel});
      activeWorld=duet;
      buttons([...duet.names.map((name,i)=>[name,()=>duet.hit(i)]),["重听上次合奏",duet.replay],["换首曲子",duet.options]]);
      for(const [i,b] of [...controls.children].slice(0,2).entries()){
        b.classList.add("duet-pad");b.style.setProperty("--choice",i?"#88bca7":"#da9c84");
        b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();duet.hit(i);};
        b.onclick=e=>{if(!e.detail)duet.hit(i);};
      }
      duet.start();
    }
    if(id==="skywriter"){
      writer??=sceneFactories.get(id)(avatar,{backdrop,showPanel,closePanel,hint:feedback,refresh,tone,stamp,photo:takePhoto});
      activeWorld=writer;
      buttons([["改画路线",writer.edit]]);writer.start();
    }
    if(id==="canallock"){
      lock??=sceneFactories.get(id)(avatar,{backdrop,hint:feedback,refresh,tone,stamp,photo:takePhoto});
      activeWorld=lock;
      buttons([...lock.names,"上船看看"].map((name,i)=>[name,()=>lock.control(i)]));lock.start();
    }
    if(id==="snowsled"){
      sled??=sceneFactories.get(id)(avatar,{hint:feedback,refresh,tone,stamp,photo:takePhoto});
      activeWorld=sled;
      buttons([...sled.names.map((name,i)=>[name,()=>sled.choose(i)]),["喝一口可可",sled.sip],["去松铃冰场",openIceRink]]);sled.start();
    }
    if(id==="paperglider"){
      glider??=sceneFactories.get(id)({backdrop,hint:feedback,refresh,tone,stamp,photo:takePhoto});
      activeWorld=glider;
      buttons(glider.names.map((name,i)=>[name,()=>glider.choose(i)]));glider.start();
    }
    if(id==="flowercart"){
      buttons([...seedNames.map((name,i)=>[name,()=>flowerCart.choose(i)]),["拍花车照",flowerCart.snap],["去蝴蝶花房",()=>openSideGame("butterflies")]]);
      const pictures = [...flowerPictures, "camera", "house"];
      const captions = [...seedNames, "拍照", "蝴蝶花房"];
      for (const [i, choice] of [...controls.children].entries()) {
        choice.innerHTML = flowerTool(pictures[i], captions[i]);
        choice.className = i < seedNames.length ? "seed-packet" : "garden-stop";
      }
      flowerCart.start();
    }
    if(id==="shellcove"){
      cove??=sceneFactories.get(id)(avatar,{hint:feedback,tone,stamp,refresh,sky:readSky,photo:takePhoto});activeWorld=cove;coveDoor();cove.start();
    }
    if(id==="stargaze"){
      scope ??= makeStarScope(outdoors,{hint:feedback,tone,refresh,finish:()=>mark("stargaze")});
      state.beforeSky=scopeSky("aurora");scope.start();
    }
    if(id==="woodrail"){
      railway ??= sceneFactories.get(id)({hint:feedback,refresh,tone,arrive:()=>{
        stamp("woodrail");tone(784,0,.55);tone(1046,.18,.6);takePhoto("woodrail");
      }});
      activeWorld=railway;
      buttons([...railway.choices,["坐我的小火车",()=>openSideGame("orchardtrain",railway.layout)]]);
      railway.start();
    }
    if(id==="pond"){
      survey ??= sceneFactories.get(id)();
      activeWorld=survey;
      buttons(habitats.map((h,i)=>[h.spot,()=>selectHabitat(i)]));
      selectHabitat(Math.max(0,habitats.findIndex(h=>!hasPhoto(h.photo))));
    }
    if(id==="snowfriend"){
      snowFriend.start();
      buttons([["帮我滚一段",()=>snowFriend.assist()]]);
    }
    if(id==="kite"){
      kite??=makeKiteMeadow(outdoors,avatar,(index,count,point,name)=>{
        tone(notes[index],0,.65);spark(point,12);gesture("wave",.7);
        if(count===3)mark("kite");
        else feedback(name+"响啦 · "+count+" / 3");
      });
      kite.start(innerWidth/innerHeight);
      feedback("把风筝牵进三个风铃圈");
    }
    if (id === "teatune") {
      Object.assign(state, {
        seq: [shuffled(), shuffled()],
        round: 1,
        pulses: [0, 0, 0, 0],
        pause: 0,
        retry: 0,
      });
      buttons(
        names.map((n, i) => [
          n,
          () => {
            if (!state.wrong) pressCup(i);
          },
          colors[i],
        ]),
      );
      playPhrase();
    }
    if (id === "vitrail") {
      state.turn = Array.from(
        { length: 4 },
        () => 1 + Math.floor(Math.random() * 3),
      );
      state.rot = state.turn.map((n) => (n * Math.PI) / 2);
      window.tiles.forEach((t, i) => (t.rotation.z = state.rot[i]));
      buttons(
        ["左上", "右上", "左下", "右下"].map((name, i) => [
          name,
          () => tileTurn(i),
          colors[i],
        ]),
      );
      paintGlass();
      feedback("转动玻璃，让四根金色花茎在中央相接");
    }
    if (id === "regatta") {
      Object.assign(state, {
        gate: 0,
        lane: 1,
        offset: 0,
        order: [2, 0, 1],
        progress: 0,
        rowing: false,
        x: stations[0],
      });
      course.root.visible = true;
      course.marks.forEach((m, i) =>
        m.position.set(
          stations[i + 1],
          -0.24,
          riverZ(stations[i + 1]) + laneOffset(state.order[i]),
        ),
      );
      buttons([
        ...laneNames.map((n, i) => [n, () => changeLane(i)]),
        ["划桨", paddle, "#d6ac67"],
      ]);
      paintLane();
      feedback("第一道花门在右航道，选好航道后划桨");
    }
    refresh();
  }
  function stop() {
    activeWorld?.stop?.();previousWorld?.stop?.();previousWorld=null;activeWorld=null;
    if(state?.id==="flowercart")flowerCart.stop();
    if(state?.id==="stargaze"){scope.stop();scopeSky(state.beforeSky);}
    if(state?.id==="kite")kite.stop();
    if(state?.id==="snowfriend")snowFriend.stop();
    if (state?.id === "teatune")
      tea.cups.forEach((c) => {
        c.position.y = 0.045;
        c.rotation.z = 0;
      });
    state = null;
    course.root.visible = false;
    buttons([]);
  }
  function update(dt, time, steeringInput) {
    const s = state;
    if (!s) return;
    if(activeWorld){activeWorld.update(dt,time,steeringInput);return;}
    if(s.id==="flowercart"){flowerCart.update(dt);return;}
    if(s.id==="stargaze"){scope.update(dt,steeringInput);return;}
    if(s.id==="snowfriend"){snowFriend.update(dt,steeringInput);return;}
    if(s.id==="kite"){kite.update(dt,steeringInput,innerWidth/innerHeight);return;}
    if (s.id === "teatune") {
      s.pulses.forEach((n, i) => {
        s.pulses[i] = Math.max(0, n - dt);
        const a = Math.sin((Math.PI * s.pulses[i]) / 0.47);
        tea.cups[i].position.y = 0.045 + 0.115 * a;
        tea.cups[i].rotation.z = 0.12 * a;
        controls.children[i]?.classList.toggle("ringing", a > 0.05);
      });
      if (s.done) return;
      if (s.retry > 0) {
        s.retry -= dt;
        if (s.retry <= 0) playPhrase();
        return;
      }
      if (s.pause > 0) {
        s.pause -= dt;
        if (s.pause <= 0) playPhrase();
        return;
      }
      if (s.listening) {
        s.tick += dt;
        if (s.tick >= s.cursor * 0.65) {
          if (s.cursor < s.seq.length) {
            const choice = s.seq[s.cursor++];
            pulse(choice);
            feedback("第 " + s.round + " 句 · 第 " + s.cursor + " 拍 · " + names[choice]);
          } else {
            s.listening = false;
            feedback("轮到你啦，按刚才的顺序敲 " + s.seq.length + " 只杯子");
          }
        }
      }
    } else if (s.id === "vitrail") {
      window.tiles.forEach(
        (t, i) =>
          (t.rotation.z = T.MathUtils.damp(t.rotation.z, s.rot[i], 13, dt)),
      );
    } else if (s.id === "regatta") {
      s.offset = T.MathUtils.damp(s.offset, laneOffset(s.lane), 4.6, dt);
      if (s.rowing) {
        s.progress = Math.min(1, s.progress + dt * 0.6);
        s.x = T.MathUtils.lerp(
          stations[s.gate],
          stations[s.gate + 1],
          T.MathUtils.smoothstep(s.progress, 0, 1),
        );
        if (s.progress === 1) {
          s.rowing = false;
          spark(course.marks[s.gate].position.clone().add(v(0, 0.6, 0)), 20);
          s.gate++;
          if (s.gate === 3) mark("regatta");
          else
            feedback(
              "下一道花门在" +
                laneNames[s.order[s.gate]] +
                " · " +
                s.gate +
                " / 3",
            );
        }
      }
      course.boat.position.set(
        s.x,
        -0.225 + Math.sin(time * 2.2) * 0.027,
        riverZ(s.x) + s.offset,
      );
      course.boat.rotation.y = -Math.atan2(
        riverZ(s.x + 0.08) - riverZ(s.x - 0.08),
        0.16,
      );
      course.boat.rotation.z = 0.065 * Math.sin(time * 2.6);
    }
  }
  function camera(pos, aim, aspect, fov) {
    if (!state) return false;
    if(activeWorld){activeWorld.camera(pos,aim,aspect,fov);return true;}
    if(state.id==="flowercart"){flowerCart.camera(pos,aim,aspect);return true;}
    if(state.id==="stargaze"){scope.camera(pos,aim);return true;}
    if(state.id==="snowfriend"){snowFriend.camera(pos,aim,aspect);return true;}
    if(state.id==="kite"){kite.camera(pos,aim,aspect);return true;}
    const wide = Math.max(1, 0.79 / aspect);
    if (state.id === "teatune") {
      aim.copy(tea.root.position).add(v(0, 0.16, 0));
      pos.copy(aim).add(v(0.04, 1.12 * wide, 2.05 * wide));
    }
    if (state.id === "vitrail") {
      aim.copy(window.root.position);
      pos.copy(aim).add(v(0, 0.04, 3.15 * wide));
    }
    if (state.id === "regatta") {
      const p = course.boat.position;
      aim.copy(p).add(v(-0.78, 0.1, 0));
      pos.copy(p).add(v(2.13, 3.25 * wide, -2.85 * wide));
    }
    return true;
  }
  function hit(ray) {
    if (!state || state.done) return;
    if(state.id==="squirrel"){squirrels.pick(ray);return;}
    if(state.id==="harbourpilot"){captain.pick(ray);return;}
    if(state.id==="reefsub"){reef.pick(ray);return;}
    if(state.id==="millgarden"){mill.pick(ray);return;}
    if(state.id==="papersnow"){paperSnow.pick(ray);return;}
    if(state.id==="promenade"){promenade.pick(ray);return;}
    if(state.id==="mirrors"){mirrors.pick(ray);return;}
    if(state.id==="sailboat"){sailing.pick(ray);return;}
    if(state.id==="butterflies"){study.pick(ray);return;}
    if(state.id==="iceskate"){ice.pick(ray);return;}
    if(state.id==="flotilla"){flotilla.pick(ray);return;}
    if(lantern&&activeWorld===lantern){lantern.pick(ray);return;}
    if(state.id==="fireduet"){duet.pick(ray);return;}
    if(state.id==="canallock"){lock.pick(ray);return;}
    if(state.id==="paperglider"){glider.hit(ray);return;}
    if(state.id==="flowercart"){flowerCart.hit(ray);return;}
    if(state.id==="shellcove"){cove.tap(ray);return;}
    if(state.id==="stargaze"){scope.recognize(ray.ray.direction);return;}
    if(state.id==="woodrail"){railway.hit(ray);return;}
    if(state.id==="pond"){if(survey.hit(ray))shootPond();return;}
    const nodes =
      state.id === "teatune"
        ? tea.cups
        : state.id === "vitrail"
          ? window.tiles
          : [];
    const h = ray.intersectObjects(nodes, true)[0];
    if (!h) return;
    let o = h.object;
    while (o && !nodes.includes(o)) o = o.parent;
    const i = nodes.indexOf(o);
    if (i >= 0) {
      if (state.id === "teatune" && !state.wrong) pressCup(i);
      if (state.id === "vitrail") tileTurn(i);
    }
  }
  function key(k) {
    if (!state || state.done) return;
    if(lantern&&activeWorld===lantern){if(k>="1"&&k<="6")lantern.slot(Number(k)-1);else lantern.key(k);return;}
    if (state.id==="pond" && (k==="e" || k===" ")) {shootPond();return;}
    if (state.id==="shellcove" && (k==="e"||k===" "))cove.main();
    if (state.id==="stargaze" && (k==="e"||k===" "))scope.recognize();
    if(state.id==="motorferry"&&(k===" "||k==="e"))ferry.action();
    if(state.id==="sailplane")soar.key(k);
    if(state.id==="sandcastle")sand.key(k);
    if(state.id==="harbourpilot")captain.key(k);
    if(state.id==="reefsub")reef.key(k);
    if(state.id==="millgarden")mill.key(k);
    if(state.id==="papersnow")paperSnow.key(k);
    if(state.id==="promenade"&&(k==="e"||k===" "))promenade.act();
    if(state.id==="mirrors")mirrors.key(k);
    if(state.id==="sailboat"&&(k==="e"||k===" "))sailing.main();
    if(state.id==="butterflies")study.key(k);
    if(state.id==="orchardtrain"&&(k==="e"||k===" "))orchard.main();
    if(state.id==="iceskate"&&(k==="e"||k===" "))ice.main();
    if(state.id==="cablecar"&&(k==="e"||k===" "))tram.main();
    if(state.id==="flotilla"&&(k==="e"||k===" "))flotilla.main();
    if(state.id==="seaplane")seaplane.key(k);
    if(state.id==="whalewatch")whales.key(k);
    if(state.id==="fireduet")duet.key(k);
    if(state.id==="skywriter")writer.key(k);
    if(state.id==="canallock")lock.key(k);
    if(state.id==="snowsled")sled.key(k);
    if(state.id==="paperglider")glider.key(k);
    if (state.id==="flowercart") flowerCart.key(k);
    if (state.id==="woodrail") railway.key(k);
    if (k >= "1" && k <= "5") {
      const choice=controls.children[Number(k)-1];
      if(choice&&!choice.hidden&&!choice.disabled)choice.click();
      return;
    }
    if (state.id === "regatta") {
      if (k === "arrowleft") changeLane(state.lane - 1);
      if (k === "arrowright") changeLane(state.lane + 1);
      if (k === " " || k === "enter") paddle();
    }
  }
  // These excursions rebuild their session from the passport, saved work or the
  // component's normal start state. Live tabletop drafts have separate owners.
  function releaseScene(cold){
    if(activeWorld?.scene===cold||previousWorld?.scene===cold)return;
    if(ferry?.scene===cold)ferry=null;
    if(squirrels?.scene===cold)squirrels=null;
    if(soar?.scene===cold)soar=null;
    if(sand?.scene===cold)sand=null;
    if(captain?.scene===cold)captain=null;
    if(reef?.scene===cold)reef=null;
    if(mill?.scene===cold)mill=null;
    if(paperSnow?.scene===cold)paperSnow=null;
    if(promenade?.scene===cold)promenade=null;
    if(whales?.scene===cold)whales=null;
    if(flotilla?.scene===cold)flotilla=null;
    if(lantern?.scene===cold)lantern=null;
    if(lock?.scene===cold)lock=null;
    if(cove?.scene===cold)cove=null;
    if(survey?.scene===cold)survey=null;
    if(orchard?.scene===cold)orchard=null;
  }
  return {
    releaseScene,prepare,
    start,
    stop,
    update,
    camera,
    hit,
    key,
    shootPond, pondSaved,
    enterLantern,returnToBalcony,
    get ferry(){return state?.id==="motorferry"?ferry:null;},
    get squirrels(){return state?.id==="squirrel"?squirrels:null;},
    get soar(){return state?.id==="sailplane"?soar:null;},
    get sand(){return state?.id==="sandcastle"?sand:null;},
    get captain(){return state?.id==="harbourpilot"?captain:null;},
    get reef(){return state?.id==="reefsub"?reef:null;},
    get mill(){return state?.id==="millgarden"?mill:null;},
    get paperSnow(){return state?.id==="papersnow"?paperSnow:null;},
    get promenade(){return state?.id==="promenade"?promenade:null;},
    get mirrors(){return state?.id==="mirrors"?mirrors:null;},
    get sailing(){return state?.id==="sailboat"?sailing:null;},
    get butterflies(){return state?.id==="butterflies"?study:null;},
    get orchard(){return state?.id==="orchardtrain"?orchard:null;},
    get ice(){return state?.id==="iceskate"?ice:null;},
    get tram(){return state?.id==="cablecar"?tram:null;},
    get fleet(){return state?.id==="flotilla"?flotilla:null;},
    get lantern(){return lantern&&activeWorld===lantern?lantern:null;},
    get fromBalcony(){return !!previousWorld;},
    get seaplane(){return state?.id==="seaplane"?seaplane:null;},
    get whales(){return state?.id==="whalewatch"?whales:null;},
    get duet(){return state?.id==="fireduet"?duet:null;},
    get writer(){return state?.id==="skywriter"?writer:null;},
    get lock(){return state?.id==="canallock"?lock:null;},
    get sled(){return state?.id==="snowsled"?sled:null;},
    get glider(){return state?.id==="paperglider"?glider:null;},
    get flowers(){return state?.id==="flowercart"?flowerCart:null;},
    get cove(){return state?.id==="shellcove"&&activeWorld===cove?cove:null;},
    get scope(){return state?.id==="stargaze"?scope:null;},
    get rail(){return state?.id==="woodrail"?railway:null;},
    get scene(){return activeWorld?.scene??null;},
    get pondPhoto(){return state?.id==="pond" && !state.done && survey.ready ? survey.habitat.photo : null;},
    get steering(){return state?.id==="motorferry"||state?.id==="squirrel"||state?.id==="sailplane"||state?.id==="harbourpilot"||state?.id==="reefsub"||state?.id==="promenade"||state?.id==="sailboat"||state?.id==="iceskate"||state?.id==="seaplane"||!!(state?.id==="whalewatch"&&whales.scoped)||state?.id==="snowsled" || state?.id==="paperglider" || state?.id==="kite" || state?.id==="snowfriend" || state?.id==="stargaze" || (state?.id==="shellcove"&&activeWorld===cove);},
    point(ray){if(state?.id==="kite")kite.aim(ray);else if(state?.id==="snowfriend")snowFriend.aim(ray);},
    readSnow:()=>state?.id==="snowfriend"?snowFriend.read():null,
    readKite: camera=>state?.id==="kite"?kite.read(camera):null,
    replay: playPhrase,
    get rowing() {
      return state?.id === "regatta" && state.rowing;
    },
    get active() {
      return lantern&&activeWorld===lantern?"beacon":state?.id;
    },
    get done() {
      return !!state?.done;
    },
  };
}
