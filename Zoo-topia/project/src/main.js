import {makeWalkPortals,pickWalkingGround} from "./walk-portals.js";
import {hangingRooms,landingHeight,loftSpace,salonSpace,salonFurnitureAt,upstairsSpots} from "./rebuilt/salon-navigation.js";
import {makeWalkPath as makeRoomPath} from "./rebuilt/walk-path.js";
import {walkHeight} from "./rebuilt/walk-surfaces.js";
import {fogLens} from "./rebuilt/fog-optics.js";
import {meteorExposure} from "./meteor-exposure.js";
import {meteorRadiant} from "./rebuilt/meteor-field.js";
import {makeSceneResidency} from "./scene-residency.js";
import {makeParkPassport} from "./park-passport.js";
import {makePostcardShelf} from "./postcard-shelf.js";
import {makeRoadbook,milestones} from "./rebuilt/motor-roadbook.js";
import {showRoadbook} from "./roadbook-print.js";
import {makeRideLens} from "./ride-lens.js";
import {makeGridStick,makeParkGamepad} from "./park-gamepad.js";
import {balloonLanding,balloonLevels} from "./rebuilt/tether-balloon.js";
import { attachArtworkGallery } from "./artwork-gallery.js";
import { guideFor } from "./stamp-guide.js";
import { makeRiverPost } from "./river-post.js";
import {gamePicker, bindGameFilters, voyageLabels} from "./game-picker.js";
import {butterflyPostcards} from "./rebuilt/butterfly-records.js";
import {flowerStop} from "./rebuilt/flower-cart.js";
import {flowerTool} from "./flower-tools.js";
import {actionPicture, pictureMarkup} from "./play-pictures.js";
import {makePlayPointer} from "./play-pointer.js";
import {mailLanding,makeMailLanding} from "./rebuilt/mail-landing.js";
import {cableStops} from "./rebuilt/cable-route.js";
import {snowStop} from "./rebuilt/snow-friend.js";
import {makePicnicRoute} from "./rebuilt/picnic.js";
import {makeLeafMail,leafHomes} from "./leaf-mail.js";
import {openLeafLetter,openLeafRubbing,appendLeafAlbum,leafPictures} from "./leaf-rubbing.js";
import {makeLeafBag,openLeafBag} from "./leaf-trail.js";
import {makeWoodlandLeaves} from "./rebuilt/woodland-leaves.js";
import {makeLeafTable,leafStop} from "./rebuilt/leaf-table.js";
import { makeSightseeing, flightStop } from "./rebuilt/sightseeing.js";
import {makeRidingHelmet,readHelmet,saveHelmet,helmetDesign} from "./rebuilt/riding-helmet.js";
import { makeRideCutaway } from "./rebuilt/ride-cutaway.js";
import { makeUmbrella,umbrellaColors } from "./rebuilt/rain-umbrella.js";
import { makeSeasonWeather } from "./rebuilt/season-weather.js";
import {makeOutings} from "./rebuilt/family-outings.js";
import {makeEveningGarden,balloonStop,overlook} from "./rebuilt/evening-garden.js";
import { makeScooter, makeBellTrail } from "./rebuilt/scooter.js";
import * as T from "three";
import {shellPort,slideSite} from "./rebuilt/garden-terrain.js";
import {makeStarSlide,slideClimbPoint,starSlideName} from "./rebuilt/star-slide.js";
import {makeWindChimes} from "./rebuilt/wind-chimes.js";
import { makeLandscape, groundY, riverZ, WATER_Y } from "./rebuilt/garden.js";
import {makeCastle} from "./rebuilt/rabbit-palace.js";
import {makeMuseum} from "./rebuilt/petal-museum.js";
import {
  makeWheel,
  makeCarousel,
  makeTreehouse,
  makeCoaster,
  makeButterfly,
} from "./rebuilt/rides.js";
import { makeHeroRabbit } from "./hero-rabbit.js";
const makeRabbit = (coat,fur) => makeHeroRabbit({detail:"npc",coat,fur});
import { makeActivities, stamps } from "./activities.js";
import { views } from "./detail-views.js";
import { makeDaylight } from "./daylight.js";
import { makeMarket } from "./rebuilt/market.js";
import { newSky } from "./rebuilt/sky.js";
import {makeFirstVisit} from "./first-visit.js";
import {entryLine, explore, overhead, motorStop, panelLines, panelHelp, starSlideLines} from "./guide-lines.js";
import {makeParkNarrator, recordedHint} from "./park-narrator.js";
import {makePlayBreak} from "./play-break.js";
import {makeWalkingGuide} from "./rebuilt/walking-guide.js";
import {makePaperStudio} from "./paper-melody.js";
import {makeRenderQuality} from "./render-quality.js";
import {makeParkCamera} from "./park-camera.js";
import {telescopeSite} from "./rebuilt/star-scope.js";
import { pondStop } from "./rebuilt/pond-hatch.js";
import { clockTime } from "./rebuilt/day-clock.js";
import { makeItinerary } from "./park-itinerary.js";
import { makePlayStations, stationNames, lockTableStop } from "./rebuilt/play-stations.js";
import { makeSoundtrack } from "./soundtrack.js";
import { particles } from "./effects.js";
import { makeSchoolBus } from "./rebuilt/school-bus.js";
import { makeOperatorStand } from "./rebuilt/operators.js";
import {
  boardWaypoints,
  placePassenger,
  seatCamera,
  photoAngles,
} from "./transit.js";
import "./style.css";
import {setupTabletFullscreen} from "./tablet-fullscreen.js";

const $ = (s) => document.querySelector(s),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const icon = (k) => '<i data-icon="' + k + '"></i>';
function paintIcons(el = document) {
  for (const i of el.querySelectorAll("[data-icon]"))
    i.style.setProperty("--icon", 'url("/icons/' + i.dataset.icon + '.svg")');
}
function showEarned(current){
  $("#count").textContent=current.size;
  for(const badge of document.querySelectorAll("#sheetbody .stamp[data-stamp]")){
    const has=current.has(badge.dataset.stamp);badge.classList.toggle("earned",has);badge.querySelector("small").textContent=has?"已盖章":"待探索";
  }
  const stars=$("#sheetbody [data-star-count]");if(stars)stars.textContent=["tree","wheel","feed"].filter(id=>current.has(id)).length;
}
const {earned,stamp}=makeParkPassport(stamps.map(([id])=>id),showEarned);
setupTabletFullscreen();
paintIcons();
let renderer;
try {
  renderer = new T.WebGLRenderer({
    antialias: false, // The scene is multisampled in the daylight render target.
    powerPreference: "high-performance",
  });
} catch (e) {
  $("#load span").textContent = "请在支持 WebGL 2 的浏览器里打开乐园";
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.55));
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
const canvas = renderer.domElement;
canvas.tabIndex = 0;
canvas.setAttribute(
  "aria-label",
  "乐园三维画面，使用方向键移动，E 互动，拖动环顾",
);
$("#park").append(canvas);
const scene = new T.Scene();
const prepareScene=makeSceneResidency(scene,cold=>stations?.releaseScene(cold));
scene.background = new T.Color(0xf4d6b8);
scene.fog = new T.FogExp2(0xb4bbaf, 0.0039);
const camera = new T.PerspectiveCamera(
  43,
  innerWidth / innerHeight,
  0.075,
  550,
);
const daylight = makeDaylight(renderer, camera);
const renderQuality=makeRenderQuality(renderer,daylight);
const skyLight = new T.HemisphereLight(0xd5e5ef, 0x8a7d64, 1.23);
scene.add(skyLight);
const sun = new T.DirectionalLight(0xffdbab, 2.76);
sun.position.set(-43, 30, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.autoUpdate = false;
Object.assign(sun.shadow.camera, {
  left: -37,
  right: 37,
  top: 40,
  bottom: -35,
  near: 1,
  far: 148,
});
sun.shadow.normalBias = 0.035;
sun.shadow.bias = -0.00025;
scene.add(sun, sun.target);
const outdoors = new T.Group(),
  house = new T.Group(),
  museumRoom = new T.Group();
scene.add(outdoors, house, museumRoom);
house.visible = museumRoom.visible = false;
const walkPortals=makeWalkPortals(scene,groundY);
const terrain = makeLandscape();
scene.userData.waterReflectionLevel=WATER_Y;
outdoors.add(terrain);
const voyages = makeSightseeing(outdoors);
const airPostPier=makeMailLanding(outdoors);
const weather = makeSeasonWeather(outdoors);
const village = makeMarket(groundY);
outdoors.add(village.group);
function site(node, x, z) {
  node.position.set(x, groundY(x, z), z);
  outdoors.add(node);
  return node;
}
const castle = site(makeCastle(), 0, 3),
  museum = site(makeMuseum(), 0, -28),
  tree = site(makeTreehouse(), -21, -5),
  wheel = site(makeWheel(), 22, -10),
  carousel = site(makeCarousel(), 18, 4),
  coaster = site(makeCoaster(), 33, 0);
const slideGround=(x,z)=>groundY(slideSite[0]+x,slideSite[1]+z)-groundY(...slideSite);
const starSlide=makeStarSlide(slideGround);
site(starSlide.root,...slideSite);
const slidePoint=p=>starSlide.root.localToWorld(p);
const slideEntry=[slideSite[0]-1.36,slideSite[1]-3.92];
const slideExit=[slideSite[0]-5.93,slideSite[1]+6.45];
const windChimes=makeWindChimes(groundY);
windChimes.addSlide(slideEntry[0]+2.2,slideEntry[1]+.2);
outdoors.add(windChimes.root);
const walkLandmarks=[tree,wheel,carousel,coaster];
castle.scale.setScalar(1.21);
museum.scale.set(1.24, 1.12, 1.025);
let salon, television,tvClose=false;
let fireside = true,
  resting = false;
const furniture = {
  tv: {
    id: "tv",
    name: "绘本电视",
    icon: "clapperboard",
    p: [-2, -5.25],
    target: V(-2, 2.1, -6.28),
    radius: 1.07,
  },
  fire: {
    id: "fire",
    name: "客厅壁炉",
    icon: "flame",
    p: [6.4, -2.28],
    target: V(7.65, 0.85, -2.28),
    radius: 0.88,
  },
  sofa: {
    id: "sofa",
    name: "贝壳沙发",
    icon: "armchair",
    p: [2.14, 2.36],
    target: V(2.29, 1.18, 3.23),
    radius: 1.44,
  },
};
const bus = makeSchoolBus(groundY);
outdoors.add(bus);
let museumInterior;
const treeGlow = new T.PointLight(0xffcf76, 0, 18, 2);
treeGlow.position.set(-0.75, 2.25, -4.05);
museumRoom.add(treeGlow);

const avatar = makeHeroRabbit();
const umbrella=makeUmbrella(avatar);
let ridingHelmet,wearHelmet,helmetStudio,helmetChoice=readHelmet(),helmetShown=false;
function helmetOn(on){
  if(helmetShown===on)return;
  helmetShown=on;
  if(!ridingHelmet){ridingHelmet=makeRidingHelmet();ridingHelmet.apply(helmetChoice);wearHelmet=avatar.userData.fitRidingHelmet(ridingHelmet.group);}
  wearHelmet(on);
}
async function openHelmetStudio(){
  if(!helmetStudio){
    const loading=import("./helmet-studio.js").then(({makeHelmetStudio})=>{
      helmetStudio??=makeHelmetStudio({renderer,environment:()=>scene.environment,showPanel,closePanel,load:()=>helmetChoice,
        wear(value){helmetChoice=helmetDesign(value);ridingHelmet?.apply(helmetChoice);return saveHelmet(helmetChoice);},
        ride(){if(outings.active!=="motor"){travel("motor");interact("motor");}else refresh();}
      });
    });
    if(!await waitForPlace(loading,"骑行头盔工坊","正在准备试戴镜…"))return;
  }
  helmetStudio.open();
}
scene.add(avatar);
const castleObstacles=castle.userData.cameraObstacles.map(([x,z,r])=>[castle.position.x+x*castle.scale.x,castle.position.z+z*castle.scale.z,r*castle.scale.x]);
const vehicleObstacles=[...castleObstacles,[18,4,4.35],[22,-10,3.4],[33,0,4.7]];
const outings=makeOutings(outdoors,(x,z)=>canWalk(x,z)
  && !vehicleObstacles.some(([cx,cz,r])=>Math.hypot(x-cx,z-cz)<r));
const rideCutaway=makeRideCutaway([castle,museum,tree,wheel,carousel,coaster,starSlide.root,village.group],terrain);
const cameraObstacles=[...castleObstacles,...terrain.userData.trees.map(([x,z,r])=>[x,z,r*3.05]),...village.solids,[18,4,4.6],[22,-10,3.7],[-21,-5,4.0]];
function clearPassengerView(x,z,dx,dz){
  const lengthSq=dx*dx+dz*dz;
  for(const [cx,cz,r] of cameraObstacles){
    if(Math.abs(cx-x)>8+r || Math.abs(cz-z)>8+r)continue;
    const t=T.MathUtils.clamp(((cx-x)*dx+(cz-z)*dz)/lengthSq,.2,1);
    if((cx-x-dx*t)**2+(cz-z-dz*t)**2<r*r)return false;
  }
  for(const t of [.45,.75,1]){
    const px=x+dx*t,pz=z+dz*t;
    if(inFootprint(px,pz)||(px/16.7)**2+((pz+28)/13.6)**2<1)return false;
  }
  return true;
}
const roadbook=makeRoadbook(outdoors,outings,{getPhoto:lastPhoto,snapshot:id=>capturePending=id,award:stamp,refresh});
let motorTracks;
async function openMotorTracks(){
  if(!motorTracks){
    const loading=import("./rebuilt/motor-tracks.js").then(m=>{
      motorTracks??=m.makeMotorTracks({outings,places,showPanel,closePanel,refresh,hint:hud,cutCamera:()=>{cameraReady=false;},
        getSky:()=>sky.snapshot(),setSky:s=>{restoreSky(s);atmosphere();updateTimeButton();},
        board:()=>{if(outings.active!=="motor"){travel("motor");interact("motor");}else roadbook.stop();}
      });
    });
    if(!await waitForPlace(loading,"我的四季骑行线","正在打开骑行线…"))return;
  }
  motorTracks.library();
}
function openMotorBook(){showRoadbook(showPanel,lastPhoto,beginRoadTrip,icon,openMotorTracks,()=>beginStation("motorferry"));}
function beginRoadTrip(){
  outings.resetMotorTour();travel("motor");interact("motor");roadbook.start();
}
let passengerView=false;
function leaveOuting(){
 weather.endRide();
 motorTracks?.stop();roadbook.stop();
 const id=outings.active;
 if(!id)return;
 const previous=avatar.position.clone();
 const [x,z]=outings.rest(id);delete avatar.userData.rowingPhase;delete avatar.userData.passenger;avatar.userData.grip(null);outings.exit();passengerView=false;avatar.visible=true;
 let destination=null;
 for(const radius of [0,.5,1,1.5,2]){
   for(let i=0;i<8;i++){
     const px=x+radius*Math.cos(i*Math.PI/4),pz=z+radius*Math.sin(i*Math.PI/4);
     if(canWalk(px,pz)){destination=[px,pz];break;}
   }if(destination)break;
 }
 const [px,pz]=destination??[x,z];avatar.position.set(px,groundY(px,pz),pz);
 avatar.userData.stepAcross(previous);avatar.userData.sit(false);cameraReady=false;near=null;updateNear();refresh();
}
const eveningGarden=makeEveningGarden(outdoors,groundY);
makeLeafTable(outdoors,groundY);
const leafBag = makeLeafBag(leafPictures());
const woodlandLeaves = makeWoodlandLeaves(outdoors, groundY, leafBag);
const leafMail = makeLeafMail(outdoors, groundY);
woodlandLeaves.update();
let leafWalk = false, recentLeaf;
function startLeafWalk() {
  travel("leafpress");
  const [x, z] = [-14.85, 2.8];
  avatar.position.set(x, groundY(x, z), z);
  leafWalk = true;
  pitch = .44;
  zoom = 4.1;
  cameraReady = false;
  updateNear();
  refresh();
  say("沿着小径走一走，走近落叶就能拾起来。");
  narrator.announce(entryLine("leafpress"), whereVoice);
}
function walkToLeafHome(home) {
  closePanel();
  destination = null;
  if (walkingGuide.start(home,avatar.position)) say("沿脚印走到" + home.name + "。");
  else say("走近" + home.name + "就能看见门口的画架。");
}
function openLetterDesk() {
  const pending = leafMail.pending;
  showPanel("叶子画信", `<section class="leaf-letter-desk">
    ${leafHomes.map(home => `<article><h3>${home.animal}</h3><p>${home.wish}</p>
      ${pending?.recipient === home.recipient ? `<button class="primary" data-send="${home.id}">去送信</button>` :
        !pending && leafBag.size ? `<button class="primary" data-write="${home.id}">给${home.animal}写信</button>` : ""}
      ${leafMail.picture(home) ? `<button data-visit="${home.id}">去看挂画</button>` : ""}</article>`).join("")}
    ${!leafBag.size ? '<button class="primary" data-forage>去森林捡叶子</button>' : ""}
  </section>`);
  const desk = $("#sheetbody .leaf-letter-desk");
  desk.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-forage")) { closePanel(); return; }
    const home = leafHomes.find(h => h.id === (b.dataset.write || b.dataset.visit || b.dataset.send));
    if (!home) return;
    if (!b.dataset.write) { walkToLeafHome(home); return; }
    openLeafLetter(showPanel,leafBag,home,openLetterDesk,(kind,image) => {
      leafMail.seal(home,kind,image);
      walkToLeafHome(home);
    });
  };
}
function visitLeafHome(home) {
  if (Math.hypot(avatar.position.x-home.p[0],avatar.position.z-home.p[1]) > 1.9) return;
  const handingOver = leafMail.pending?.recipient === home.recipient;
  if (handingOver) {
    try { leafMail.deliver(home); }
    catch { say("画信还在信封里，请再试一次。"); return; }
    avatar.userData.gesture("reach",.8);
  }
  const letter = leafMail.picture(home);
  if (!letter) return;
  showPanel(home.name,`<section class="leaf-letter-view"><p>${handingOver ? home.animal + "说：“谢谢小兔！我把你的画挂在门口啦。”" : "小兔送来的叶子画信"}</p><img alt="小兔亲手拓印的画信"></section>`);
  $("#sheetbody .leaf-letter-view img").src = letter.image;
  refresh();
}
function showLeafBag() {
  openLeafBag(showPanel, leafBag, leafPictures(), {close: closePanel});
}
function collectWoodlandLeaf(id) {
  const picked = woodlandLeaves.collect(id, avatar.position);
  if (!picked) return;
  leafWalk = true;
  recentLeaf = picked.leaf.id;
  destination = null;
  avatar.userData.gesture("reach", .8);
  effects.emit(picked.position, 7);
  tone(784, 0, .28);
  say("捡到" + picked.leaf.name + "了！" + (picked.saved ? "" : "这片叶子只在本次游园保留。"));
  updateNear();
  refresh();
}
let sunsetWatch=null,balloonOptics=null;
const scooter = makeScooter();
const bellTrail=makeBellTrail(groundY);
outdoors.add(scooter,bellTrail.trail);
scooter.position.set(4.38,groundY(4.38,23),23);
scooter.rotation.y = Math.PI;
let scooting = false, rolling = 0;
function mountScooter() {
  if (mode === "aerial" || zone !== "out") travel("bridge");
  clearPlay();
  scooting = true;bellTrail.trail.visible=true;
  avatar.position.copy(scooter.position);
  avatar.position.y += .19;
  avatar.rotation.y = scooter.rotation.y;
  avatar.userData.scooting = true;avatar.userData.grip(scooter.userData.handles);
  yaw = scooter.rotation.y - Math.PI;
  updateNear();refresh();
}
function parkScooter() {
  scooting = false;bellTrail.trail.visible=false;rolling = 0;avatar.userData.scooting = false;avatar.userData.grip(null);
  avatar.position.y = groundY(avatar.position.x,avatar.position.z);
  for (const side of [1,-1]) {
    const x=avatar.position.x+.39*side*Math.cos(scooter.rotation.y), z=avatar.position.z-.39*side*Math.sin(scooter.rotation.y);
    if(canWalk(x,z)){avatar.position.set(x,groundY(x,z),z);break;}
  }
}
function driveScooter(dt) {
  const pressed = inputAmount;
  const power=pressed("w","arrowup","up"), brake=pressed("s","arrowdown","down")||keys.has(" ");
  rolling=T.MathUtils.clamp(rolling+dt*(brake?-12:power?4.3:-1.6),0,6.2);
  const steer=Number(pressed("a","arrowleft","left"))-Number(pressed("d","arrowright","right"));
  const turn=steer*dt*(.75+rolling*.22);
  scooter.rotation.y+=turn;yaw+=turn;
  const dist=rolling*dt, a=scooter.rotation.y;
  const x=scooter.position.x+Math.sin(a)*dist,z=scooter.position.z+Math.cos(a)*dist;
  if(canWalk(x,z)&&canWalk(x+.29*Math.sin(a),z+.29*Math.cos(a))) scooter.position.set(x,groundY(x,z),z);
  else rolling=0;
  scooter.userData.roll(rolling*dt,steer*.32);
  avatar.position.copy(scooter.position);avatar.position.y+=.19;avatar.rotation.y=a;
  bellTrail.update(scooter.position,(count,point)=>{
    tone([523,659,784][count-1],0,.55);
    effects.emit(point.clone().add(V(0,1.65,0)), count===3?38:16);
    say(count===3?"风铃花道 · 三道铃门全部通过":`风铃花道 · ${count}/3`);
  });
  return power ? rolling/6.2 : 0;
}
const effects = particles(scene);
const rides = { wheel, carousel, coaster, bus };
const periods = Object.fromEntries(
  Object.entries(rides).map(([id, o]) => [id, o.userData.period]),
);
const phases = { wheel: 0, carousel: 0, coaster: 0, bus: 0 };
const service = { wheel: true, carousel: true, coaster: true, bus: false };
const panels = {};
const station = (obj) => {
  const p = obj.userData.access.approach.getWorldPosition(V());
  return [p.x, p.z];
};
for (const r of Object.values(rides)) r.userData.update(0);
scene.updateMatrixWorld(true);
const locs = [
  {
    id: "bridge",
    name: "石桥入口",
    icon: "footprints",
    p: [4, 23],
    map: [58, 89],
  },
  {
    id: "castle",
    name: "兔兔城堡",
    icon: "castle",
    p: [2.82, 10.25],
    map: [49, 53],
    pin: [0, 14, 3],
  },
  {
    id: "tree",
    name: "风铃树屋",
    icon: "trees",
    p: [-21, 0.2],
    map: [18, 39],
    pin: [-21, 17, -5],
  },
  {
    id: "wheel",
    name: "星愿摩天轮",
    icon: "ferris-wheel",
    p: station(wheel),
    map: [79, 36],
    pin: [22, 16, -10],
  },
  {
    id: "carousel",
    name: "旋转木马",
    icon: "heart",
    p: station(carousel),
    map: [76, 56],
  },
  {
    id: "coaster",
    name: "山谷小火车",
    icon: "mountain",
    p: station(coaster),
    map: [88, 69],
  },
  {id:"starslide",name:starSlideName,icon:"sparkles",p:slideEntry,map:[94,73],pin:[slideSite[0],12,slideSite[1]+2]},
  {id:"slideexit",name:starSlideName,icon:"footprints",p:slideExit},
  {
    id: "museum",
    name: "森林博物馆",
    icon: "landmark",
    p: [0, -18.6],
    map: [49, 20],
    pin: [0, 10, -28],
  },
  { id: "bus", name: "校园巴士", icon: "bus-front", p: bus.userData.station },
  { id: "garden", name: "蝴蝶花径", icon: "flower-2", p: [-9.8, 11.2] },
  { id: "water", name: "浇花小圃", icon: "droplet", p: [-11.5, 13.9] },
  { id: "harvest", name: "胡萝卜菜园", icon: "carrot", p: [-13.6, 17.6] },
  { id: "feed", name: "溪边野餐", icon: "rabbit", p: [10.6, 17.1] },
  { id: "heart", name: "爱心灯台", icon: "heart", p: [14, 9.8] },
  {id:"flowercart",name:"春樱小花车",icon:"flower-2",p:flowerStop},
  {id:"locktable",name:"河岸船闸台",icon:"ship",p:lockTableStop},
  {id:"airmailpier",name:"水上邮机栈桥",icon:"plane",p:mailLanding},
  {id:"cablefoot",name:"缆车溪畔站",icon:"mountain",p:cableStops[0]},
  {id:"cabletop",name:"缆车枫岭站",icon:"mountain",p:cableStops[1]},
  {id:"shellport",name:"贝壳湾渡口",icon:"shell",p:shellPort},
  {id:"cruise",name:"星河游轮码头",icon:"ship",p:voyages.dock},
  {id:"balloonride",name:"织彩热气球",icon:"balloon",p:balloonLanding},
  {id:"plane",name:"云朵飞行场",icon:"plane",p:flightStop},
  {id:"motor",name:"爸爸的 Kawasaki ZX-6R",icon:"flag",p:outings.spots.motor},
  {id:"bicycle",name:"妈妈的自行车",icon:"heart",p:outings.spots.bicycle},
  {id:"rowboat",name:"柳岸划船码头",icon:"sailboat",p:outings.spots.rowboat},
  {id:"pond",name:"溪底观察舱",icon:"fish",p:pondStop},
  {id:"snowfriend",name:"雪人小院",icon:"snowflake",p:snowStop},
  {id:"leafpress",name:"树下拓印桌",icon:"leaf",p:[leafStop[0] + 1.65, leafStop[1] + .15],
    // Follow the open side of the treehouse instead of cutting under its ramp.
    walkCost:(x,z) => x < -16.1 && x > -23 && z > -6 && z < 2.7 ? 12 : 0},
  { id:"balloons",name:"气球花摊",icon:"sparkles",p:balloonStop,map:[42,65] },
  { id:"overlook",name:"落日观景台",icon:"sunset",p:overlook,map:[85,18] },
  { id: "boat", name: "纸船码头", icon: "sailboat", p: [7.8, 18.8] },
];
const places = Object.fromEntries(locs.map((l) => [l.id, l]));
const itinerary=makeItinerary(places,{showPanel,openMap:()=>$("#map").click(),say,
  go:(id,how,routeId)=>how==="direct"?travel(id):startWalkGuide(id,routeId),
  stopGuide:routeId=>walkingGuide.stopRoute(routeId)
});
const walkingGuide=makeWalkingGuide(outdoors,(x,z)=>{
  if(!canWalk(x,z))return false;
  const ground=groundY(x,z);
  return walkingFloor(x,z,ground)<=ground+.12;
},place=>{
  pendingArrival=place.id;const routeStop=itinerary.visit(place.id);updateNear();if(!routeStop)say("到"+place.name+"啦");tone(784,0,.35);
});
$("#walk-guide [data-end-guide]").onclick=()=>walkingGuide.stop();
for (const id of Object.keys(rides)) {
  const [x, z] = places[id].p;
  const stand = makeOperatorStand(id === "bus" ? "发车" : "启停");
  stand.stand.scale.setScalar(0.79);
  const offset = id === "bus" ? 1.73 : 1.27;
  stand.stand.position.set(x + offset, groundY(x + offset, z + 0.38), z + 0.38);
  outdoors.add(stand.stand);
  stand.set(service[id]);
  panels[id] = stand;
}
const insideSpots = {
  music: { id: "music", name: "兔兔音乐盒", p: [1.7, -0.3] },
  mirrorbench:{id:"mirrorbench",name:"万花筒展台",p:[4.15,2.91]},
  constellation: { id: "constellation", name: "黄金树星图", p: [0, 2] },
};
let mode = "aerial",
  zone = "out",
  near = null,
  treeMode = false,
  treeRest = false,
  treeJourney = null,
  slideRun = null,
  ride = null,
  game = null,
  destination = null,
  jumpT = -1,
  yaw = 0,
  pitch = 0.24,
  zoom = 4.7;
let orbitYaw = 0,
  orbitPitch = 0.493,
  orbitRadius = 64,
  clock = 0,
  clockLast = performance.now(),
  lastHud = 0;
const musicEngine = makeSoundtrack((enabled, title) => {
  const button = $("#sound");
  button.innerHTML = icon(enabled ? "volume-2" : "volume-x");
  button.setAttribute("aria-label", enabled ? "关闭音乐" : "打开音乐");
  button.title = enabled ? title : "打开音乐";
  button.setAttribute("aria-pressed", String(enabled));
  paintIcons(button);
});
const narrator=makeParkNarrator(on=>musicEngine.narrate(on));
const firstVisit = makeFirstVisit(narrator);
const playPointer = makePlayPointer();
let sceneWords = overhead, currentPanelWords = "", lastGuideId = "", lastOperation = "", lastAction = "", guideQueued = false;
let hintSpeechTimer, lastHintClip = "";
const whereVoice = $("#speak-where"), panelVoice = $("#speak-panel");
narrator.bind(whereVoice, "听操作", () => sceneWords);
narrator.bind($("#speak-hint"), "读出提示", () => $("#status > span").textContent, () => sceneWords);
narrator.bind(panelVoice, "听操作", () => currentPanelWords, () => currentPanelWords ? panelHelp : "");

function updateSceneGuide() {
  guideQueued = false;
  if ($("#panel").open || $("#play-break").open) return;
  firstVisit.scene(mode === "aerial");
  if (slideRun) {
    playPointer.scene("starslide", {});
    const stage = slideRun.stage === "climb" && slideRun.auto === -1 ? "return" : slideRun.stage;
    const guideId = "starslide:" + stage;
    sceneWords = starSlideLines[stage];
    narrator.paint();
    if (guideId !== lastGuideId) {
      lastGuideId = guideId;
      lastOperation = lastAction = "";
      clearTimeout(hintSpeechTimer);
      narrator.announce(sceneWords, whereVoice);
    }
    return;
  }
  const id = stations?.active || game?.active ||
    (voyages.weatherFlight && "weatherflight") || (voyages.school && "flightlesson") ||
    (voyages.hunt?.active && "clouds") || (riverPost.traveling && "riverpost") ||
    voyages.id || (roadbook.active && "motortrail") || outings.active ||
    (scooting && "scooter") || ride?.id || (picnic.portrait && "picnic") || "";
  playPointer.scene(id, {
    drag: !stations?.done && (id === "kite" || id === "stargaze" ||
      (id === "snowfriend" && ["body","head"].includes(stations.readSnow()?.stage)) ||
      (id === "sandcastle" && stations.sand?.mode === 0 && !stations.sand.walking)),
    flowerAction: stations?.flowers?.actionGuide(),
    entryGate: stations?.lock?.closedEntry,
  });
  const operation = document.body.classList.contains("using-gamepad")
    ? $("#controls .pad-hint").textContent : $("#controls span").textContent;
  const intro = entryLine(id);
  const action = actButton.hidden || actButton.disabled ? "" :
    recordedHint("点一下，" + (actButton.getAttribute("aria-label") || actButton.textContent.trim()) + "。");
  const atMotor = !extra.hidden && extra.onclick === openHelmetStudio && !actButton.hidden && near?.id === "motor" && !id;
  const guideId = atMotor ? "motor-stop" : id;
  const changed = guideId !== lastGuideId;
  const walkingWords = mode === "aerial" ? overhead : inspect ? operation :
    atMotor ? motorStop : entryLine(near?.id) || explore;
  if (changed || operation !== lastOperation || action !== lastAction || (!id && sceneWords !== walkingWords)) {
    sceneWords = id ? (changed && intro || (voyages.hunt?.ready && voyages.hunt.prompt) || action || operation) : walkingWords;
    lastAction = action;
    lastGuideId = guideId;
    lastOperation = operation;
    narrator.paint();
    if ((id || (atMotor && changed)) && sceneWords) {
      clearTimeout(hintSpeechTimer);
      narrator.announce(sceneWords, whereVoice, intro);
    }
  }
}
const sky = newSky({
  weather,
  scene,
  sun,
  skyLight,
  renderer,
  models: [
    bus,
    castle,
    museum,
    house,
    museumRoom,
    wheel,
    carousel,
    tree,
    coaster,
    starSlide.root,
  ],
  terrain,
  settlement: village.group,
});
let currentSkyZone = "",
  previousStar = false;
function atmosphere() {
  const lit = earned.has("museum");
  const skyZone = zone === "treeTop" ? "out" : zone;
  if (skyZone !== currentSkyZone || previousStar !== lit) {
    sky.setZone(skyZone, lit);
    currentSkyZone = skyZone;
    previousStar = lit;
  }
  musicEngine.scene(skyZone, ride?.id, sky.night >= 0.9);
}
let stations,
  castleEntry = null,
  castleOpen = false;
let capturePending = false, viewfinderPending = false,photoReturn=null,travelBooks;
const paperStudio=makePaperStudio({showPanel,music:musicEngine,stamp});
const parkCamera=makeParkCamera({showPanel,closePanel,openJournal:()=>$("#journal").click(),requestFrame:requestPhotoFrame});
function requestPhotoFrame(onSave){
  photoReturn=(surface,place)=>parkCamera.compose(surface,place,typeof onSave==="function"?onSave:null);
  viewfinderPending=true;
}
function glassSeat(){
  if(stations?.orchard?.cockpit)return ["bus","果园列车窗边"];
  if(stations?.tram?.windowView)return ["bus","缆车窗边"];
  if(stations?.captain?.bridge)return ["ship","云汐号驾驶台"];
  if(stations?.seaplane?.cockpit)return ["plane","水上邮机"];
  if(stations?.soar?.bridge)return ["plane","云雀号滑翔舱"];
  if(ride?.id==="bus" && ride.view==="seat" && !ride.wait && !ride.opening && !ride.exiting)return ["bus","巴士窗边"];
  return null;
}
$("#window-art").onclick=async()=>{
  const seat=glassSeat();if(!seat)return;
  let studio;
  try{studio=await import("./window-art.js");}catch{say("窗画暂时没打开，可以再试一次");return;}
  if(glassSeat()?.[1]!==seat[1] || $("#panel").open)return;
  photoReturn=surface=>studio.openWindowArt(surface,{kind:seat[0],name:seat[1],snow:sky.key==="snow",showPanel,compose:parkCamera.compose});
  viewfinderPending=true;
};
async function openTravelBooks(){
  if(!travelBooks){
    const module=import("./travel-book.js");
    if(!await waitForPlace(module,"我的游园绘本","正在打开书架…"))return;
    travelBooks??=(await module).makeTravelBooks({showPanel,shoot:requestPhotoFrame,camera:parkCamera,stamp,playTV:showBookOnTV,narrate:(b,words)=>narrator.bind(b,"听这一页",words),works:()=>[
      ["游园明信片",Object.entries(postcards).map(([id,[,title]])=>({title,image:lastPhoto(id)})).filter(p=>p.image)],
      ["我的拓印",leafPictures().map(p=>({title:"我的树叶拓印",image:p.image}))]
    ]});
  }
  travelBooks.library();
}
$("#park-shutter").onclick=requestPhotoFrame;
function lensKind(){
  if(outings.active==="motor")return "motor";
  return ["plane","cruise"].includes(voyages.id) && !voyages.hunt?.active && !voyages.school ? voyages.id : null;
}
const rideLens=makeRideLens({
  showPanel,closePanel,kind:lensKind,
  motorPace:{set:on=>outings.setSlowRide(on),replaying:()=>motorTracks?.mode==="replay"},
  seated:()=>outings.active==="motor"?passengerView:voyages.onboardView,
  changeSeat(){
    if(outings.active==="motor"){passengerView=!passengerView;avatar.visible=!passengerView;}
    else{voyages.toggleView();avatar.visible=!voyages.onboardView;}
  },
  read:()=>({yaw,pitch,zoom}),
  apply(v){({yaw,pitch,zoom}=v);cameraReady=false;refresh();}
});
$("#panel").addEventListener("close",()=>{if(!$("#panel").open){narrator.stopWithin($("#panel"));updateSceneGuide();parkCamera.release();travelBooks?.release();paperStudio.stop();helmetStudio?.stop();}});
let cameraReady = false,
  messageTimeout,
  hintTimeout,
  navHint = "",
  photoTaken = false,
  rideReturn = false,
  pendingArrival = "";
const keys = new Set(),
  held = new Set();
const touch =
  matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
document.body.classList.toggle("touch", touch);
if(touch){
  const controlsBox=$("#gamekeys"),footer=document.querySelector("footer");
  const controlLayout=new ResizeObserver(entries=>{
    for(const entry of entries){
      const size=entry.borderBoxSize?.[0]?.blockSize??entry.target.getBoundingClientRect().height;
      document.documentElement.style.setProperty(entry.target===footer?"--park-footer-height":"--game-choice-height",size+"px");
    }
  });
  controlLayout.observe(controlsBox);controlLayout.observe(footer);
}
let inspect = null,
  horseIndex = 0,
  busIndex = 0;
const models = {
  castle,
  museum,
  tree,
  wheel,
  carousel,
  starslide:starSlide.root,
  heart: village.heart,
  house,
  museumRoom,
};
function inspectView(id, index = 0) {
  walkingGuide.stop();
  const view = views[id][index];
  const isHero = id === "hero";
  const cutaway=id==="house" && ["客厅剖面","客厅俯视"].includes(view[0]);
  salon?.userData.setCutaway?.(cutaway);
  sky.studio(cutaway);
  inspect = {
    id,
    index,
    label: view[0],
    cutaway,
    target: (isHero ? avatar : models[id]).localToWorld(V(...view[1])),
    distance: view[2],
    az: isHero ? view[3] + avatar.rotation.y : view[3],
    el: view[4],
    fov: view[5] ?? (id === "museumRoom" ? 67 : 43),
  };
  destination = null;
  avatar.visible = isHero;
  if (isHero) avatar.userData.gesture?.("wave", 1.7);
  cameraReady = false;
  refresh();
}
function stopInspect() {
  inspect = null;
  salon?.userData.setCutaway?.(false);sky.studio(false);
  avatar.visible = true;
  cameraReady = false;
  refresh();
}
const pathDirection = V();

function say(msg) {
  $("#message").textContent = msg;
  if (recordedHint(msg) && !$("#panel").open && !$("#play-break").open && !narrator.readingManually)
    narrator.announce(msg, whereVoice);
  $("#message").classList.add("show");
  clearTimeout(messageTimeout);
  messageTimeout = setTimeout(
    () => $("#message").classList.remove("show"),
    3900,
  );
}
function hint(msg) {
  navHint = msg;
  clearTimeout(hintTimeout);
  hintTimeout = setTimeout(() => {
    navHint = "";
    refresh();
  }, 6500);
  refresh();
}
function hud(msg) {
  const status = $("#status");
  const label = status.querySelector("span");
  if (label.textContent !== msg) {
    label.textContent = msg;
    narrator.paint();
    const clip = recordedHint(msg);
    if (clip !== lastHintClip) {
      lastHintClip = clip;
      clearTimeout(hintSpeechTimer);
      if (clip && narrator.automatic) hintSpeechTimer = setTimeout(() => {
        if (!$("#panel").open && !$("#play-break").open && !document.hidden && !narrator.readingManually)
          narrator.announce(clip, $("#speak-hint"));
      }, 550);
    }
  }
  if (status.hidden !== !msg) status.hidden = !msg;
}
function tone(f, delay = 0, len = 0.3) {
  musicEngine.note(f, delay, len);
}
function chord() {
  [523, 659, 784].forEach((v, i) => tone(v, i * 0.09, 0.5));
}
$("#count").textContent = earned.size;
function treeSet(on) {
  treeMode = on;
  destination = null;
  if (on) {
    treeRest = false;
    mode = "walk";
    yaw = Math.PI;
    moveToTree(0);
  } else if (zone === "out") {
    treeRest = true;
    const p = avatar.position;
    yaw = Math.atan2(tree.position.x - p.x, tree.position.z - p.z);
    pitch = 0.04;
    zoom = 2.2;
  }
}
function moveToTree(p) {
  const pos = tree.userData.path(p);
  tree.localToWorld(pos);
  avatar.position.copy(pos);
  const ahead = p < .99 ? tree.localToWorld(tree.userData.path(p + .01)) : tree.userData.cabin.at(0, .36);
  avatar.rotation.y = Math.atan2(ahead.x - pos.x, ahead.z - pos.z);
  if (treeMode) {
    yaw = Math.atan2(pos.x - ahead.x, pos.z - ahead.z);
    pitch = 0.1;
    zoom = 2.6;
  }
}
function startCanopyWalk(up) {
  if(game.active)game.cancel();
  destination=null; roomRoute=[]; held.clear(); keys.clear(); jumpT=-1;
  const cabin=tree.userData.cabin;
  treeMode=treeRest=false;
  treeJourney=up ? { up, ramp:game.treeProgress, deck:0 } : {
    up, ramp:zone==="treeTop"?1:game.treeProgress, deck:zone==="treeTop"?2.25:0,
    approach:zone==="treeTop"?avatar.position.clone():null, approachEnd:cabin.at(0,2.25),
  };
  if(!up) setZone("out");
  near=null;
  refresh();
}

function moveCanopyJourney(dt) {
  const trip=treeJourney, cabin=tree.userData.cabin;
  const p=avatar.position, before=p.clone(), speed=3.4;
  if(trip.approach){
    const d=trip.approachEnd.clone().sub(p);
    if(d.length()<=speed*dt){p.copy(trip.approachEnd);trip.approach=null;}
    else p.addScaledVector(d.normalize(),speed*dt);
  }else if(trip.up&&trip.ramp<1){
    trip.ramp=Math.min(1,trip.ramp+dt*.15);
    p.copy(tree.localToWorld(tree.userData.path(trip.ramp)));
  }else if(trip.up||trip.deck>0){
    trip.deck=T.MathUtils.clamp(trip.deck+dt*speed*(trip.up?1:-1),0,3.14);
    p.copy(cabin.at(0,trip.deck));
  }else{
    trip.ramp=Math.max(0,trip.ramp-dt*.18);
    p.copy(tree.localToWorld(tree.userData.path(trip.ramp)));
  }
  const delta=p.clone().sub(before);
  if(delta.lengthSq()>.000001){
    avatar.rotation.y=Math.atan2(delta.x,delta.z);
    yaw=avatar.rotation.y+Math.PI;
    pitch=.015;
  }
  if(trip.up&&trip.deck>=3.14){
    treeJourney=null;
    setZone("treeTop");
    zoom=2.75;
    updateNear();
    refresh();
  }else if(!trip.up&&trip.ramp<=0){
    avatar.visible=true;
    treeJourney=null;
    travel("tree");
  }
  return 1;
}

function startStarSlide(auto = 0) {
  clearPlay();
  const localGround = (x,z) => slidePoint(V(x,slideGround(x,z),z));
  slideRun = {
    stage:"approach",climb:0,progress:0,speed:0,bells:0,eye:false,auto,
    path:[localGround(-1.36,-3.07),localGround(-1.28,-1.65),localGround(-.40,-1.65),slidePoint(slideClimbPoint(0))],
  };
  avatar.visible=true;
  refresh();
}

function showSlideControls() {
  const run=slideRun;
  if(run.stage==="slide") {
    $("#controls span").textContent="";
    hud("");
    button(actButton,"举手欢呼",()=>avatar.userData.gesture("cheer",1.3),"sparkles");
    button(extra,run.eye?"跟拍视角":"滑梯视角",()=>{
      run.eye=!run.eye;
      avatar.visible=!run.eye;
      cameraReady=false;
      refresh();
    },"camera");
  } else if(run.stage==="top") {
    hud("");
    button(actButton,"坐下滑出去",()=>{
      run.stage="slide";
      run.speed=1.7;
      avatar.userData.sit(true);
      cameraReady=false;
      refresh();
    },"sparkles");
    button(leave,"沿楼梯下去",()=>{run.stage="climb";run.auto=-1;refresh();},"footprints");
  } else if(run.stage==="climb") {
    $("#controls span").textContent=touch?"按住方向键爬楼梯":"↑ 往上爬 · ↓ 下楼";
    hud("");
    button(actButton,run.auto===1?"停一停":"爬上去",()=>{
      run.auto=run.auto===1?0:1;
      refresh();
    },"footprints");
    button(leave,"回到地面",()=>{run.auto=-1;refresh();},"footprints");
  } else {
    hud("");
  }
}

function moveStarSlide(dt, direction) {
  const run=slideRun, p=avatar.position;
  if(run.path) {
    const here=run.path[0], delta=here.clone().sub(p);
    if(delta.length()<dt*3.3){
      p.copy(here);
      run.path.shift();
    } else p.addScaledVector(delta.normalize(),dt*3.3);
    if(delta.x||delta.z)avatar.rotation.y=Math.atan2(delta.x,delta.z);
    if(run.path.length===0){
      run.path=null;
      if(run.stage==="approach")run.stage="climb";
      else {
        const finished=run.stage==="exit";
        slideRun=null;
        near=null;
        avatar.rotation.x=avatar.rotation.z=0;
        avatar.visible=true;
        yaw=avatar.rotation.y+Math.PI;
        zoom=5.15;
        cameraReady=false;
        updateNear();
        if(finished)say(starSlideLines.finished);
      }
      refresh();
    }
    return 1;
  }
  if(run.stage==="climb") {
    if(!direction&&!run.auto)return 0;
    const movement=direction||run.auto;
    const before=p.clone();
    run.climb=T.MathUtils.clamp(run.climb+dt*.17*movement,0,1);
    p.copy(slidePoint(slideClimbPoint(run.climb)));
    if(p.distanceToSquared(before)>.0001)avatar.rotation.y=Math.atan2(p.x-before.x,p.z-before.z);
    if(run.climb===1){
      avatar.rotation.y=0;
      run.stage="top";run.auto=0;
      keys.clear();held.clear();
      tone(784,0,.32);
      refresh();
    } else if(run.climb===0&&movement<0) {
      run.stage="return";
      run.path=[V(-.58,slideGround(-.58,-1.64),-1.64),V(-1.28,slideGround(-1.28,-1.65),-1.65),
        V(-1.36,slideGround(-1.36,-3.22),-3.22)].map(slidePoint);
      refresh();
    }
    return 1;
  }
  if(run.stage==="slide") {
    const {curve,length,bells}=starSlide;
    const energy=Math.sqrt(2.89+8.9*(slideClimbPoint(1).y-curve.getPointAt(run.progress).y));
    const brake=T.MathUtils.smoothstep(run.progress,.88,1);
    run.speed=T.MathUtils.lerp(Math.min(10.3,energy),1.7,brake);
    run.progress=Math.min(1,run.progress+dt*run.speed/length);
    const f=starSlide.frame(run.progress);
    p.copy(slidePoint(f.center.clone().addScaledVector(f.up,.095)));
    avatar.rotation.set(-Math.asin(f.along.y)*.42,Math.atan2(f.along.x,f.along.z),-f.across.y*.57);
    for(const bell of bells.slice(run.bells)) {
      if(run.progress<bell.t)break;
      bell.start=clock;
      tone([587,740,988][run.bells],0,.48);
      effects.emit(bell.charm.getWorldPosition(V()),14);
      run.bells++;
    }
    if(run.progress===1) {
      run.stage="exit";
      run.path=[V(slideExit[0],groundY(...slideExit),slideExit[1])];
      avatar.userData.sit(false);
      avatar.rotation.x=avatar.rotation.z=0;
      avatar.visible=true;
      refresh();
    }
  }
  return 0;
}

function slideCamera(pos,aim) {
  const run=slideRun,p=avatar.position;
  if(run.stage==="slide") {
    const f=starSlide.frame(run.progress);
    if(run.eye)pos.copy(p).addScaledVector(f.up,.78).addScaledVector(f.along,.12);
    else {
      const behind=Math.max(0,run.progress-2.65/starSlide.length);
      pos.copy(slidePoint(starSlide.curve.getPointAt(behind))).add(V(0,1.55,0));
      if(run.progress<.075)pos.lerp(p.clone().add(V(0,1.44,-2.85)),1-run.progress/.075);
    }
    const ahead=starSlide.curve.getPointAt(Math.min(1,run.progress+3.3/starSlide.length));
    aim.copy(slidePoint(ahead)).add(V(0,run.eye?.60:.76,0));
    if(run.progress>.96)aim.addScaledVector(f.along,2.2*T.MathUtils.smoothstep(run.progress,.96,1));
    return;
  }
  const dx=p.x-slideSite[0], dz=p.z-slideSite[1];
  const radial=V(dx,0,dz).normalize();
  const deck=run.stage==="top";
  pos.copy(p).addScaledVector(radial,deck?1.1:2.65).add(V(deck?2.8:0,deck?1.6:1.78,deck?-2.12:0));
  aim.copy(p).add(V(0,.88,deck?1.9:0));
}

function castleRoomName(){
  if(avatar.position.y < 2.30)return "兔兔城堡 · 客厅";
  const {z,x}=avatar.position;
  const room=x>10.4&&hangingRooms.find(room=>z>room.z[0]&&z<room.z[1]);
  return "兔兔城堡 · "+(room?.name || (x>10.4 && (z< -11.85 || z> -5.95) ? "悬桥" : "二楼卧室"));
}
game = makeActivities({
  outdoors,
  roomGarden: house,
  roomMuseum: museumRoom,
  groundY,
  makeButterfly,
  makeRabbit,
  scene,
  tree,
  avatar,
  hud,
  stamp,
  say,
  hint,
  tone,
  chord,
  spark: (p) => effects.emit(p),
  has: (id) => earned.has(id),
  refresh,
  setTree: treeSet,
  playMelody: (ns) => {
    const installed=paperStudio.installed();
    if(installed)return installed;
    ns.forEach((n,i)=>tone(n,i*.28,.48));
    return null;
  },
});
let festivalOuting=false;
try{festivalOuting=sessionStorage.getItem("zoo-topia.festival-invitation")==="1";}catch{}
function festivalTracking(on){festivalOuting=on;try{if(on)sessionStorage.setItem("zoo-topia.festival-invitation","1");else sessionStorage.removeItem("zoo-topia.festival-invitation");}catch{}}
stations = makePlayStations({
  avatar,
  house,
  museum: museumRoom,
  backdrop:stage=>sky.backdrop(stage),readSky:()=>sky.key,
  showPanel,closePanel,
  getPhoto:lastPhoto,openLanternAtCove,cutCamera:()=>{cameraReady=false;},playSample:musicEngine.paper,
  scopeSky(k){const old=sky.snapshot();if(k!==old){restoreSky(k);atmosphere();updateTimeButton();}return old;},
  hasPhoto: kind => !!lastPhoto(kind),
  festivalFlag:i=>i===0?(earned.has("motortrail")||milestones.some(m=>!!lastPhoto(m.id))):earned.has(i===1?"seaplane":"beacon"),
  openSideGame:(id,entry)=>beginStation(id,entry),
  letSnow(name){stopStation();travel("snowfriend");sky.select("snow");atmosphere();updateTimeButton();refresh();say("《"+name+"》飘进乐园啦");},
  openIceRink:()=>beginStation("iceskate"),
  visitInvitation(id){festivalTracking(true);openStampActivity(id);},
  takePhoto: kind => { capturePending = kind; },
  outdoors,
  riverZ,
  hud,
  tone,
  vehicleCall: kind => musicEngine.vehicleCall(kind),
  stamp,
  refresh,
  say,
  spark: (p, n) => effects.emit(p, n),
  gesture: (n, d) => avatar.userData.gesture?.(n, d),
});
const picnic=makePicnicRoute(outdoors,groundY,avatar,game.entities.find(e=>e.id==="feed").node,id=>earned.has(id));
function nextPicnicStop() {
  picnic.track(true);
  const next=picnic.next;
  travel(next?.id ?? "feed");
  if (next) {
    narrator.announce(entryLine("picnic"), whereVoice);
  } else {
    picnic.startPortrait();
    cameraReady=false;
    refresh();
  }
}
const rainbowStar = terrain.getObjectByName("山顶星");
const visitors = [
  [-6, 13],
  [9, 8],
  [-12, -7],
  [8, -13],
  [-5, -17],
  [15, -4],
  [2, 17],
];
const friends = visitors.map(([x, z], i) => {
  const obj = makeRabbit(["#b77c7b", "#6c8aa0", "#c39954"][i % 3],["#f3decc","#bb9787","#dcc9b3","#ead6c8"][i%4]);
  site(obj, x, z);
  obj.scale.setScalar(0.72 + (i % 3) * 0.08);
  return { obj, x, z, i, phase:i, greeting:false };
});
const pinEls = [];
for (const loc of locs.filter((l) => l.pin)) {
  const b = document.createElement("button");
  b.className = "pin";
  b.innerHTML = icon(loc.icon) + loc.name;
  b.onclick = () => travel(loc.id);
  $("#pins").append(b);
  pinEls.push({ b, loc });
}
paintIcons($("#pins"));
const actButton = $("#act"),
  extra = $("#extra"),
  leave = $("#leave");
function button(el, label, fn, symbol, illustratedContent) {
  el.hidden = !label;
  el.disabled = false;
  if (!label) return;
  const picture = actionPicture(symbol, label);
  const leading = picture ? pictureMarkup(picture) : icon(symbol || "hand");
  const content = illustratedContent || leading;
  el.classList.add("picture-control");
  el.setAttribute("aria-label", label);
  el.title = label;
  if (el.dataset.content !== content) {
    el.innerHTML = content;
    const caption = document.createElement("span");
    caption.hidden = true;
    caption.className = "control-label";
    el.append(caption);
    el.dataset.content = content;
    paintIcons(el);
  }
  el.querySelector(".control-label").textContent = label;
  el.onclick = fn;
}
const actionNames = {
  locktable:"游轮过船闸",flowercart:"种一车花",shellport:"乘船去贝壳湾",pond:"进入观察舱",
  balloonride:"坐进热气球吊篮",...voyageLabels,
  motor:"坐到爸爸后座",bicycle:"坐进自行车拖车",rowboat:"登船划桨",
  airmailpier:"水上飞机送邮包",cablefoot:"坐缆车上山",cabletop:"坐缆车下山",snowfriend:"堆个雪人",leafpress:"做树叶拓印",balloons:"放飞气球",overlook:"看落日",
  heart: "点亮爱心",
  bridge: "开始漫游",
  castle: "打开城堡大门",
  museum: "进入博物馆",
  wheel: "坐摩天轮",
  carousel: "骑旋转木马",
  coaster: "搭乘小火车",
  starslide:"登上滑梯",
  slideexit:"回滑梯入口",
  bus: "乘坐校园巴士",
  tree: "登上树屋",
  garden: "寻找蝴蝶",
  water: "给花浇水",
  harvest: "去拔胡萝卜",
  feed: "分享胡萝卜",
  boat: "放一只纸船",
  music: "转动音乐盒",
  mirrorbench:"看看万花筒",
  constellation: "拼出兔子星座",
};
const cloudPicks = $("#cloud-picks");
const cloudButtons = [...cloudPicks.querySelectorAll("button")];
cloudButtons.forEach((b,i)=>b.onclick=()=>chooseCloud(i));
function chooseCloud(slot) {
  const result=voyages.hunt?.choose(slot);
  if(!result)return;
  if(!result.matched){say(result.hint);return;}
  if(result.complete){stamp("clouds");chord();say("三位云朋友找齐了，云朵收藏章已收入手册");}
  else {tone(660);say("找到"+result.name+"啦！一起飞去下一站。");}
  refresh();
}
let roomEye=false,roomAbove=false,roomRoute=[],roomPlanner;
const roomLens=$("#room-view");
roomLens.onclick=()=>{
  if(zone==="house"&&!resting){
    const above=roomEye;roomEye=!roomEye&&!roomAbove;roomAbove=above;
  }else{roomEye=!roomEye;roomAbove=false;}
  if(resting)tvClose=false;
  cameraReady=false;refresh();
};
function refresh() {
  if (!game) return;
  if (!guideQueued) {
    guideQueued = true;
    queueMicrotask(updateSceneGuide);
  }
  button(roomLens, resting?(roomEye?"看电视":"环顾客厅"):(roomEye&&zone==="house"?"房间俯视":roomEye||roomAbove?"跟随视角":"眼睛视角"), roomLens.onclick, resting&&roomEye?"clapperboard":roomAbove?"scan":"eye");
  roomLens.hidden=zone==="out"||!!inspect||!!stations?.active||!!game.active||mode!=="walk";
  if(salon&&!inspect)salon.userData.showRoof?.(!(roomAbove&&!roomLens.hidden));
  const tvView=$("#tv-closeup");tvView.hidden=!(resting&&television?.custom);
  if(!tvView.hidden){button(tvView,tvClose?"看客厅":"看近一点",tvView.onclick,tvClose?"armchair":"eye");tvView.setAttribute("aria-pressed",String(tvClose));}
  helmetOn(outings.active==="motor"||!!stations?.ferry?.riding);
  umbrella.carry(sky.key==="rain" && zone==="out" && mode==="walk" && avatar.visible &&
    !ride && !voyages.id && !outings.active && !scooting && !stations?.active && !game.active && !inspect &&
    !treeMode && !treeRest && !slideRun && !castleEntry && !sunsetWatch && !picnic.portrait);
  const huntClue=voyages.hunt?.ready ? voyages.hunt.shape : null;
  cloudPicks.hidden = !huntClue;
  const chartIcon=stations?.scope?.icon;
  $("#status").classList.toggle("cloud-clue",!!huntClue || !!chartIcon);
  $("#star-reticle").hidden=(!stations?.scope || stations.done)&&!stations?.whales?.scoped;
  $("#status i").style.setProperty("--icon",chartIcon || (huntClue?'url("/rebuilt/cloud-hunt/'+huntClue+'.png")':'url("/icons/sparkles.svg")'));
  showRideControls();
  if(balloonOptics&&(!voyages.balloon||sky.key!=="dawn"))closeBalloonOptics();
  $("#balloon-levels").hidden = !voyages.balloon||!!balloonOptics;
  $("#balloon-glory").hidden=!(voyages.balloon&&sky.key==="dawn"&&!voyages.balloon.landing);
  $("#recenter-motor").hidden = outings.active !== "motor";
  $("#motor-tracks").hidden=outings.active!=="motor"||roadbook.active;
  rideLens.visible();
  $("#window-art").hidden=!glassSeat();
  $("#meteor-radiant").hidden=!(sunsetWatch?.kind==="meteors"&&sunsetWatch.mark);
  const lens = $("#lens");
  lens.hidden = true;
  $("#pad").hidden = mode !== "walk" || !!ride || !!inspect || (slideRun && slideRun.stage !== "climb");
  $("#portrait").hidden =
    mode !== "walk" ||
    !!ride ||
    !!inspect ||
    !!stations?.active ||
    !!game.active || !!slideRun;
  $("#pins").hidden = mode !== "aerial";
  $("#overview").hidden = mode === "aerial";
  const where =
    mode === "aerial"
      ? "全园鸟瞰"
      : slideRun ? starSlideName
      : ride
        ? places[ride.id].name
        : zone === "house"
          ? castleRoomName()
          : zone === "museum"
            ? "黄金树图书馆 · 森林博物馆"
            : zone === "treeTop" ? "风铃树屋 · 树冠观星屋"
              : treeMode || treeRest || treeJourney
              ? "风铃树屋"
              : near?.leaf ? "森林寻叶" : near?.name || (leafWalk ? "森林寻叶" : "乐园小径");
  $("#location span").textContent = where;
  $("#controls span").textContent =
    mode === "aerial"
      ? "拖动环顾 · 滚轮拉近"
      : touch
        ? "拖动画面环顾"
        : ride
          ? "拖动环顾 · 欣赏风景"
          : "方向键移动 · 拖动环顾 · E 互动";
  button(extra, "");
  button(leave, "");
  button(actButton, "");
  const nextToScooter = zone==="out" && mode==="walk" && !scooting && !inspect && !ride && !castleEntry && !game.active && !stations?.active && avatar.position.distanceTo(scooter.position)<2.0;
  $("#scooter").hidden=!nextToScooter;
  if (picnic.portrait) {
    $("#pad").hidden=$("#portrait").hidden=$("#scooter").hidden=true;
    $("#location span").textContent="溪边野餐";
    $("#controls span").textContent="给兔芽和朋友拍张合影";
    hud("");
    button(extra,"换个姿势",()=>picnic.gesture(),"rabbit");
    button(actButton,"按下快门",()=>{capturePending="picnic";},"camera");
    button(leave,"继续游园",()=>travel("feed"),"footprints");
    return;
  }
  if (voyages.id) {
    const flying = voyages.id === "plane";
    $("#pad").hidden = $("#portrait").hidden = $("#scooter").hidden = true;
    $("#location span").textContent = voyages.hunt?.active ? "云朵捉迷藏" : flying ? "云朵观光航班" : "星河游轮";
    $("#controls span").textContent = "拖动环顾";
    const basket = voyages.balloon;
    if (basket) {
      if(balloonOptics){
        $("#location span").textContent="吊篮晨雾观察";
        $("#controls span").textContent="拖动取景 · 向云层找热气球的影子";
        hud(basket.height<12?"吊篮正升向云边":"彩色光环围在你影子的方向");
        button(extra,"找吊篮的影子",()=>{balloonOptics.guide();cameraReady=false;},"scan");
        button(actButton,"拍云上光环",()=>takeFogPhoto("cloudglory",balloonOptics),"camera");
        button(leave,"回到吊篮",()=>{closeBalloonOptics();refresh();},"eye");
        return;
      }
      $("#location span").textContent = "织彩热气球";
      $("#controls span").textContent = "选高度 · 拖动看风景";
      $("#balloon-levels").querySelectorAll("button:not(#balloon-glory)").forEach((b,i) => {
        b.setAttribute("aria-pressed", String(basket.target === i+1));
        b.classList.toggle("visited",basket.has(i+1)); b.disabled=basket.landing;
      });
      hud(basket.landing ? "吊篮正在慢慢落地" : "看过的风景 · "+basket.count+" / 3");
      button(extra,voyages.onboardView?"看热气球":"吊篮视角",()=>{
        voyages.toggleView(); yaw=0; pitch=.12; cameraReady=false;
        avatar.visible=!voyages.onboardView;refresh();
      },"eye");
      button(actButton,"拍高空明信片",()=>{capturePending="balloonride";},"camera");
      button(leave,basket.landing?"正在落地":"落回草地",()=>{basket.land();refresh();},"footprints");
      return;
    }
    const pilot=voyages.weatherFlight;
    if(pilot){
      const stage=pilot.stage,air=stage==="air",onGround=stage==="runway"||stage==="landed";
      $("#location span").textContent="气象小飞行员";
      $("#controls span").textContent=air?"左右转弯 · 上下升降 · 航图选目的地":"可在航图选择目的地";
      $("#pad").hidden=!air||!touch;
      button(extra,"气象飞行图",pilot.chart,"map");
      if(air||onGround)button(actButton,onGround?(stage==="landed"?"再飞一次":"滑跑起飞"):pilot.guiding?"我来驾驶":"请领航员带路",pilot.main,"plane");
      button(leave,air?"自动返航":stage==="return"?"正在返航":"离开航班",air?pilot.home:()=>travel("plane"),"footprints");
      if(stage==="return")leave.disabled=true;
      return;
    }
    const school = voyages.school;
    if (school) {
      $("#location span").textContent = "彩环飞行课";
      $("#controls span").textContent = "左右调方向 · 上下调高度";
      $("#pad").hidden = school.round === 3;
      hud(school.hint());
      if (school.round < 3) button(actButton,"帮我对准",() => school.assist(),"plane");
      button(leave,"回到机场",() => travel("plane"),"footprints");
      return;
    }
    const hunt=voyages.hunt;
    if (hunt?.active) hud(hunt.ready ? (hunt.round+1)+" / 3　"+hunt.prompt : hunt.round<3 ? "飞往第"+(hunt.round+1)+"朵动物云" : "云朋友找齐了");
    else hud(riverPost.traveling ? "把明信片送到对岸" : "");
    if(hunt?.ready){
      $("#controls span").textContent="点动物云或按 1–3";
      cloudButtons.forEach((b,i)=>b.setAttribute("aria-label",(i+1)+" 号，"+hunt.nameAt(i)));
      button(leave,"回到机场",()=>travel("plane"),"footprints");
      return;
    }
    button(extra, voyages.onboardView ? "跟拍视角" : "乘客视角", () => {
      if(lensKind()){rideLens.swap();return;}
      voyages.toggleView();
      yaw = 0; pitch = .12; cameraReady = false;
      avatar.visible = !voyages.onboardView;
      refresh();
    }, "eye");
    if (flying) button(actButton, "拍航拍明信片", () => { capturePending = "plane"; }, "camera");
    else button(actButton, "拉响汽笛", () => {
      musicEngine.whistle();
      voyages.whistle();
    }, "bell");
    button(leave, flying ? "回到机场" : "回到码头", () => travel(voyages.id), "footprints");
    return;
  }
  if(outings.active){
    const id=outings.active,rowing=id==="rowboat";
    $("#portrait").hidden=$("#scooter").hidden=true;$("#pad").hidden=outings.docking||outings.paused;
    $("#location span").textContent=places[id].name;
    $("#controls span").textContent=rowing?"↑ / ↓ 划桨 · ← / → 转向":"↑ 加速 · ↓ 刹车倒行 · ← / → 转向";
    button(extra,passengerView?"跟拍视角":"乘客视角",()=>{if(id==="motor"){rideLens.swap();return;}passengerView=!passengerView;avatar.visible=!passengerView;cameraReady=false;refresh();},"eye");
    if(id==="motor"&&motorTracks&&motorTracks.mode!=="idle"){
      const m=motorTracks.mode;
      if(m==="record"){
        button(actButton,"保存这条小路",motorTracks.finish,"map");
        button(leave,outings.paused?"继续骑行":"沿路停车",motorTracks.pause,"power");
      }else{
        $("#controls span").textContent="拖动调整镜头 · 转向就能接手";
        button(actButton,m==="arrived"?"继续自己骑":outings.paused?"继续回放":"暂停回放",m==="arrived"?motorTracks.resume:motorTracks.pause,m==="arrived"?"flag":"power");
        button(leave,m==="arrived"?"下车走走":"接手自己骑",m==="arrived"?leaveOuting:motorTracks.resume,"footprints");
      }
      return;
    }
    if(roadbook.active){
      $("#controls span").textContent="沿园路巡游 · 拖动调整镜头";
      $("#pad").hidden=true;hud(roadbook.hint());
      if(roadbook.complete){
        button(actButton,"翻开骑行路书",openMotorBook,"book-open");
        button(leave,"下车走走",leaveOuting,"footprints");
      }else{
        if(roadbook.settled)button(actButton,"拍下"+roadbook.next.name,roadbook.shutter,"camera");
        else if(!roadbook.waiting)button(actButton,outings.paused?"继续巡游":"沿路停车",()=>{outings.toggle();refresh();},"power");
        button(leave,"结束路书",()=>{roadbook.stop();hud("");refresh();},"book-open");
      }
      return;
    }
    if(rowing){
      button(actButton,outings.docking?"正在靠岸":"划回码头",()=>{outings.dock();refresh();},"sailboat");
    }else{
      button(actButton,outings.paused?"继续骑行":"沿路停车",()=>{outings.toggle();refresh();},"power");
      if(outings.paused)button(leave,"下车走走",leaveOuting,"footprints");
    }
    return;
  }
  if(scooting){
    $("#portrait").hidden=true;
    $("#location span").textContent="滑板车";
    $("#controls span").textContent=touch?"↑ 蹬地 · ↓ 刹车 · 左右转向":"W 蹬地 · A / D 转向 · S 或空格刹车";
    button(actButton,"停靠下车",()=>{parkScooter();updateNear();refresh();},"footprints");
    return;
  }
  if(sunsetWatch){
    $("#location span").textContent = sunsetWatch.kind === "fogbow" ? "山顶雾虹观察" : sunsetWatch.kind === "meteors" ? "山顶流星雨" : sunsetWatch.kind === "aurora" ? "山间极光" : sunsetWatch.kind === "rainbow" ? "雨后彩虹" : sunsetWatch.kind === "fireflies" ? "山间萤火" : "落日观景台";$("#pad").hidden=true;$("#portrait").hidden=true;$("#scooter").hidden=true;
    if(sunsetWatch.kind==="fogbow"){
      button(extra,"拍清晨雾虹",()=>takeFogPhoto("fogbow",sunsetWatch.lens),"camera");
      button(leave,"背对太阳",()=>{sunsetWatch.lens.guide();cameraReady=false;hud("看，白色圆弧横在雾里");},"scan");
      $("#controls span").textContent="拖动找雾虹，把白色圆弧的最高处放进画面";
    }else if(sunsetWatch.kind==="meteors"){
      const watch=sunsetWatch;
      button(extra,watch.plate?"正在曝光":"曝光六秒",()=>{if(!watch.plate){watch.plate=meteorExposure();watch.seconds=null;refresh();}},"camera");
      extra.disabled=!!watch.plate;
      button(leave,watch.mark?"收起标记":"找辐射点",()=>{watch.mark=!watch.mark;refresh();},"scan");
      $("#controls span").textContent=watch.mark?"顺着亮线往回看，流星像从这个方向散开":"把相机架在山顶，拍下流星划过的亮线";
    }else button(extra, "拍风景明信片", () => { capturePending = sunsetWatch.kind; }, "camera");
    button(actButton,"结束观景",()=>{finishSunset();refresh();},"footprints");return;
  }
  if (resting) {
    $("#portrait").hidden = true;
    $("#pad").hidden = true;
    $("#location span").textContent = "贝壳沙发";
    button(
      actButton,
      television.index < 0 ? "打开绘本电视" : "下一页绘本",
      advanceStory,
      "clapperboard",
    );
    if (television.index >= 0)
      button(
        extra,
        "关电视",
        () => {
          television.off();
          refresh();
        },
        "power",
      );
    button(leave, "站起来", standFromSofa, "armchair");
    hud(
      television.index < 0
        ? "坐好啦，打开电视看绘本"
        : television.title+" · " + (television.index + 1) + " / "+television.total,
    );
    return;
  }
  if (castleEntry) {
    $("#portrait").hidden = true;
    $("#pad").hidden = true;
    hud("城门打开了，走进客厅");
    return;
  }
  if (stations?.active) {
    $("#pad").hidden = true;
    $("#location span").textContent = stationNames[stations.active];
    $("#controls span").textContent = touch
      ? "点选物件或下方按钮"
      : "点选物件 · 数字键选择";
    if(stations.active==="kite"){
      $("#controls span").textContent=touch?"拖动牵线，或点风铃圈":"方向键牵线 · 点击风铃圈";
      $("#pad").hidden=true;
    }
    if(stations.active==="snowfriend")$("#controls span").textContent=touch?"拖动滚雪球":"拖动或按方向键滚雪球";
    if(stations.mirrors){
      const scope=stations.mirrors,stage=scope.stage;
      $("#controls span").textContent=stage==="lens"?"拖动或用左右键转筒 · 点花纹放彩片":stage==="bench"?"选镜片夹角，或看看筒里":"这幅花窗挂在博物馆的展台上";
      button(actButton,stage==="lens"?"收藏这朵花窗":stage==="bench"?"看看筒里":"拍展览合影",scope.main,stage==="display"?"camera":"sparkles");
      if(stage!=="bench")button(extra,stage==="lens"?"回到展台":"继续做花窗",stage==="lens"?scope.bench:scope.lens,"eye");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.hidden=stage==="display"||stage==="light"?i<10:stage==="bench"?i>=3&&i!==10:i<3||i===11;
        if(i===11){b.textContent=stage==="light"?"花窗正面":"看看彩光";b.setAttribute("aria-label",b.textContent);}
        if(i<3)b.setAttribute("aria-pressed",String([4,6,8][i]===scope.count));
        if(i===9)b.setAttribute("aria-pressed",String(scope.held));
        if(i===7)b.disabled=scope.num<=1;
      }
    }
    if(stations.ferry){
      const ferry=stations.ferry,s=ferry.state,driving=s.stage==="boarding"||s.stage==="leaving",park=s.stage==="parked",moored=s.stage==="moored";
      $("#pad").hidden=!touch||!driving;
      $("#controls span").textContent=driving?"上下前后骑 · 左右对准车位":park?"扣好两条绑带再出港":moored?"解开绑带，再骑向小岛":"拖动镜头看海湾";
      button(actButton,ferry.label(),ferry.action,driving?"footprints":"ship");
      actButton.disabled=(park&&!(s.front&&s.rear))||(moored&&(s.front||s.rear))||["opening","closing"].includes(s.stage);
      button(extra,ferry.watching?"回到渡轮":ferry.overview?"回到车前":"看整艘渡轮",ferry.view,"eye");
      const mail=$("#gamekeys").children[3];mail.hidden=s.stage!=="quay"&&s.stage!=="arrived";
      mail.textContent=s.stage==="arrived"?(ferry.order?"把邮袋交给水上飞机":"换乘水上飞机"):ferry.order?"看岛邮袋":"带上岛邮袋";
      mail.setAttribute("aria-label",mail.textContent);
      for(const [i,k] of ["front","rear"].entries()){
        const b=$("#gamekeys").children[i];b.hidden=!park&&!moored;
        b.textContent=(moored?"解开":"扣好")+(i?"后轮":"前轮")+"绑带";b.setAttribute("aria-label",b.textContent);
        b.disabled=moored?!s[k]:s[k];
      }
    }
    if(stations.squirrels){
      const nest=stations.squirrels,s=nest.state,ready=s.phase==="ready",full=s.cached.length===3;
      $("#pad").hidden=true;
      $("#controls span").textContent=nest.wide?"点草地上的地标 · 拖动环顾":"拖动看松鼠 · 打开手记选藏果地";
      const label=s.phase==="finished"?"从秋天再玩":!ready?(s.phase==="season"?"正在下雪":"观察松鼠"):s.winter?"去雪里找找":full?"等到下雪":"选个藏果地";
      button(actButton,label,nest.main,s.phase==="finished"?"rotate-ccw":s.winter?"scan":"leaf");actButton.disabled=!ready&&s.phase!=="finished";
      button(extra,nest.wide?"靠近松鼠":"看整片林子",nest.view,"eye");
      $("#gamekeys").children[1].disabled=!ready||(!s.winter&&full);
    }
    if(stations.soar){
      const glider=stations.soar,stage=glider.stage,air=stage==="flight";
      $("#pad").hidden=!touch||!air;
      $("#controls span").textContent=air?"左右压坡度 · 上下调机头 · 找上升风":"从草地牵引起飞，松绳后滑翔";
      const label=stage==="parked"?"牵引起飞":stage==="tow"?"松开牵引绳":air?(glider.guided?"自己掌杆":"选择航向"):stage==="rest"?"回到机库再飞":"机轮正在滑跑";
      button(actButton,label,glider.main,"plane");actButton.disabled=stage==="rollout";
      button(extra,glider.bridge?"看整架滑翔机":"坐进滑翔舱",glider.view,"eye");
      const [,field,ridge,brake]=$("#gamekeys").children;field.hidden=ridge.hidden=brake.hidden=!air;
      brake.textContent=glider.spoilers?"收回减速板":"展开减速板";brake.setAttribute("aria-label",brake.textContent);brake.setAttribute("aria-pressed",String(glider.spoilers));
    }
    if(stations.sand){
      const beach=stations.sand;
      $("#controls span").textContent=beach.walking?"拖动环顾海湾":touch?"在沙上拖动挖沟，轻点倒扣沙桶":"拖动挖沟 · 方向键移动工具 · 空格使用";
      button(actButton,beach.cycling?"潮水正在流动":"让海水涨潮",beach.tide,"waves");actButton.disabled=beach.cycling;
      button(extra,beach.walking?"继续玩沙":"走近沙堡",beach.view,"eye");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.hidden=beach.walking&&i<6;if(i<4)b.setAttribute("aria-pressed",String(i===beach.mode));if(i===4)b.disabled=!beach.canUndo;if(i===5)b.disabled=beach.guided>=10;
        b.dataset.sandTool=String(i);
      }
    }
    if(stations.captain){
      const ship=stations.captain,sailing=ship.stage==="sailing",moored=ship.stage==="moored";
      $("#pad").hidden=!touch||!sailing;
      $("#controls span").textContent=sailing?"左右转舵 · 上下加减速 · 靠近黄线系缆":"选择码头，或坐进驾驶台";
      const label=moored?(ship.transferring?"乘客正在上下船":"出发去"+ship.destination):sailing?"系好缆绳":ship.stage==="tying"?"正在系缆":"正在收舷梯";
      button(actButton,label,ship.main,"ship");actButton.disabled=(!moored&&!sailing)||ship.transferring;
      button(extra,ship.bridge?"看整艘游轮":"坐进驾驶台",ship.view,"eye");
      const [,gear,left,right,guide]=$("#gamekeys").children;
      gear.hidden=left.hidden=right.hidden=guide.hidden=!sailing;
      gear.textContent="车钟 · "+ship.gear;gear.setAttribute("aria-label",gear.textContent);
      guide.textContent=ship.guided?"我来掌舵":"请领航员带路";guide.setAttribute("aria-label",guide.textContent);
    }
    if(stations.reef){
      const sub=stations.reef,watch=sub.watching;
      $("#pad").hidden=!touch||watch;
      $("#controls span").textContent=watch?"从观察窗看看它的游姿":"左右转舵 · 上浮下潜 · 拖动环顾";
      button(actButton,watch?"拍观察照":"发出声呐",()=>{
        sub.sonar();
        if(!watch && sub.wave) musicEngine.vehicleCall("sonar");
      },watch?"camera":"scan");actButton.disabled=!watch&&sub.wave;
      button(extra,watch?"收起观察窗":sub.cockpit?"看整艘潜艇":"坐进驾驶舱",sub.view,"eye");
      const [chart,gear,observe,helm]=$("#gamekeys").children;chart.dataset.reefChart="";
      gear.hidden=observe.hidden=watch;gear.textContent="螺旋桨 · "+sub.gearLabel;gear.setAttribute("aria-label",gear.textContent);
      observe.disabled=!sub.near;helm.hidden=watch||!sub.guided;
    }
    if(stations.mill){
      const mill=stations.mill;
      $("#controls span").textContent=mill.flower>=0?"看看花瓣和叶片":mill.close?"水流推动木斗，曲柄带动提水泵":touch?"点水槽转向，让水流进花圃":"方向键选水槽 · 空格转向";
      button(actButton,mill.flower>=0?"下一块花圃":"转动水槽",mill.flower>=0?mill.visitFlower:mill.rotate,mill.flower>=0?"flower-2":"hand");actButton.hidden=mill.close&&mill.flower<0;
      button(extra,mill.close?"看整个花园":"走近水车",mill.view,"eye");
      const controls=$("#gamekeys").children;
      for(const i of [0,2])controls[i].hidden=mill.close;
      controls[5].hidden=mill.flower>=0;
      const gate=controls[1];gate.dataset.millGate="";gate.textContent="闸门 · "+mill.gateLabel;gate.setAttribute("aria-label",gate.textContent);
    }
    if(stations.paperSnow){
      const craft=stations.paperSnow,folded=craft.folded;
      $("#controls span").textContent=folded?(touch?"点纸剪一处 · 展开看花纹":"方向键移动剪口 · 空格剪纸"):"可以收藏，也可以让它飘进乐园";
      button(actButton,folded?"剪这里":"收藏这朵雪花",folded?()=>craft.cut():craft.save,folded?"hand":"book-open");actButton.disabled=craft.busy||(!folded&&!craft.count);
      button(extra,folded?"慢慢展开":"折回去剪",craft.toggle,"snowflake");extra.disabled=craft.busy;
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.dataset.snowCut=String(i);
        b.hidden=(i<7&&!folded)||(i===8&&folded);
        b.disabled=craft.busy||(i===5||i===8)&&!craft.count;
        if(i<4)b.setAttribute("aria-pressed",String(i===craft.tool));
        if(i===4||i===6){b.textContent=i===4?"剪口 · "+craft.size:"纸色 · "+craft.paper;b.setAttribute("aria-label",b.textContent);}
      }
    }
    if(stations.promenade){
      const liner=stations.promenade;
      $("#pad").hidden=!touch||liner.scoped||liner.overview;
      $("#controls span").textContent=liner.scoped?"从游轮观景台远望贝壳湾":liner.overview?"拖动环看游轮 · 选一个地方走走":"方向键走动 · 拖动看海";
      button(actButton,liner.label,liner.act,liner.scoped?"eye":"ship");
      button(extra,liner.overview?"到甲板散步":"看整艘船",liner.view,"eye");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        if(i===7||i===8){b.hidden=liner.stage!=="dock"||liner.scoped;continue;}
        b.hidden=i>=5?!liner.scoped:liner.scoped&&i!==4;
        b.dataset.deckChoice=String(i);
        const label=i<3?["去船头","去船尾","上观景台"][i]+(liner.has(i)?" ✓":""):i===3?(liner.stage==="dock"?"出港航行":liner.rush?"恢复观光航速":"驶回码头"):i===4?"拍甲板明信片":i===6?(liner.birdView?"转向灯塔":"找伴船的海鸟"):liner.zoomed?"拉远一点":"再看近些";
        b.textContent=label;b.setAttribute("aria-label",label);
      }
    }
    if(stations.sailing){
      const boat=stations.sailing,s=boat.stage;
      $("#pad").hidden=!touch||s!=="sailing";
      $("#controls span").textContent=s==="sailing"?(touch?"方向键转舵，也可点水面":"← → 转舵 · 点水面选航向"):"选航线和帆色";
      button(actButton,s==="dock"?"扬帆出港":s==="arrived"?"再开一趟":boat.guided?"我来掌舵":"请水獭领航",boat.main,"sailboat");
      button(extra,boat.deck?"跟着船看":"坐到舵旁",boat.flip,"eye");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.hidden=i<5?s!=="dock":i<8?s!=="sailing":i===8?s==="sailing"||!boat.canLog:i===9?s!=="arrived":!boat.deck;
        if(i<2)b.setAttribute("aria-pressed",String(i===boat.route));
        if(i>=2&&i<5)b.setAttribute("aria-pressed",String(i-2===boat.style));
        if(i===7)b.setAttribute("aria-pressed",String(boat.automatic));
      }
    }
    if(stations.butterflies){
      const study=stations.butterflies,s=study.step,room=s<0;
      $("#gamekeys").classList.toggle("swallow-stages", study.kind === 1);
      $("#controls span").textContent=room?"点花盆走近，或选要观察的阶段":touch?"拖动换角度 · 拍照收进观察册":"拖动或用方向键换角度 · 空格拍照";
      if(room)button(actButton,"打开观察册",study.notebook,"book-open");
      else{button(actButton,"拍观察照",study.shoot,"camera");actButton.disabled=!!study.shot;button(extra,"花房全景",study.room,"flower-2");}
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.hidden=i<6?!room:i===6||i===7?room:i===8?room||s!==1&&s!==3:room;
        if(i<2)b.setAttribute("aria-pressed",String(i===study.kind));
        if(i===9)b.setAttribute("aria-pressed",String(study.softFocus));
        if(i===8)b.setAttribute("aria-pressed",String(study.hold));
      }
    }
    if(stations.orchard){
      const train=stations.orchard,s=train.stage;
      $("#controls span").textContent=train.instruction;
      button(actButton,train.label,train.main,"rail");actButton.disabled=s==="orchard"&&!train.ready;
      button(extra,train.cockpit?"看整列火车":"到车窗看看",train.view,"eye");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.hidden=i<3?s!=="orchard":i===3?s!=="travel":i===5?s==="travel":i===6?s!=="delivered":false;
        b.disabled=i<2?train.count>=3:i===2?train.count===0:false;
      }
    }
    if(stations.ice){
      const ice=stations.ice,ready=ice.stage==="ready",playing=ice.stage==="skating",watching=!ready&&!playing;
      $("#pad").hidden=!touch||!playing;
      $("#controls span").textContent=watching?"沿着刚才的冰痕回放":touch?"点冰面选方向，或用方向键滑行":"方向键滑行 · 点冰面选落点";
      button(actButton,ready?"出发滑冰":playing?"慢慢停下":"回到冰场",ice.main,ready?"snowflake":playing?"hand":"rotate-ccw");
      if(!watching)button(extra,ice.helper,ice.assist,"rabbit");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.hidden = i < 3 ? !ready : i === 5 ? ready : (i === 4 || i === 6) && !playing;
        if(i<3)b.setAttribute("aria-pressed",String(i===ice.mode));
        if(i===4)b.disabled=!ice.canSave;
        if(i===7)b.setAttribute("aria-pressed",String(ice.wide));
      }
    }
    if(stations.tram){
      const tram=stations.tram, stage=tram.stage;
      $("#controls span").textContent=touch?"滑动画面环顾":"拖动环顾 · V 切换视角";
      button(actButton,tram.action,tram.main,"mountain");actButton.disabled=stage==="closing"||stage==="opening";
      button(extra,tram.windowView?"切到车外":"切到车内",tram.flip,"eye");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        if(i<3)b.setAttribute("aria-pressed",String(tram.moods[i].key===sky.key));
        else b.disabled=!tram.photoReady;
      }
    }
    if(stations.fleet){
      const fleet=stations.fleet,quay=fleet.stage==="quay";
      $("#controls span").textContent=quay?"选一艘灯船，再出港":"点船旁的水面，或按按钮放荷花灯";
      button(actButton,quay?"花船出港":"放一盏荷花灯",fleet.main,quay?"sailboat":"flower-2");
      button(extra,quay?"灯纸 · "+fleet.color:fleet.onboard?"回到岸边看":"上船看看",fleet.help,quay?"droplet":"eye");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.hidden=i<3?!quay:i>3?quay:false;
        if(i<3)b.setAttribute("aria-pressed",String(fleet.boat===i));
      }
    }
    if(stations.lantern){
      const lamp=stations.lantern,data=lamp.read(),water=lamp.stage==="water";
      $("#controls span").textContent=water?"从海上看自己的灯语":touch?"点亮或合上六扇灯窗":"点选灯窗 · 数字键 1–6 开合";
      button(actButton,lamp.action,lamp.main,water?"camera":"sun");actButton.disabled=!data.mask;
      button(extra,lamp.other,lamp.help,water?"rotate-ccw":"droplet");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.hidden=water;b.setAttribute("aria-pressed",String(!!(data.mask&(1<<i))));
        b.style.setProperty("--choice",["#ebc27c","#93cfc2","#eeac93"][data.glass]);
      }
    }
    if(stations.seaplane){
      const plane=stations.seaplane, ready=plane.stage==="ready", arrived=plane.stage==="arrived", flying=plane.stage==="air";
      $("#pad").hidden=!touch||!flying;
      $("#controls span").textContent=touch?"方向键调整飞行 · 点按钮调油门":"← → 转向 · ↑ ↓ 调高度 · [ ] 调油门";
      button(actButton,plane.action,plane.main,"plane");actButton.disabled=!plane.available;
      if(arrived||ready||flying||plane.stage==="taxi")button(extra,arrived?"拍送达合影":plane.assisted?"我来驾驶":"请领航员帮忙",plane.help,arrived?"camera":"hand");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        if(i===5){b.hidden=!(arrived&&plane.relay);continue;}
        if(i===6){b.hidden=false;continue;}
        if(i===7||i===8){b.hidden=i===7?!(flying&&plane.chosenMark):!plane.surveying;
          b.textContent=i===7?(plane.surveying?"收起观察镜":"机腹观察镜"):(plane.armed?"等地标入镜":"拍地标观察照");b.setAttribute("aria-label",b.textContent);continue;}
        b.dataset.airkey=String(i);
        b.hidden=i<2?!ready:i<4?(!flying&&plane.stage!=="taxi"):arrived;
        if(i<2)b.setAttribute("aria-pressed",String(i===plane.route));
        if(i===2||i===3)b.disabled=i===2?plane.power===0:plane.power===2;
        if(i===4){b.textContent=plane.cockpit?"回到跟拍":"进驾驶舱";b.setAttribute("aria-label",b.textContent);}
      }
    }
    if(stations.whales){
      const wh=stations.whales;
      $("#controls span").textContent=wh.scoped?(touch?"拖动望远镜寻找鲸":"拖动或用方向键寻找鲸"):"在甲板观察，或选择海上的浮标";
      button(actButton,wh.action,wh.main,wh.scoped?"camera":"ship");actButton.disabled=!!wh.shot;
      if(wh.stage==="watch")button(extra,wh.other,wh.help,wh.scoped?"eye":"ship");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.disabled=!!wh.shot;
        if(i<3){b.textContent=wh.sites[i].name+(wh.seen(wh.sites[i].id)?" ✓":"");b.setAttribute("aria-pressed",String(i===wh.site));}
        else{b.textContent=wh.scoped?"收起望远镜":"翻开手记";b.setAttribute("aria-label",b.textContent);}
      }
    }
    if(stations.duet){
      const duet=stations.duet, pads=$("#gamekeys").children;
      $("#controls span").textContent=touch?"各点一件乐器，一起合奏":"A 敲月牙鼓 · L 敲花瓣铃";
      button(actButton,duet.mainLabel,duet.main,"music-2");
      if(duet.assistable)button(extra,duet.partner?"我们自己敲":"请小兔敲鼓",duet.assist,"rabbit");
      if(pads.length===4){
        pads[0].disabled=pads[1].disabled=!duet.playable;
        for(let i=0;i<2;i++)pads[i].classList.toggle("duet-cue",duet.cue(i));
        pads[2].hidden=!duet.replayable;pads[3].hidden=duet.mainLabel==="换首曲子"||duet.mainLabel==="停止重听";
      }
    }
    if(stations.writer){
      const w=stations.writer,flying=w.stage==="flying",finished=w.stage==="finished";
      $("#controls span").textContent=flying?"欣赏自己的飞行路线":"画线或选图案，飞机来画";
      button(actButton,flying?(w.fast?"恢复速度":"加快飞行"):finished?"再飞一遍":w.drawn?"开始飞行":"画飞行路线",w.main,"plane");
      if(flying)button(extra,w.follow?"看整幅画":"跟着飞机",w.view,"eye");
      if(finished)button(extra,"拍云画明信片",w.snap,"camera");
      if($("#gamekeys").firstElementChild)$("#gamekeys").firstElementChild.hidden=!w.drawn;
    }
    if(stations.lock){
      const lock=stations.lock,arrived=lock.stage==="arrived";
      $("#controls span").textContent=touch?"点闸门和手轮调水位":"点闸门和手轮 · 1–4 操作 · 空格开船";
      button(actButton,arrived?"返航":lock.stage==="inside"?"开船出闸":"开船进闸",lock.act,"ship");
      actButton.disabled=lock.stage==="entering"||lock.stage==="leaving";
      button(extra,arrived?"拍船闸合影":"帮我一步",lock.help,arrived?"camera":"hand");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.hidden=arrived&&i<4;b.setAttribute("aria-pressed",String(lock.selected(i)));
        if(i===4){b.textContent=lock.aboard?"回到岸边":"上船看看";b.setAttribute("aria-label",b.textContent);}
      }
    }
    if(stations.sled){
      const sled=stations.sled,ready=sled.stage==="ready",arrived=sled.stage==="arrived";
      $("#controls span").textContent=touch?"横向拖动掌舵":"← → 掌舵 · ↑ 加速 · ↓ 减速";
      button(actButton,ready?"推雪橇出发":arrived?"再滑一趟":sled.braking?"恢复滑行":"慢慢滑",sled.main,ready?"snowflake":arrived?"rotate-ccw":"wind");
      if(arrived)button(extra,"拍雪谷合影",sled.snap,"camera");
      else button(extra,sled.assisted?"自己掌舵":"帮我掌舵",sled.assist,"eye");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.hidden=i>=2?!arrived:!ready;if(i<2)b.setAttribute("aria-pressed",String(i===sled.route));
      }
    }
    if(stations.glider){
      const flight=stations.glider,ready=flight.stage==="ready",landed=flight.stage==="landed";
      $("#pad").hidden=true;
      $("#controls span").textContent=touch?"左右拖动瞄准 · 上下调力度":"← → 瞄准 · ↑ ↓ 调力度 · 空格放飞";
      button(actButton,ready?"放飞纸飞机":landed?"回试飞台":"收回纸飞机",flight.launch,ready?"plane":"rotate-ccw");
      if(ready)button(extra,"帮我瞄准",flight.assist,"eye");
      if(landed)button(extra,"拍试飞照",flight.snap,"camera");
      for(const [i,b] of [...$("#gamekeys").children].entries()){
        b.disabled=!ready;b.setAttribute("aria-pressed",String(i===flight.type));
      }
    }
    if(stations.flowers){
      const cart=stations.flowers, choices=$("#gamekeys").children;
      $("#controls span").textContent=touch?"点选花盆 · 选种子":"方向键选花盆 · 1–3 换种子 · 空格种花或浇水";
      const guide = cart.actionGuide();
      button(actButton, guide.label, cart.act, null, flowerTool(guide.picture, guide.caption));
      button(extra, "撤一步", cart.undo, "rotate-ccw");
      extra.disabled = !cart.canUndo;
      button(leave, "继续游园", stopStation, null, flowerTool("trail", "去逛逛"));
      for(let i=0;i<3;i++)choices[i]?.setAttribute("aria-pressed",String(i===cart.seed));
      if(choices[3])choices[3].disabled=!cart.hasFlowers;
      return;
    }
    if(stations.cove){
      const cove=stations.cove;
      $("#pad").hidden=!touch || cove.stage!=="shore";
      $("#controls span").textContent=touch?"点沙滩行走 · 拖动环顾":"方向键行走 · 拖动环顾 · E 互动";
      $("#location span").textContent=cove.stage==="crossing"?"驶向贝壳湾":cove.stage==="balcony"?"海湾灯塔":"月牙贝壳湾";
      if($("#gamekeys").firstElementChild)$("#gamekeys").firstElementChild.hidden=cove.stage!=="balcony";
      if($("#gamekeys").children[1])$("#gamekeys").children[1].hidden=cove.stage!=="shore"&&cove.stage!=="moored";
      if($("#gamekeys").children[3])$("#gamekeys").children[3].hidden=cove.stage!=="shore";
      const label=cove.action();
      if($("#gamekeys").children[2])$("#gamekeys").children[2].hidden=cove.stage==="crossing";
      if(label)button(actButton,label,cove.main,cove.stage==="balcony"?"camera":"shell");
      if(cove.stage==="shore")button(extra,"海湾地图",openCoveMap,"map");
      if(cove.stage==="balcony")button(extra,"回到海滩",cove.backToSand,"footprints");
    }
    if(stations.scope){
      $("#controls span").textContent=touch?"拖动望远镜 · 点亮星图":"方向键移动望远镜 · 空格认星";
      if(!stations.done){
        button(actButton,"认一认",()=>stations.scope.recognize(),"star");
        button(extra,"带我找",()=>stations.scope.guideNext(),"eye");
      }
    }
    if (stations.rail) {
      const rail=stations.rail;
      $("#controls span").textContent=touch?"点格子，再选轨道":"方向键选格 · 1–5 改轨 · 空格发车";
      button(actButton,rail.running?"召回小火车":"试着发车",rail.dispatch,"rail");
      if (rail.canUndo) button(extra,"撤一步",rail.undo,"rotate-ccw");
      for(const b of $("#gamekeys").children)b.disabled=rail.running;
      $("#gamekeys").lastElementChild.hidden=!rail.connected;
    }
    if (stations.done)
      button(
        actButton,
        "再玩一次",
        () => stations.start(stations.active),
        "rotate-ccw",
      );
    else if (stations.active === "pond")
      button(actButton, "拍观察照", stations.shootPond, "camera");
    else if (stations.active === "teatune")
      button(extra, "重听", () => stations.replay(), "music-2");
    button(leave, stations.fromBalcony?"回灯塔露台":stations.cove?"回乐园码头":"继续游园", stations.fromBalcony?stations.returnToBalcony:stopStation, "footprints");
    return;
  }
  if (inspect) {
    $("#location span").textContent = inspect.label;
    $("#controls span").textContent = "拖动转动视角 · 滚轮拉近";
    hud("");
    if (views[inspect.id].length > 1)
      button(
        actButton,
        "下一处细节",
        () =>
          inspectView(
            inspect.id,
            (inspect.index + 1) % views[inspect.id].length,
          ),
        "eye",
      );
    button(leave, "继续游园", stopInspect, "footprints");
    return;
  }
  if (mode === "aerial") {
    hud("");
    button(actButton, "从石桥出发", () => travel("bridge"), "footprints");
    return;
  }
  if (ride) {
    if (ride.exiting > 0) {
      hud("车门已打开，沿踏步回到站台");
      return;
    }
    if (ride.wait > 0 || ride.opening > 0) {
      hud(ride.wait > 0 ? "等候设施靠站" : "正在开门登乘");
      button(leave, "取消乘坐", () => travel(ride.id), "x");
      return;
    }
    button(leave, rideReturn ? "正在返回站台" : "回到站台", returnRide, "flag");
    if (ride.id === "wheel" && !photoTaken)
      button(actButton, "拍下山顶星", takePhoto, "camera");
    if (ride.id === "bus")
      button(
        actButton,
        "按下报站铃",
        () => {
          chord();
          ride.bell = true;
          bus.userData.ringBell?.();
          say("叮咚！下一站，兔芽校园。");
        },
        "bell",
      );
    hud(
      rideReturn
        ? "正在返回站台"
        : !service[ride.id]
          ? "设施已停止 · 按启动继续"
          : {
              carousel: "握住金色扶杆，木马出发了",
              bus: "校园巴士行驶中",
              wheel: "从舱里寻找彩虹拱门",
              coaster: "小火车正在穿过山谷",
            }[ride.id],
    );
    return;
  }
  if (slideRun) {
    showSlideControls();
    return;
  }
  if (treeJourney) {
    hud(treeJourney.up ? "走进树冠观星屋" : "沿栈道回树下");
    return;
  }
  if (zone === "treeTop") {
    hud("");
    if(near?.id==="canopyStars")
      button(actButton,"转动星图",()=>{
        const cabin=tree.userData.cabin;
        say(cabin.turn());chord();effects.emit(cabin.at(0,5.12).add(V(0,1.47,0)));
      },"star");
    button(leave,"沿栈道下楼",()=>startCanopyWalk(false),"footprints");
    return;
  }
  if (game.active) {
    const label = {
      garden: "轻轻招手",
      water: "浇水",
      harvest: "拔起来",
      museum: "点亮星星",
      tree: "摇风铃",
    }[game.active];
    const tool = {garden:"hand", water:"watering-can", harvest:"carrot", museum:"star", tree:"bell"};
    button(actButton, label, () => game.act(), tool[game.active] || "hand");
    if (treeMode)
      button(
        extra,
        "向上走",
        () => {
          advanceTree(0.07);
          refresh();
        },
        "footprints",
      );
    button(
      leave,
      treeMode && game.treeProgress >= .985 ? "进入树冠观星屋" : "结束",
      () => {
        if(treeMode && game.treeProgress >= .985)startCanopyWalk(true);
        else if (treeMode) {
          game.cancel();
          travel("tree");
        } else game.cancel();
      },
      "x",
    );
    return;
  }
  if (treeRest) {
    button(actButton, "进入树冠观星屋", () => startCanopyWalk(true), "trees");
    button(leave, "回到树下", () => startCanopyWalk(false), "footprints");
    return;
  }
  hud(navHint);
  const inspectId =
    zone === "house" ? "house" : zone === "museum" ? "museumRoom" : near?.id;
  if (views[inspectId]) {
    lens.hidden = false;
    lens.onclick = () => inspectView(inspectId);
  }
  if (near?.id === "castle")
    button(
      extra,
      castleOpen ? "合上城门" : "推开城门",
      () => {
        castleOpen = !castleOpen;
        castle.userData.setDoor?.(castleOpen);
        refresh();
      },
      "door-open",
    );
  const offered =
    zone === "house"
      ? (standingHeight()<1 ? "teatune" : null)
      : zone === "museum"
        ? "vitrail"
        : near?.id === "overlook" ? (sky.key==="aurora" ? "stargaze" : "kite")
        : near?.id === "snowfriend" ? "snowsled"
        : near?.id === "leafpress" ? "squirrel"
        : near?.id === "plane" ? "paperglider"
        : near?.id === "garden" ? "butterflies"
        : near?.id === "coaster" ? "woodrail"
        : near?.id === "boat"
          ? "regatta"
          : null;
  if (offered)
    button(
      extra,
      stationNames[offered],
      () => beginStation(offered),
      "gamepad-2",
    );
  if(zone==="house" && near?.id==="music")button(extra,"编一卷纸带",()=>paperStudio.open(),"music-2");
  if (near?.id === "balloons") button(extra, "去坐热气球", () => openStampActivity("balloonride"), "balloon");
  if (near?.id === "motor") button(extra,"骑行头盔工坊",openHelmetStudio,null,'<img class="motor-choice" src="/icons/kids-riding-helmet.svg" alt=""><span>挑头盔</span>');
  if (near?.id === "heart") button(extra,"萤火合奏台",()=>beginStation("fireduet"),"music-2");
  if (near?.id === "shellport") button(extra,"乘游轮去看鲸",()=>beginStation("whalewatch"),"ship");
  if (near?.id === "water") button(extra,"去水车园",()=>beginStation("millgarden"),"flower-2");
  if (near?.id === "snowfriend") button(leave,"去剪纸屋",()=>beginStation("papersnow"),"snowflake");
  if (near?.id === "plane") button(leave,"开气象飞机",openWeatherFlight,"wind");
  if (near?.id === "cruise") button(extra, "河岸邮局", openRiverPost, "stamp");
  if (near?.id === "bus")
    button(
      extra,
      "选座 · " + (busIndex + 1),
      () => {
        busIndex = (busIndex + 1) % bus.userData.seats.length;
        refresh();
      },
      "armchair",
    );
  if (near?.id === "carousel")
    button(
      extra,
      "选木马 · " + (horseIndex + 1),
      () => {
        horseIndex = (horseIndex + 1) % 8;
        const seat = carousel.userData.seats?.[horseIndex];
        if (seat) effects.emit(seat.getWorldPosition(V()));
        refresh();
      },
      "heart",
    );
  if (leafWalk || near?.id === "leafpress" || near?.leaf) {
    button(leave, "叶袋 " + leafBag.size + "/" + leafBag.total, showLeafBag, "book-open");
    if (leafWalk && !offered && near?.id !== "leafpress")
      button(extra, "回拓印桌", () => {
        destination = null;
        if (!walkingGuide.start(places.leafpress, avatar.position)) say("沿小径回到树屋旁的拓印桌。");
      }, "footprints");
  }
  if (near && near.id !== "bridge")
    button(
      actButton,
      near.action || (near.recipient ? (leafMail.pending?.recipient === near.recipient ? "把画信交给" + near.animal : "看门口的画信") : near.leaf ? "拾起" + near.leaf.name
        : near.id === "overlook" && sky.key === "dawn" ? "找清晨的雾虹"
        : near.id === "overlook" && sky.key === "meteors" ? "在山顶看流星"
        : near.id === "overlook" && sky.key === "aurora" ? "看山间极光"
        : near.id === "overlook" && sky.key === "rainbow" ? "看雨后彩虹"
        : near.id === "overlook" && sky.key === "fireflies" ? "看山间萤火"
        : near.id === "sofa"
        ? "坐上沙发"
        : near.id === "fire"
          ? fireside
            ? "熄灭壁炉"
            : "点亮壁炉"
          : near.id === "tv"
            ? television.index < 0
              ? "打开绘本电视"
              : "下一页绘本"
            : actionNames[near.id]),
      () => interact(near.id),
      near.leaf ? "leaf" : near.icon || "hand",
      near.id === "motor" ? '<img class="motor-choice" src="/icons/kids-green-motor.svg" alt=""><span>坐后座</span>' : undefined,
    );
  if (zone !== "out")
    button(
      leave,
      "回到花园",
      () => travel(zone === "house" ? "castle" : "museum"),
      "footprints",
    );
  if (!near && zone === "out") button(actButton, "轻轻跳一下", jump, "jump");
  if(picnic.tracking && zone==="out" && picnic.includes(near?.id)) {
    const next=picnic.next;
    hud("野餐篮 "+picnic.progress+" / 3　"+(next?next.label:"到溪边合影"));
    if(next?.id!==near.id)button(extra,next?"下一站 · "+next.label:"合拍野餐明信片",nextPicnicStop,next?.icon||"camera");
  }
}
const roomBuilders=new Map();
const roomLoads={
  castle:()=>Promise.all([import("./rebuilt/salon-shell.js"),import("./rebuilt/picture-show.js")]).then(([room,picture])=>()=>{
    salon=room.makeCastleRoom();house.add(salon);television=picture.makePictureShow(salon.userData.tvScreen);
  }),
  museum:()=>Promise.all([import("./rebuilt/museum-atrium.js"),import("./rebuilt/library-finish.js"),import("./rebuilt/mirror-exhibit.js")]).then(([room,finish,glass])=>()=>{
    museumInterior=room.makeMuseumRoom();museumRoom.add(museumInterior);finish.makeReadingLight(T,museumRoom);museumRoom.userData.mirrorExhibit=glass.makeMirrorExhibit(museumRoom);
  })
};
function prepareRoom(id){
  if(roomBuilders.has(id))return null;
  return roomLoads[id]().then(build=>roomBuilders.set(id,build));
}
function setZone(newZone) {
  if(newZone==="house"&&!salon)roomBuilders.get("castle")();
  if(newZone==="museum"&&!museumInterior)roomBuilders.get("museum")();
  zone = newZone;roomEye=roomAbove=false;roomRoute=[];
  const inside = zone === "house" || zone === "museum";
  outdoors.visible = !inside;
  scene.userData.waterReflectionLevel=inside?null:WATER_Y;
  house.visible = zone === "house";
  museumRoom.visible = zone === "museum";
  atmosphere();
}
function restoreSky(state){if(typeof state==="string")sky.select(state,false);else sky.selectClock(state.minute,state.running,false);}
function finishSunset(){
  if(!sunsetWatch)return;
  restoreSky(sunsetWatch.previous);sunsetWatch=null;atmosphere();updateTimeButton();avatar.visible=true;cameraReady=false;
}
function clearPlay() {
  clearTimeout(hintSpeechTimer);
  lastGuideId = "";
  motorTracks?.stop();
  resetCameraPointers();roadbook.stop();
  narrator.stop();walkingGuide.stop();
  capturePending = false;paperStudio.stopRoom();
  picnic.stopPortrait();
  riverPost.cancel();
  balloonOptics=null;
  if (voyages.id) { voyages.cancel(); avatar.userData.sit(false); avatar.visible=true; }
  if(outings.active){weather.endRide();delete avatar.userData.rowingPhase;delete avatar.userData.passenger;avatar.userData.grip(null);outings.exit();passengerView=false;avatar.visible=true;avatar.userData.sit(false);}
  finishSunset();
  if(scooting) parkScooter();
  resting = false;
  salon?.userData.setCutaway?.(false);sky.studio(false);
  if (ride) ride.obj.userData.setDoor(0, ride.index);
  castleEntry = null;
  castleOpen = false;
  castle.userData.setDoor?.(false, true);
  stations?.stop();
  musicEngine.duck(false);
  inspect = null;
  if (game.active) game.cancel();
  treeMode = treeRest = false; treeJourney = null;
  if(slideRun){slideRun=null;avatar.userData.sit(false);avatar.rotation.x=avatar.rotation.z=0;}
  ride = null;
  rideReturn = false;
  photoTaken = false;
  destination = null;
  jumpT = -1;
  navHint = "";
  leafWalk = false;
  near = null;
  keys.clear();
  held.clear();
  hud("");
}
function travel(id) {
  musicEngine.enter();
  closePanel();
  clearPlay();
  mode = "walk";
  setZone("out");
  const loc = places[id] || places.bridge,
    [x, z] = loc.p;
  avatar.visible = true;
  avatar.position.set(x, groundY(x, z), z);
  yaw =
    {
      garden: 0.12,
      harvest: 0.12,
      boat: -0.35,
      feed: 0.1,
      coaster: 0.35,
      starslide:Math.PI,
      wheel: 0,
      tree: 0,
      carousel: 0,
      bus: 0.2,
    }[id] || 0;
  pitch = 0.06;
  zoom = id==="starslide" ? 8.7 : 5.15;
  avatar.rotation.set(0, Math.PI + yaw, 0);
  cameraReady = false;
  pendingArrival = id;
  itinerary.visit(id);
  updateNear();
  refresh();
  canvas.focus({ preventScroll: true });
}
function aerial() {
  closePanel();
  clearPlay();
  mode = "aerial";
  setZone("out");
  avatar.visible = false;
  orbitYaw = 0;
  orbitPitch = 0.493;
  orbitRadius = 64;
  cameraReady = false;
  refresh();
}
async function enter(id) {
  const loading=prepareRoom(id);
  if(loading && !await waitForPlace(loading,places[id].name,"正在打开房间…"))return false;
  if(loading)closePanel();
  clearPlay();
  mode = "walk";
  setZone(id === "castle" ? "house" : "museum");
  avatar.visible = true;
  if(id==="castle")avatar.position.set(-3.75,.035,2.92);else avatar.position.set(0,.035,4.25);
  yaw = 0;
  pitch = 0.15;
  zoom = 3.2;
  cameraReady = false;
  updateNear();
  if (id === "castle") say("音乐盒旁藏着一张星图。手册里记着三颗星的位置。");
  else say("走近黄金树，把旅途中找到的三颗星点亮。");
  refresh();return true;
}
function beginRide(id) {
  clearPlay();
  const obj = rides[id],
    period = periods[id],
    phase = phases[id],
    seats = obj.userData.seats || [obj.userData.seat];
  const turns = Math.ceil((phase / period) * seats.length);
  const index =
    id === "bus"
      ? busIndex
      : id === "wheel"
        ? (seats.length - (turns % seats.length)) % seats.length
        : id === "carousel"
          ? horseIndex
          : 0;
  const atStation =
      id === "bus" || id === "coaster"
        ? 0
        : (period * (1 - index / seats.length)) % period,
    wait = (atStation - phase + period) % period;
  ride = {
    id,
    obj,
    seat: seats[index],
    base: atStation,
    wait,
    approachRate: Math.max(1, wait / 3.6),
    t: 0,
    opening: 2.25,
    exiting: 0,
    index,
    view: "seat",
    path: null,
    door: 0,
    start: avatar.position.clone(),
  };
  yaw = 0;
  pitch = 0;
  photoTaken = false;
  refresh();
}
function returnRide() {
  if (!ride || rideReturn || ride.exiting || ride.opening || ride.wait) return;
  rideReturn = true;
  ride.opening = 0;
  ride.speed = Math.max(
    1,
    ((ride.obj.userData.period || periods[ride.id]) - ride.t) / 2.8,
  );
  hud("正在返回站台…");
  refresh();
}
function takePhoto() {
  if (!ride || ride.id !== "wheel") return;
  const pos = ride.seat.getWorldPosition(V());
  if (pos.y - wheel.position.y < 6.2) {
    say("等吊舱再升高一点，就能看见山顶星。");
    return;
  }
  const framed = rainbowStar.getWorldPosition(V()).project(camera);
  if (
    framed.z <= -1 ||
    framed.z >= 1 ||
    Math.abs(framed.x) > 0.7 ||
    Math.abs(framed.y) > 0.6
  ) {
    ride.view = "seat";
    const angles = photoAngles(ride, rainbowStar.getWorldPosition(V()));
    yaw = angles.yaw;
    pitch = angles.pitch;
    avatar.visible = false;
    cameraReady = false;
    say("看，彩虹拱门！再按一次快门，把它留在手册里。");
    return;
  }
  photoTaken = true;
  capturePending = "wheel";
  hud("正在收好云端星");
  refresh();
}
$("#tv-closeup").onclick=()=>{roomEye=false;tvClose=!tvClose;cameraReady=false;refresh();};
async function showBookOnTV(title,color,items){
  closePanel();if(!await openStampActivity("screen"))return;
  try{
    const page=await television.install(title,color,items);
    if(!page||!resting)return;
    tvClose=true;cameraReady=false;refresh();say("开始放映《"+title+"》");
    if(television.total===1)stamp("screen");
  }catch{television.off();refresh();say("这一页暂时没有载入，可以从书架重试。");}
}
async function advanceStory() {
  try{
    const title=await television.next();if(!title)return;
    tone([523,659,784][television.index%3],0,.4);say(title);
    if(television.index===television.total-1)stamp("screen");refresh();
  }catch{say("这一页没能打开，可以再翻一次。");}
}
function standFromSofa() {
  destination=null;roomRoute=[];held.clear();keys.clear();
  roomEye=false;avatar.visible=true;resting = false;
  avatar.position.set(2.12, 0.035, 1.67);
  cameraReady = false;
  updateNear();
  refresh();
}
function interact(id,initialYaw=0) {
  if (!id) return;
  walkingGuide.stop();
  if(id==="starslide"){startStarSlide();return;}
  if(id==="slideexit"){startWalkGuide("starslide",null,true);return;}
  const home = leafHomes.find(h => h.id === id);
  if (home && zone === "out" && mode === "walk") { visitLeafHome(home); return; }
  if (zone === "out" && mode === "walk" && woodlandLeaves.get(id)) {
    collectWoodlandLeaf(id);
    return;
  }
  if (id === "cruise" || id === "plane" || id === "balloonride") {
    rideLens.resetTrip();voyages.board(id);
    avatar.userData.sit(id !== "balloonride");
    destination = null; jumpT = -1; yaw = initialYaw; pitch = .12;rideLens.restoreTrip();
    cameraReady = false; refresh(); return;
  }
  if(["motor","bicycle","rowboat"].includes(id)){
    rideLens.resetTrip();outings.board(id,avatar);destination=null;jumpT=-1;
    if (id === "motor") {
      resetMotorView();
      yaw = (3 * Math.PI) / 4;
      rideLens.restoreTrip();
    } else {
      yaw = id === "rowboat" ? -.89 : -1.52;
      pitch = 0.065;
    }
    cameraReady=false;
    avatar.userData.sit(true);if(id==="motor")cameras(0);refresh();return;
  }
  if(id==="mirrorbench"){beginStation("mirrors");return;}
  if(id==="airmailpier"){beginStation("seaplane");return;}
  if(id==="cablefoot"||id==="cabletop"){beginStation("cablecar",id==="cabletop");return;}
  if(id==="locktable"){beginStation("canallock");return;}
  if(id==="shellport"){beginStation("shellcove");return;}
  if(id==="snowfriend" || id==="pond" || id==="flowercart"){beginStation(id);return;}
  if(id==="leafpress"){
    openLeafRubbing(showPanel,{bag:leafBag, onCollection:()=>stamp("leafpress"), close:closePanel, recent:recentLeaf, writeLetter:openLetterDesk});
    recentLeaf = undefined;
    return;
  }
  if(id==="balloons"){avatar.userData.gesture("reach",1.4);eveningGarden.release(avatar.position,avatar.rotation.y);tone(784,0,.36);say("气球随风升起了");return;}
  if (id === "overlook") {
    const kind = sky.key==="dawn"?"fogbow":["rainbow","fireflies","aurora","meteors"].includes(sky.key) ? sky.key : "sunset";
    sunsetWatch = {previous:sky.snapshot(), elapsed:0, kind};
    if(kind==="fogbow")sunsetWatch.lens=fogLens(sky.sunDirection);
    if (kind === "sunset") sky.select("dusk",false);
    atmosphere(); updateTimeButton(); avatar.visible=false; cameraReady=false; refresh(); return;
  }
  if(zone==="house"&&salon.userData.loft.controls[id]){
    const {message,notes}=salon.userData.loft.controls[id]();
    notes.forEach((note,i)=>tone(note,i*.17,.39));
    say(message);
    return;
  }
  if (zone === "house" && furniture[id]) {
    if (id === "tv") {
      advanceStory();
      return;
    }
    if (id === "fire") {
      fireside = !fireside;
      salon.userData.setFireplace(fireside);
      tone(fireside ? 523 : 330, 0, 0.2);
      say(fireside ? "炉火点着了" : "炉火熄灭了");
      refresh();
      return;
    }
    destination=null;roomRoute=[];held.clear();keys.clear();
    resting = true;roomEye=roomAbove=false;avatar.visible=true;
    avatar.position.set(2.17, 1.145, 3.12);
    avatar.rotation.y = Math.PI - 0.06;
    cameraReady = false;
    refresh();
    return;
  }
  if (id === "castle" || id === "museum") {
    if (id === "castle") {
      prepareRoom("castle")?.catch(()=>{});
      castleEntry = { elapsed: 0, from: avatar.position.clone() };
      castleOpen = true;
      castle.userData.setDoor?.(true);
      refresh();
    } else enter(id);
    return;
  }
  if (rides[id]) {
    beginRide(id);
    return;
  }
  if (id === "bridge") {
    travel("bridge");
    return;
  }
  if (id === "heart") {
    village.lightShow();
    stamp("heart");
    chord();
    effects.emit(village.heart.position.clone().add(V(0, 2, 0)), 45);
    say("爱心亮起来啦！给身边的朋友送个拥抱。");
    return;
  }
  game.start(id === "constellation" ? "museum" : id);
}
function updateNear() {
  if(outings.active || voyages.id || picnic.portrait || treeJourney || slideRun)return;
  if(zone==="treeTop"){
    const next=tree.userData.cabin.local(avatar.position).z>2.84 ? {id:"canopyStars",name:"星图转盘"} : null;
    if(next?.id!==near?.id){near=next;refresh();}
    return;
  }
  if(scooting) return;
  if(mode==="walk" && zone==="out" && !ride && !inspect && !castleEntry && !stations?.active && !game.active)
    $("#scooter").hidden=avatar.position.distanceTo(scooter.position)>=2 || treeMode || treeRest;
  if (
    resting ||
    castleEntry ||
    stations?.active ||
    inspect ||
    ride ||
    treeMode ||
    treeRest ||
    mode !== "walk"
  )
    return;
  if(zone==="house") {
    const location=$("#location span"), name=castleRoomName();
    if(location.textContent!==name)location.textContent=name;
  }
  if(zone==="out" && !walkingGuide.target)itinerary.near(avatar.position.x,avatar.position.z);
  const cand =
    zone === "out"
      ? locs.filter((l) => l.id !== "bridge").concat(leafHomes.filter(h => leafMail.pending?.recipient === h.recipient || leafMail.picture(h)))
      : zone === "house"
        ? standingHeight()>=landingHeight-.08 ? upstairsSpots : standingHeight()<.55 ? [insideSpots.music, ...Object.values(furniture)] : []
        : [insideSpots.constellation,insideSpots.mirrorbench];
  let best = null,
    bestD = Infinity;
  for (const l of cand) {
    const d = Math.hypot(
      avatar.position.x - l.p[0],
      avatar.position.z - l.p[1],
    );
    if(l.id==="starslide" && avatar.position.z>slideSite[1]-2.45)continue;
    if (d < bestD && d < (l.action ? 1.16 : l.recipient ? 1.8 : zone === "out" ? 2.85 : 3.8)) {
      best = l;
      bestD = d;
    }
  }
  if (zone === "out" && !game.active) {
    const leaf = woodlandLeaves.nearby(avatar.position);
    if (leaf && Math.hypot(avatar.position.x - leaf.p[0], avatar.position.z - leaf.p[1]) < bestD)
      best = leaf;
  }
  if (pendingArrival) {
    const preferred = cand.find((l) => l.id === pendingArrival);
    if (preferred) best = preferred;
    pendingArrival = "";
  }
  if (near?.id !== best?.id) {
    near = best;
    refresh();
    if(near?.id==="starslide")narrator.announce(entryLine("starslide"),whereVoice);
  }
}
function jump() {
  if (!ride && !treeMode && !treeJourney && !slideRun && zone!=="treeTop" && jumpT < 0) jumpT = 0;
}
function advanceTree(d) {
  const before=game.treeProgress;
  const p = T.MathUtils.clamp(before + d, 0, 1);
  game.setTreeProgress(p);
  moveToTree(p);
  if((before>=.985)!==(p>=.985))refresh();
}
function inFootprint(x, z) {
  return (
    (Math.abs(x) < 8.2 && Math.abs(z - 3) < 5.78) ||
    (Math.abs(x) < 12.4 && Math.abs(z + 28) < 6.9) ||
    Math.hypot(x + 21, z + 5) < 1.65 ||
    Math.hypot(x-slideSite[0],z-slideSite[1]) < 2.28
  );
}
function canWalk(x, z) {
  if (zone !== "out") {
    if(zone==="treeTop")return tree.userData.cabin.space(V(x,standingHeight(),z));
    if(zone==="house")return salonWalkable(x,z,standingHeight());
    if(Math.abs(x)>6.6||z< -5.9||z>5.2)return false;
    if (zone === "museum" && Math.hypot(x, z + 3.43) < 1.8) return false;
    return true;
  }
  if (
    groundY(x, z) < -0.16 ||
    village.solids.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)
  )
    return false;
  if (x < -37 || x > 45 || z < -38 || z > 34 || inFootprint(x, z)) return false;
  return true;
}
function salonWalkable(x,z,feet){
  const floor=walkHeight(salon,x,z,feet,.035);
  if(!Number.isFinite(floor)||!salonSpace(x,z,floor+1.24)||salonFurnitureAt(x,z)>floor+.06)return false;
  if(loftSpace(x,z,floor+.06,.2))return true;
  if(z < -6.83 && floor<.08)return false;
  if(z < -6.3 && floor>.08){
    const radius=Math.hypot(x-6.7,z+7.52);
    if(floor<2.56&&(radius<.77||radius>1.80))return false;
    if(floor>=2.56&&x>6.5&&(z> -7.99||z< -9.65))return false;
  }
  return true;
}
function walkingFloor(x,z,feet){
  if(zone==="house")return walkHeight(salon,x,z,feet,.035);
  if(zone==="treeTop")return tree.userData.cabin.at(0,0).y;
  if(zone!=="out")return .035;
  let h=groundY(x,z);
  for(const landmark of walkLandmarks){
    if(Math.abs(x-landmark.position.x)<7&&Math.abs(z-landmark.position.z)<7)
      h=walkHeight(landmark,x,z,feet,h);
  }
  return h;
}
function standingHeight(){
  return avatar.position.y-(jumpT>=0?Math.sin(Math.PI*jumpT/.68)*.72:0);
}
function move(dx, dz, dt) {
  const p = avatar.position;
  const feet=standingHeight();
  const onTerrain=zone==="out"&&Math.abs(feet-groundY(p.x,p.z))<.015;
  const reachable=(x,z)=>{
    if(!canWalk(x,z))return false;
    const next=walkingFloor(x,z,feet);
    return Math.abs(next-feet)<=.40 || (onTerrain && next===groundY(x,z));
  };
  if(reachable(p.x+dx,p.z+dz)){
    p.x+=dx;p.z+=dz;
  }else{
    if (reachable(p.x + dx, p.z)) p.x += dx;
    if (reachable(p.x, p.z + dz)) p.z += dz;
  }
  avatar.rotation.y = T.MathUtils.damp(
    avatar.rotation.y,
    avatar.rotation.y +
      Math.atan2(
        Math.sin(Math.atan2(dx, dz) - avatar.rotation.y),
        Math.cos(Math.atan2(dx, dz) - avatar.rotation.y),
      ),
    14,
    dt,
  );
}
function showPanel(title, html) {
  const samePage = $("#panel").open && !$("#sheetbody .station-loading") && $("#panel h2").textContent === title;
  clearTimeout(hintSpeechTimer);
  narrator.stop();parkCamera.release();travelBooks?.release();paperStudio.stop();helmetStudio?.stop();
  $("#panel h2").textContent = title;
  $("#sheetbody").innerHTML = html;
  paintIcons($("#sheetbody"));
  keys.clear();
  held.clear();resetCameraPointers();
  if (!$("#panel").open) $("#panel").showModal();
  const body = $("#sheetbody");
  const picker = !!body.querySelector(".games-list");
  firstVisit.panel(picker);
  queueMicrotask(() => playPointer.panel(body));
  const custom = body.querySelector("[data-speak-guide], .station-loading");
  const line = panelLines[title] || (body.querySelector(".window-art") && panelLines["旅行雾窗"]);
  currentPanelWords = custom || firstVisit.step === 2 ? "" :
    line || body.querySelector("p:not(:empty)")?.textContent.trim() || panelHelp;
  narrator.paint();
  if (line && !samePage) narrator.announce(line, firstVisit.step === 2 ? $("[data-tour-hear]") : panelVoice);
}
function closePanel() {
  if ($("#panel").open) $("#panel").close();
}
$("#close").onclick = closePanel;
$("#panel").onclick = (e) => {
  if (e.target === $("#panel")) closePanel();
};
function startWalkGuide(id,routeId=null,followRoute=false){
  const origin=zone==="house"?"castle":zone==="museum"?"museum":slideRun?"starslide":voyages.id||outings.active||ride?.id||(mode==="aerial"?"bridge":null);
  if(origin)travel(origin);
  else {closePanel();clearPlay();avatar.visible=true;mode="walk";updateNear();refresh();}
  musicEngine.enter();navHint="";hud("");
  if(origin===id)return;
  const [tx,tz]=places[id].p;
  if(Math.hypot(avatar.position.x-tx,avatar.position.z-tz)<0.22){
    pendingArrival=id;const visited=itinerary.visit(id);updateNear();if(!visited)say("到"+places[id].name+"啦");return;
  }
  if(!walkingGuide.start(places[id],avatar.position,routeId,followRoute))say("这边暂时找不到步行路线，可以从地图直接到达");
}
$("#map").onclick = () => {
  const map = locs
    .filter((l) => l.map)
    .map(
      (l) =>
        '<button data-place="' +
        l.id +
        '" style="left:' +
        l.map[0] +
        "%;top:" +
        l.map[1] +
        '%">' +
        icon(l.icon) +
        l.name +
        "</button>",
    )
    .join("");
  showPanel(
    "乐园地图",
    '<div class="map-modes" role="group" aria-label="出发方式"><button data-map-mode="direct" aria-pressed="true">直接到达</button><button data-map-mode="guide" aria-pressed="false">'+icon("wind")+'风车引路</button><button data-open-route>排路线</button></div><div class="route-summary" data-route-summary hidden></div><div class="map-art">' +
      map +
      '</div><div class="places">' +
      locs
        .filter((l) => !l.map)
        .map(
          (l) =>
            '<button data-place="' +
            l.id +
            '">' +
            icon(l.icon) +
            l.name +
            "</button>",
        )
        .join("") +
      "<button data-aerial>" +
      icon("scan") +
      "俯瞰全园</button></div>",
  );
  $("#sheetbody [data-open-route]").onclick=itinerary.edit;
  itinerary.attachMap($("#sheetbody"));
  let guide=false;
  const modes=$("#sheetbody .map-modes");
  modes.onclick=e=>{
    const selected=e.target.closest("[data-map-mode]");if(!selected)return;
    guide=selected.dataset.mapMode==="guide";
    for(const b of modes.querySelectorAll("[data-map-mode]"))b.setAttribute("aria-pressed",String(b===selected));
  };
  $("#sheetbody").querySelectorAll("[data-place]").forEach(b=>b.onclick=()=>guide?startWalkGuide(b.dataset.place):travel(b.dataset.place));
  $("#sheetbody [data-aerial]").onclick = aerial;
};
const riverPost = makeRiverPost();
function openRiverPost() {
  riverPost.edit(showPanel, () => {
    closePanel();
    interact("cruise");
    voyages.showMail();
  });
}
const postcards = {
  ...butterflyPostcards,
  mirrors:["zoo-topia.museum-glass.v1","我的万花窗展览","挂在博物馆里的万花窗作品"],
  weatherflight:["zoo-topia.weather-flight-photo.v1","气象飞行明信片","从气象飞机上拍下的园区和天空"],
  reefturtle:["zoo-topia.reef-turtle.v1","海龟草甸观察照","观察艇旁游过的小海龟"],
  reefjelly:["zoo-topia.reef-jelly.v1","月亮水母观察照","水母的伞盖和触手"],
  ferrydolphin:["zoo-topia.ferry-dolphin-photo.v1","从双岬号看海豚跃浪","短吻真海豚在船头浪边跃出水面的瞬间"],
  motorferry:["zoo-topia.motor-ferry-photo.v1","双岬号过海明信片","带着摩托车渡过双岬海湾"],
  squirrelfall:["zoo-topia.squirrel-autumn-photo.v1","枫林里的红松鼠","红松鼠在秋天的树林里藏榛子"],
  squirrelwinter:["zoo-topia.squirrel-winter-photo.v1","雪地里的红松鼠","红松鼠在雪地里找秋天藏下的榛子"],
  sailplane:["zoo-topia.sailplane-photo.v1","云雀号滑翔明信片","山谷里的滑翔机和草地机场"],
  sandcastle:["zoo-topia.sandcastle-photo.v1","我的沙堡明信片","月牙湾的沙塔和亲手挖出的水沟"],
  harbourpilot:["zoo-topia.harbour-berth.v1","云汐号靠泊照","云汐号和浮码头之间的舷梯"],
  reefray:["zoo-topia.reef-ray.v1","蓝点鳐观察照","蓝点鳐在沙洲上方游动"],
  millgarden:["zoo-topia.mill-garden-photo.v1","溪谷花园明信片","亲手接通的水道与花圃"],
  promenade:["zoo-topia.promenade-photo.v1","海湾游轮明信片","从海湾大游轮上拍下的风景"],
  sailboat:["zoo-topia.bay-sailing.v1","我的帆船返航照","兔芽和水獭驾着小帆船回港"],
  ...Object.fromEntries(milestones.map(m=>[m.id,["zoo-topia."+m.id+"-postcard.v1",m.name+"骑行照","和爸爸经过"+m.name+"路牌"]])),
  orchardtrain:["zoo-topia.orchard-train-postcard.v1","我的果园送货照","把满载苹果和梨的列车开回红站"],
  iceskate:["zoo-topia.ice-skating.v1","松铃冰场合影","兔芽和企鹅在松林冰场上留下冰刀画"],
  tramscenery:["zoo-topia.tram-view.v1","山谷索道纪念照","缆车沿着山腰经过乐园"],
  tramdawn:["zoo-topia.tram-dawn.v1","缆车上的晨雾","在缆车上看山谷晨雾"],
  tramfall:["zoo-topia.tram-fall.v1","缆车上的枫林","透过缆车看秋日枫林"],
  tramsnow:["zoo-topia.tram-snow.v1","缆车上的飘雪","在缆车上看雪落进乐园"],
  flotilla:["zoo-topia.flotilla-postcard.v1","海湾灯船明信片","水岸花灯和乘坐的灯船"],
  beacon:["zoo-topia.lighthouse-signal.v1","我设计的灯语","从船头看见自己设计的灯塔信号"],
  airpostwest:["zoo-topia.air-post-west.v1","松针邮屋送达照","载着画报的水上飞机停在松针邮屋"],
  airposteast:["zoo-topia.air-post-east.v1","蓝莓面包房送达照","载着面粉的水上飞机停在蓝莓面包房"],
  whaleblow:["zoo-topia.whale-blow-postcard.v1","呼气的雾柱","座头鲸浮上海面换气"],
  whalefin:["zoo-topia.whale-fin-postcard.v1","拍水的长鳍","座头鲸举起长长的胸鳍"],
  whaletail:["zoo-topia.whale-tail-postcard.v1","下潜的尾鳍","座头鲸的尾鳍花纹"],
  skywriter:["zoo-topia.skywriting-postcard.v1","我的云画明信片","飞机在云海上画出的彩色路线"],
  canallock:["zoo-topia.canal-lock-postcard.v1","我的船闸合影","游轮驶过石岸的船闸"],
  snowsled:["zoo-topia.snow-sled-postcard.v1","雪谷小屋合影","兔芽坐着木雪橇抵达可可小屋"],
  paperglider:["zoo-topia.paper-flight-postcard.v1","纸飞机试飞照","停在草地上的折纸飞机"],
  flowercart:["zoo-topia.flower-cart-postcard.v1","我的小花车明信片","亲手种植的六盆小花"],
  shellcove:["zoo-topia.shell-cove-postcard.v1","贝壳湾灯塔明信片","从点亮的海湾灯塔看潮水和沙滩"],
  airmark0:["zoo-topia.airmark-0.v1","海上的测风浮台","从机腹观察镜拍下的风杯和浮台"],
  airmark1:["zoo-topia.airmark-1.v1","红灯船航拍照","从飞机看红色灯船的灯塔和甲板"],
  airmark2:["zoo-topia.airmark-2.v1","海湾双帆艇","从空中拍下的两面船帆"],
  fogbow:["zoo-topia.fogbow-photo.v1","山顶的白色雾虹","太阳在背后，晨雾里的白色圆弧"],
  cloudglory:["zoo-topia.cloud-glory-photo.v1","吊篮下的彩色光环","晨雾上的热气球影子和环绕观察方向的彩环"],
  meteors:["zoo-topia.meteors-postcard.v1","山顶的六秒星光","在山顶架起相机，六秒里划过天空的流星轨迹"],
  aurora: ["zoo-topia.aurora-postcard.v1","极光明信片","掠过山顶夜空的极光"],
  woodrail: ["zoo-topia.wood-rail-postcard.v1","我的果园铁道","小火车沿着我搭的木轨抵达果园"],
  pondfish: ["zoo-topia.pond-fish-postcard.v1","水草丛里的金鱼","金鱼在水草丛里摆尾"],
  pondshrimp: ["zoo-topia.pond-shrimp-postcard.v1","沉木旁的河虾","沉木旁伸着长须的河虾"],
  pondturtle: ["zoo-topia.pond-turtle-postcard.v1","卵石滩的小龟","小龟在卵石滩上划水"],
  wheel: ["zoo-topia.postcard.v1","我的摩天轮明信片","在摩天轮吊舱里拍到的山顶星"],
  plane: ["zoo-topia.air-postcard.v1","我的航拍明信片","从双翼飞机拍下的乐园"],
  picnic: ["zoo-topia.picnic-postcard.v1","我的野餐明信片","兔芽和小兔朋友的溪边野餐合影"],
  sunset: ["zoo-topia.sunset-postcard.v1","落日明信片","山顶的落日"],
  balloonride: ["zoo-topia.balloon-postcard.v1","热气球明信片","从热气球吊篮看乐园"],
  rainbow: ["zoo-topia.rainbow-postcard.v1","彩虹明信片","雨后越过山顶的彩虹"],
  fireflies: ["zoo-topia.fireflies-postcard.v1","萤火明信片","在山间草坡飞舞的萤火虫"],
};
const postcardShelf=makePostcardShelf(Object.values(postcards).map(([key])=>key),()=>{
  if($("#panel").open && $("#sheetbody .journal-camera"))$("#journal").click();
});
function lastPhoto(kind){return postcardShelf.read(postcards[kind][0]);}
async function savePhoto(source=canvas) {
  const kind = capturePending,takenOn=ride;
  capturePending = false;
  if(kind.startsWith("airmark")&&!stations.seaplane?.surveying)return;
  if(kind==="fogbow"&&!sunsetWatch?.lens||kind==="cloudglory"&&!balloonOptics)return;
  if(kind==="mirrors"&&!["display","light"].includes(stations.mirrors?.stage))return;
  const finishReefPhoto=kind.startsWith("reef")?stations.reef?.beginPhotoSave(kind):null;
  if(kind.startsWith("reef")&&!finishReefPhoto)return;
  if(kind==="millgarden"&&!stations.mill)return;
  if((kind==="motorferry"||kind==="ferrydolphin")&&!stations.ferry)return;
  if(kind.startsWith("squirrel")&&!stations.squirrels)return;
  if(kind==="sailplane"&&!stations.soar)return;
  if(kind==="sandcastle"&&!stations.sand)return;
  if(kind==="harbourpilot"&&stations.captain?.stage!=="moored")return;
  if(kind==="promenade"&&!stations.promenade)return;
  if(kind==="weatherflight"&&!voyages.weatherFlight)return;
  if(kind==="sailboat"&&stations.sailing?.stage!=="arrived")return;
  if(kind.startsWith("wing")&&stations.butterflies?.shot!==kind)return;
  if(kind==="orchardtrain"&&stations.orchard?.stage!=="delivered")return;
  if(kind==="iceskate" && (!stations.ice||stations.ice.stage==="ready"))return;
  if(kind.startsWith("tram") && (!stations.tram?.photoReady || stations.tram.previousPhoto!==kind))return;
  if(kind==="flotilla" && stations.fleet?.stage!=="sailing")return;
  if(kind==="beacon" && stations.lantern?.stage!=="water")return;
  if(kind.startsWith("airpost") && (stations.seaplane?.stage!=="arrived" || stations.seaplane.routes[stations.seaplane.route].photo!==kind))return;
  if(kind.startsWith("whale") && stations.whales?.shot!==kind)return;
  if(kind.startsWith("road") && (!roadbook.settled || roadbook.next?.id!==kind))return;
  if ((kind==="skywriter" && stations.writer?.stage!=="finished") || (kind==="canallock" && stations.lock?.stage!=="arrived") || (kind==="snowsled" && stations.sled?.stage!=="arrived") || (kind==="paperglider" && stations.glider?.stage!=="landed") || (kind==="flowercart" && !stations.flowers?.hasFlowers) || (kind.startsWith("pond") && kind !== stations.pondPhoto) || (kind === "woodrail" && !stations.rail) || (kind==="shellcove" && stations.cove?.stage!=="balcony")) return;
  const picture = document.createElement("canvas");
  picture.width = 560;
  picture.height = Math.round((560 * source.height) / source.width);
  const ctx = picture.getContext("2d");
  ctx.drawImage(source, 0, 0, picture.width, picture.height);
  try {
    await postcardShelf.save(
      postcards[kind][0],
      picture.toDataURL("image/jpeg", 0.77),
    );
    finishReefPhoto?.(true);
    if(kind.startsWith("wing"))stations.butterflies?.settle(kind,true);
    if(kind.startsWith("whale"))stations.whales?.settled(kind,true);
    if(kind==="wheel"){
      stamp("wheel");chord();
      if(ride && ride===takenOn){
        effects.emit(rainbowStar.getWorldPosition(V()),45);
        hud("云端星已收好 · 可以继续欣赏风景");refresh();
      }
      say("拍到了！云端星已收入游园手册。");
    }
    if (kind.startsWith("pond")){
      if(stations.active==="pond")stations.pondSaved();
      else if(["pondfish","pondshrimp","pondturtle"].every(lastPhoto))stamp("pond");
    }
    if (kind.startsWith("road")){
      roadbook.saved(kind);
      if(milestones.every(m=>lastPhoto(m.id)))stamp("motortrail");
    }
    if (kind !== "wheel" && kind !== "picnic") say(postcards[kind][1] + "已放进游园手册");
    if (kind === "picnic"){picnic.track(false);stamp("picnic");chord();say("野餐合影已放进游园手册");}
  } catch {
    finishReefPhoto?.(false);
    if(kind.startsWith("wing"))stations.butterflies?.settle(kind,false);
    if(kind.startsWith("whale"))stations.whales?.settled(kind,false);
    if(kind==="wheel" && ride===takenOn){photoTaken=false;refresh();}
    say("浏览器未能保存这张明信片，可以再拍一次");
  }
}
async function openWeatherFlight(){
  const loading=import("./rebuilt/weather-flight.js");
  if(!await waitForPlace(loading,"气象小飞行员","正在准备气象飞机…"))return;
  const {makeWeatherFlight}=await loading;
  travel("plane");interact("plane",Math.PI+2.18);
  voyages.beginWeatherFlight(makeWeatherFlight,{landmarks:[castle,museum,tree,wheel,carousel,coaster],openSoaring:()=>beginStation("sailplane"),showPanel,closePanel,refresh,hint:hud,stamp,tone,photo:id=>capturePending=id});
  cameraReady=false;refresh();
}
async function openStampActivity(id) {
  if(id==="weatherflight"){await openWeatherFlight();return;}
  if(id==="bookmaker"){openTravelBooks();return;}
  if(id==="motortrail"){openMotorBook();return;}
  if(id==="composer"){if(await openStampActivity("music"))paperStudio.open();return;}
  if (stationNames[id]) { beginStation(id); return; }
  if (id === "picnic") { nextPicnicStop(); return; }
  if (id === "riverpost") { travel("cruise"); openRiverPost(); return; }
  if (id === "flightlesson") {
    travel("plane"); interact("plane"); voyages.beginSchool(); refresh(); return;
  }
  if (id === "clouds") {
    travel("plane"); interact("plane"); voyages.beginHunt(); refresh(); return;
  }
  if (id === "music" || id === "screen") {
    travel("castle");if(!await enter("castle"))return false;
    if (id === "screen") interact("sofa");
    else {
      const [x,z] = insideSpots.music.p;
      avatar.position.set(x, 0.035, z + 0.9);
      pendingArrival = "music"; updateNear(); refresh();
    }
    return true;
  }
  if (id === "museum") {
    travel("museum");if(await enter("museum"))interact("constellation");return;
  }
  if (id === "leafpress") { startLeafWalk(); return; }
  travel(id);
  // Actions which award a stamp on the first press remain in the child's hands.
  if (["plane", "cruise", "balloonride", "tree", "garden", "water", "harvest"].includes(id)) interact(id);
}
function openStampGuide(id) {
  const [, name, symbol] = stamps.find(([k]) => k === id);
  const {hint, next, label} = guideFor(id, earned);
  showPanel(name, `<div class="stamp-guide"><span class="stamp-medal">${icon(symbol)}</span>
    <p>${hint}</p><button class="guide-read" data-speak-guide hidden>${icon("volume-2")}<span>听玩法</span></button><div class="guide-actions"><button data-guide-back>回到手册</button>
    <button class="primary" data-guide-go>${label}</button></div></div>`);
  narrator.bind($("#sheetbody [data-speak-guide]"),"听玩法",()=>name+"。"+hint);
  narrator.announce(name+"。"+hint, $("#sheetbody [data-speak-guide]"));
  const go = $("#sheetbody [data-guide-go]");
  go.onclick = () => openStampActivity(next);
  go.focus();
  $("#sheetbody [data-guide-back]").onclick = () => {
    $("#journal").click();
    $("#sheetbody").querySelector('[data-stamp="' + id + '"]').focus();
  };
}
$("#journal").onclick = () => {
  const n = ["tree", "wheel", "feed"].filter((k) => earned.has(k)).length;
  showPanel(
    "游园手册",
    '<div class="journal-camera"><button data-camera-roll>'+icon("camera")+'随拍相册</button><button data-travel-books>我的游园绘本</button><button data-roadbook>骑行路书</button><button data-route-album>我的游园票</button><button data-mail-ledger>岛邮投递簿</button>'+(festivalOuting?'<button data-back-festival>回到星灯船会</button>':'')+'</div>'+picnic.journal(icon)+'<p><b class="note">兔子星图　<span data-star-count>' +
      n +
      '</span> / 3</b><br>在树屋摇响风铃，在摩天轮拍下山顶星，把胡萝卜送给溪边的小兔子。集齐后，去博物馆点亮黄金树。</p><div class="stamps">' +
      stamps
        .map(
          ([id, n, k]) =>
            '<button type="button" data-stamp="' + id + '" class="stamp ' +
            (earned.has(id) ? "earned" : "") +
            '">' +
            icon(k) +
            "<b>" +
            n +
            "</b><small>" +
            (earned.has(id) ? "已盖章" : "待探索") +
            "</small></button>",
        )
        .join("") +
      "</div>",
  );
  const guideSettings = document.createElement("div");
  guideSettings.className = "journal-camera guide-settings";
  guideSettings.innerHTML = '<button data-auto-voice></button><button data-restart-tour>重看游玩引导</button>';
  $("#sheetbody .journal-camera").after(guideSettings);
  const auto = guideSettings.querySelector("[data-auto-voice]");
  function showAutoSetting() {
    auto.textContent = narrator.automatic ? "自动语音：开" : "自动语音：关";
    auto.setAttribute("aria-pressed", String(narrator.automatic));
  }
  auto.onclick = () => { narrator.setAutomatic(!narrator.automatic); showAutoSetting(); };
  showAutoSetting();
  guideSettings.querySelector("[data-restart-tour]").onclick = () => { aerial(); firstVisit.restart(); };
  const backToFestival=$("#sheetbody [data-back-festival]");if(backToFestival)backToFestival.onclick=()=>beginStation("flotilla");
  $("#sheetbody [data-travel-books]").onclick=openTravelBooks;
  $("#sheetbody [data-roadbook]").onclick=openMotorBook;
  $("#sheetbody [data-route-album]").onclick=itinerary.album;
  $("#sheetbody [data-mail-ledger]").onclick=async()=>{const {mailLedger}=await import("./island-mail.js");if($("#panel").open&&$("#sheetbody [data-mail-ledger]"))mailLedger(showPanel,id=>beginStation(id));};
  $("#sheetbody [data-camera-roll]").onclick=()=>parkCamera.album();
  for (const badge of $("#sheetbody").querySelectorAll("[data-stamp]"))
    badge.onclick = () => openStampGuide(badge.dataset.stamp);
  $("#sheetbody [data-picnic-next]").onclick=nextPicnicStop;
  const stopRoute=$("#sheetbody [data-picnic-stop]");
  if(stopRoute)stopRoute.onclick=()=>{picnic.track(false);closePanel();refresh();};
  const works = document.createElement("section");
  works.className = "journal-works";
  riverPost.appendAlbum(works);
  appendLeafAlbum(works);
  const fogPhotos=[lastPhoto("fogbow"),lastPhoto("cloudglory")];
  if(fogPhotos.some(Boolean)){
    const fieldbook=document.createElement("button");
    fieldbook.textContent="雾里的两种光";fieldbook.dataset.mistBook="";
    fieldbook.onclick=async()=>{
      const {openMistFieldbook}=await import("./mist-fieldbook.js");
      if(!fieldbook.isConnected||!$("#panel").open)return;
      openMistFieldbook({showPanel,photos:fogPhotos,back:()=>$("#journal").click(),visit:i=>{
        closePanel();const place=i?"balloonride":"overlook";
        travel(place);sky.select("dawn");atmosphere();updateTimeButton();interact(place);
        if(i)$("#balloon-glory").click();
      }});
    };
    $("#sheetbody .journal-camera").append(fieldbook);
  }
  const catalog = document.createElement("a");
  catalog.className = "catalog-link";
  catalog.href = "/rebuilt/catalog/index.html";
  catalog.target = "_blank";
  catalog.rel = "noopener";
  catalog.textContent = "打开模型图册 ↗";
  $("#sheetbody").append(catalog);
  for (const [kind, [, title, alt]] of Object.entries(postcards)) {
    const photo = lastPhoto(kind);
    if (!photo) continue;
    const fig = document.createElement("figure"),
      img = new Image();
    img.src = photo;
    img.alt = alt;
    img.decoding = "async";
    img.width = 560;
    fig.className = "postcard";
    const caption = document.createElement("figcaption");
    caption.textContent = title;
    fig.append(img, caption);
    works.append(fig);
  }
  if (works.childElementCount) {
    $("#sheetbody").insertBefore(works, catalog);
    attachArtworkGallery(works, {showPanel, openJournal: () => $("#journal").click(), riverPost});
  }
};
$("#sound").onclick = () => {narrator.stop();musicEngine.enable(!musicEngine.enabled);};
$("#portrait").onclick = () => inspectView("hero");
const timeLabels = {
  day: ["白天", "sun"],
  meteors:["山顶流星雨","sparkles"],
  aurora:["山间极光","moon-star"],
  dusk: ["黄昏", "sunset"],
  night: ["夜晚", "moon-star"],
  spring:["春日樱吹雪","flower-2"],
  dawn: ["清晨薄雾", "sunrise"],
  autumn: ["秋日枫叶", "leaf"],
  snow: ["冬日飘雪", "snowflake"],
  rain:["林间细雨","droplet"],
  rainbow: ["雨后彩虹", "rainbow"],
  fireflies: ["萤火夏夜","sparkles"],
};
function togglePower(id) {
  if (!panels[id] || rideReturn) return;
  service[id] = !service[id];
  panels[id].set(service[id]);
  tone(service[id] ? 660 : 392, 0, 0.23);
  say(places[id].name + (service[id] ? "已启动" : "已停止"));
  refresh();
}
function showRideControls() {
  const id = ride?.id || near?.id,
    shown =
      mode === "walk" &&
      zone === "out" &&
      !inspect &&
      !stations?.active &&
      !game.active &&
      !!panels[id];
  const panel = $("#ridepanel");
  panel.hidden = !shown;
  if (!shown) return;
  const power = $("#power");
  power.disabled =
    !!rideReturn || !!ride?.exiting || !!ride?.opening || !!ride?.wait;
  power.setAttribute("aria-pressed", String(service[id]));
  power.querySelector("span").textContent = service[id]
    ? "停止设施"
    : "启动设施";
  power.setAttribute("aria-label", power.querySelector("span").textContent);
  power.title = power.getAttribute("aria-label");
  power.onclick = () => togglePower(id);
  const view = $("#rideview");
  view.hidden = !ride || ride.wait > 0 || ride.opening > 0 || ride.exiting > 0;
  if (!view.hidden) {
    view.querySelector("span").textContent =
      ride.view === "seat" ? "跟拍视角" : "乘客视角";
    view.setAttribute("aria-label", view.querySelector("span").textContent);
    view.title = view.getAttribute("aria-label");
    view.onclick = () => {
      ride.view = ride.view === "seat" ? "follow" : "seat";
      yaw = pitch = 0;
      avatar.visible = ride.view !== "seat";
      cameraReady = false;
      refresh();
    };
  }
}
let clockLabel="";
function updateTimeButton() {
  const [title, symbol] = timeLabels[sky.key],state=sky.clock(),label=state?clockTime(state.minute):title;
  const timeButton=$("#time");
  if(clockLabel===label+symbol)return;
  clockLabel=label+symbol;
  if(timeButton.dataset.symbol!==symbol){timeButton.innerHTML=icon(symbol)+"<span></span>";paintIcons(timeButton);timeButton.dataset.symbol=symbol;}
  timeButton.querySelector("span").textContent=label;
  timeButton.title=(state?"游园时刻 ":"当前")+label+"，选择天色";
}
updateTimeButton();
$("#time").onclick = () => {
  const state=sky.clock(),minutes=Math.floor((state?.minute??({night:0,aurora:0,meteors:0,fireflies:1230,dawn:360,dusk:1090}[sky.key]??735))/5)*5;
  showPanel("选择天色",'<div class="skytimes">'+Object.entries(timeLabels).map(([k,[title,symbol]])=>
    '<button data-time="'+k+'" aria-pressed="'+(!state && k===sky.key)+'">'+icon(symbol)+title+'</button>').join("")+
    '</div>'+(sky.key==="rain"?'<fieldset class="rain-colors"><legend>我的雨伞</legend>'+umbrellaColors.map(([id,name])=>'<button data-umbrella="'+id+'" aria-pressed="'+(id===umbrella.color)+'">'+name+'</button>').join("")+'</fieldset>':'')+'<div class="park-clock"><label for="park-minutes">游园时钟 <output for="park-minutes"></output></label><input id="park-minutes" type="range" min="0" max="1435" step="5" aria-label="游园时刻"><div><button data-clock-hold>停在此刻</button><button class="primary" data-clock-play>让天色流转</button></div></div>');
  for(const b of $("#sheetbody").querySelectorAll("[data-umbrella]"))b.onclick=()=>{umbrella.set(b.dataset.umbrella);closePanel();refresh();};
  const slider=$("#park-minutes"),output=$("#sheetbody .park-clock output");
  slider.value=String(minutes);
  const showHour=()=>{output.textContent=clockTime(+slider.value);slider.setAttribute("aria-valuetext",output.textContent);};
  slider.oninput=showHour;showHour();
  function selectClock(running){
    if(stations.scope)stopStation();finishSunset();sky.selectClock(+slider.value,running);
    atmosphere();updateTimeButton();closePanel();refresh();
  }
  $("#sheetbody [data-clock-hold]").onclick=()=>selectClock(false);
  $("#sheetbody [data-clock-play]").onclick=()=>selectClock(true);
  for (const b of $("#sheetbody").querySelectorAll("[data-time]"))
    b.onclick = () => {
      if(stations.scope)stopStation();
      finishSunset();sky.select(b.dataset.time);
      atmosphere();
      updateTimeButton();
      closePanel();
      refresh();
    };
};
function openCoveMap(){
  const cove=stations.cove;if(!cove)return;
  const collection=cove.read();
  const pins=cove.sites.map(s=>{
    const done=s.id==="light"?collection.lit:collection.pieces.includes(s.id);
    const x=(s.x+14)/26*100,y=(s.z+9)/18*100;
    return '<button data-cove-place="'+s.id+'" style="left:'+x+'%;top:'+y+'%">'+icon(s.id==="light"?"sun":"shell")+s.place+(done?" ✓":"")+'</button>';
  }).join("");
  showPanel("贝壳湾海图",'<div class="cove-chart"><img class="cove-base" src="/rebuilt/atlas/shell-cove.webp" alt="贝壳湾鸟瞰图">'+pins+'</div>');
  for(const b of $("#sheetbody").querySelectorAll("[data-cove-place]"))b.onclick=()=>{closePanel();cove.visit(b.dataset.covePlace);};
}
async function waitForPlace(preparation,title,message){
  showPanel(title,'<p class="station-loading" role="status">'+message+'</p>');
  const opening=$("#sheetbody .station-loading");
  const active=()=>opening.isConnected && $("#panel").open;
  try{await preparation;}
  catch{
    if(active()){
      showPanel(title,'<p role="status">场景没能载入，可以重新打开乐园再试。</p><button data-reload-park>重新加载乐园</button>');
      $("#sheetbody [data-reload-park]").onclick=()=>location.reload();
    }
    return false;
  }
  return active();
}
async function openLanternAtCove(){
  if(stations.cove?.stage!=="balcony")return;
  const preparation=stations.prepare("beacon");
  if(preparation&&!await waitForPlace(preparation,stationNames.beacon,"正在打开灯室…"))return;
  if(stations.cove?.stage!=="balcony")return;
  closePanel();stations.enterLantern();
}
async function beginStation(id,summit=false) {
  const room=id==="teatune"?"castle":(id==="vitrail"||id==="mirrors")?"museum":null;
  const loads=[room&&prepareRoom(room),stations.prepare(id)].filter(Boolean);
  const preparation=loads.length?Promise.all(loads):null;
  if(preparation && !await waitForPlace(preparation,stationNames[id],"正在打开玩法…"))return;
  closePanel();
  if (id === "teatune" && zone !== "house") {
    travel("castle");
    enter("castle");
  }
  if ((id === "vitrail"||id==="mirrors") && zone !== "museum") {
    travel("museum");
    enter("museum");
  }
  if(id==="millgarden")travel("water");
  if(id==="butterflies")travel("garden");
  if(id==="seaplane")travel("airmailpier");
  if(id==="cablecar")travel(summit?"cabletop":"cablefoot");
  if(id==="flotilla")festivalTracking(false);
  if (id === "motorferry" || id === "whalewatch" || id==="sandcastle" || id==="harbourpilot" || id==="reefsub" || id==="promenade" || id==="sailboat" || id==="beacon" || id==="flotilla") travel("shellport");
  if (id === "fireduet") travel("heart");
  if (id === "canallock") travel("locktable");
  if (id === "snowsled"||id==="iceskate"||id==="papersnow") travel("snowfriend");
  if (id==="squirrel")travel("leafpress");
  if (id === "paperglider"||id==="skywriter"||id==="sailplane") travel("plane");
  if (id === "flowercart") travel("flowercart");
  if (id === "shellcove") travel("shellport");
  if (id === "woodrail"||id==="orchardtrain") travel("coaster");
  if (id === "regatta") travel("boat");
  if (id === "kite" || id === "stargaze") travel("overlook");
  if (id === "snowfriend" || id === "pond") travel(id);
  clearPlay();
  musicEngine.enter();
  mode = "walk";
  avatar.visible = !["motorferry","squirrel","sailplane","sandcastle","harbourpilot","reefsub","millgarden","papersnow","butterflies","regatta","snowfriend","pond","woodrail","stargaze","flowercart","paperglider"].includes(id);
  if (id === "teatune") {
    avatar.position.set(-0.55, 0.035, 1.63);
    avatar.rotation.y = Math.PI;
  }
  if(id==="mirrors"){avatar.position.set(4.15,.035,2.91);avatar.rotation.y=Math.PI;avatar.visible=false;}
  if (id === "vitrail") {
    avatar.position.set(-2.05, 0.035, 0.23);
    avatar.rotation.y = Math.PI;
  }
  $("#message").classList.remove("show");
  cameraReady = false;
  stations.start(id,summit);
  musicEngine.duck(id === "teatune"||id==="fireduet");
  refresh();
}
function stopStation() {
  narrator.stop();stations.stop();
  musicEngine.duck(false);
  avatar.visible = true;
  cameraReady = false;
  hud("");
  updateNear();
  refresh();
}
$("#scooter").onclick=mountScooter;
$("#playmenu").onclick = () => {
  showPanel("游园游戏", gamePicker(stationNames, actionNames));
  bindGameFilters($("#sheetbody"), narrator, () => firstVisit.startGame());
  $("#sheetbody [data-helmet-studio]").onclick=openHelmetStudio;
  $("#sheetbody [data-star-slide]").onclick=()=>travel("starslide");
  $("#sheetbody [data-motor-trail]").onclick=openMotorBook;
  $("#sheetbody [data-paper-studio]").onclick=()=>openStampActivity("composer");
  $("#sheetbody [data-weather-flight]").onclick = openWeatherFlight;
  $("#sheetbody [data-flight-school]").onclick = () => openStampActivity("flightlesson");
  $("#sheetbody [data-river-post]").onclick = () => openStampActivity("riverpost");
  $("#sheetbody [data-picnic-trip]").onclick=nextPicnicStop;
  $("#sheetbody [data-leaf-letter]").onclick = () => { startLeafWalk(); openLetterDesk(); };
  $("#sheetbody [data-leaf-studio]").onclick = () => openStampActivity("leafpress");
  $("#sheetbody [data-cloud-hunt]").onclick = () => openStampActivity("clouds");
  for (const b of $("#sheetbody").querySelectorAll("[data-voyage]"))
    b.onclick = () => { travel(b.dataset.voyage); interact(b.dataset.voyage); };
  $('#sheetbody [data-outing="motor"]').onclick = () => { travel("motor"); interact("motor"); };
  $("#rent-scooter").onclick=()=>{travel("bridge");bellTrail.reset();scooter.position.copy(avatar.position);scooter.rotation.y=Math.PI;mountScooter();};
  for (const b of $("#sheetbody").querySelectorAll("[data-station]"))
    b.onclick = () => beginStation(b.dataset.station);
};
function closeBalloonOptics(){
  if(!balloonOptics)return;
  if(voyages.balloon&&voyages.onboardView!==balloonOptics.wasOnboard)voyages.toggleView();
  if(voyages.balloon)avatar.visible=!voyages.onboardView;
  balloonOptics=null;cameraReady=false;
}
$("#balloon-glory").onclick=()=>{
  const basket=voyages.balloon;
  if(!basket||sky.key!=="dawn"||basket.landing)return;
  balloonOptics=fogLens(sky.sunDirection,true);balloonOptics.wasOnboard=voyages.onboardView;
  if(!voyages.onboardView)voyages.toggleView();
  avatar.visible=false;basket.choose(3);cameraReady=false;refresh();
};
function takeFogPhoto(id,lens){
  if(id==="cloudglory"&&(!voyages.balloon||voyages.balloon.height<17)){hud("再升高一点，等吊篮越过低云");return;}
  if(!lens.framed(camera)){hud(id==="fogbow"?"背对太阳，把白弧顶端放进画面":"朝着影子看，让光环进入画面");return;}
  capturePending=id;
}
for (const [i,b] of [...$("#balloon-levels").querySelectorAll("button:not(#balloon-glory)")].entries()) {
  button(b,balloonLevels[i+1],()=>{ voyages.balloon?.choose(i+1); refresh(); },null, pictureMarkup(["🌳","🎈","☁️"][i]));
}
$("#overview").onclick = aerial;
for (const b of $("#pad").querySelectorAll("button")) {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    held.add(b.dataset.dir);
  };
  b.onlostpointercapture =
    b.onpointerup =
    b.onpointercancel =
      () => held.delete(b.dataset.dir);
}
document.addEventListener("keydown", (e) => {
  if (graphicsPaused || $("#panel").open) return;
  const key = e.key.toLowerCase();
  if (key==="v" && stations?.tram && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (!e.repeat) stations.tram.flip();
    return;
  }
  if (key==="v" && lensKind() && !e.ctrlKey && !e.metaKey && !e.altKey) {if(!e.repeat)rideLens.open();return;}
  if (key==="p" && !e.ctrlKey && !e.metaKey && !e.altKey) {if(!e.repeat)requestPhotoFrame();return;}
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key))
    e.preventDefault();
  if (stations.active) {
    if (key === "escape") {
      stopStation();
      return;
    }
    if(stations.steering)keys.add(key);
    if (!e.repeat || (stations.sand && key.startsWith("arrow"))) stations.key(key);
    return;
  }
  if (voyages.balloon && ["1","2","3"].includes(key)) {
    if (!e.repeat) { voyages.balloon.choose(Number(key)); refresh(); }
    return;
  }
  if(voyages.hunt?.ready && ["1","2","3"].includes(key)){
    if(!e.repeat)chooseCloud(Number(key)-1);
    return;
  }
  if (key === "home" && outings.active === "motor") {
    e.preventDefault();
    resetMotorView();
    return;
  }
  keys.add(key);
  if (e.repeat) return;
  if (key === "e" && !actButton.hidden) actButton.click();
  if (key === " " && !scooting && !outings.active && !voyages.id && !picnic.portrait) jump();
  if (key === "m") $("#map").click();
  if (key === "escape") {
    if (!leave.hidden) leave.click();
    else aerial();
  }
});
document.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => {
  keys.clear();
  held.clear();resetCameraPointers();
});
const ray = new T.Raycaster();
let pointer = null;
function pointAtStation(e) {
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera);
  stations.point(ray.ray);
}
function sandPoint(e,phase){
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera);
  stations.sand?.mark(ray,phase);
}
const rideTouches = new Map();
let pinchOrigin = null;
const touchSpan = () => {
  const [a, b] = rideTouches.values();
  return Math.hypot(a.x - b.x, a.y - b.y);
};
canvas.onpointerdown = (e) => {
  const adjustable=lensKind();
  if(adjustable&&rideLens.locked)return;
  if (adjustable && !(adjustable==="motor"?passengerView:voyages.onboardView) && e.pointerType === "touch") {
    if (rideTouches.size >= 2) return;
    rideTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (rideTouches.size === 2) {
      pinchOrigin = { span: Math.max(1, touchSpan()), zoom };
      pointer = null;
      canvas.setPointerCapture(e.pointerId);
      return;
    }
  }
  if (pointer) return;
  if(stations.steering && !stations.scene && !stations.scope)pointAtStation(e);
  pointer = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    waitingForDrag:!!adjustable&&e.pointerType==="touch",
    sx: e.clientX,
    sy: e.clientY,
  };
  if(stations.sand&&!stations.sand.walking){pointer.sandDraw=true;sandPoint(e,"down");}
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (rideTouches.has(e.pointerId)) {
    rideTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinchOrigin) {
      zoom = T.MathUtils.clamp(pinchOrigin.zoom * pinchOrigin.span / Math.max(1, touchSpan()), 1.8, 6.8);
      return;
    }
  }
  if (!pointer || pointer.id !== e.pointerId || voyages.hunt?.ready || voyages.school) return;
  if(stations.steering && !stations.scene && !stations.scope){pointAtStation(e);return;}
  if(pointer.sandDraw){sandPoint(e,"move");return;}
  if(pointer.waitingForDrag){
    if(Math.hypot(e.clientX-pointer.sx,e.clientY-pointer.sy)<6)return;
    pointer.waitingForDrag=false;
  }
  const dx = e.clientX - pointer.x,
    dy = e.clientY - pointer.y;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  if(stations.seaplane?.surveying)stations.seaplane.pan(dx,dy);else if(stations.ferry)stations.ferry.pan(dx,dy);else if(stations.squirrels)stations.squirrels.pan(dx,dy);else if(stations.soar)stations.soar.pan(dx,dy);else if(stations.sand)stations.sand.pan(dx,dy);else if(stations.captain)stations.captain.pan(dx,dy);else if(stations.reef)stations.reef.pan(dx,dy);else if(stations.promenade)stations.promenade.pan(dx,dy);else if(stations.mirrors)stations.mirrors.rotate(dx*.012);else if(stations.butterflies)stations.butterflies.turn(dx,dy);else if(stations.whales?.scoped)stations.whales.pan(-dx*.00065,dy*.0006);else if(stations.sled)stations.sled.pan(dx);else if(stations.glider)stations.glider.pan(dx,dy);else if(stations.scope)stations.scope.pan(-dx*.0030,dy*.0025);else if(stations.cove)stations.cove.pan(-dx,dy);else rotateView(dx,dy);
};
function rotateView(dx,dy) {
  if (stations.tram) { stations.tram.pan(dx,dy); return; }
  const optics=balloonOptics||sunsetWatch?.lens;if(optics){optics.pan(dx,dy);return;}
  if(lensKind()&&rideLens.locked)return;
  if (inspect) {
    inspect.az -= dx * 0.006;
    inspect.el = T.MathUtils.clamp(inspect.el + dy * 0.004, -0.35, 1.1);
  } else if (mode === "aerial") {
    orbitYaw -= dx * 0.005;
    orbitPitch = T.MathUtils.clamp(orbitPitch + dy * 0.004, 0.18, 1.22);
  } else {
    yaw -= dx * 0.006;
    pitch = T.MathUtils.clamp(
      pitch + dy * 0.004,
      ride?.id === "wheel" ? -1.05 : -0.18,
      0.99,
    );
  }
}
function resetCameraPointers(){if(pointer?.sandDraw)stations.sand?.end();rideTouches.clear();pinchOrigin=null;pointer=null;}
function releaseCameraTouch(id) {
  if (!rideTouches.delete(id))return;
  if(pinchOrigin&&rideTouches.size===1){
    const [finger,point]=rideTouches.entries().next().value;
    pointer={id:finger,x:point.x,y:point.y,sx:point.x,sy:point.y,afterPinch:true};
  }
  pinchOrigin=null;
}
canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
  releaseCameraTouch(e.pointerId);
  if (pointer?.id === e.pointerId){if(pointer.sandDraw)stations.sand?.end();pointer=null;}
};
canvas.onpointerup = (e) => {
  releaseCameraTouch(e.pointerId);
  if (pointer?.id !== e.pointerId) return;
  if(pointer.sandDraw){stations.sand?.end();pointer=null;return;}
  const tap = !pointer.afterPinch && Math.hypot(e.clientX - pointer.sx, e.clientY - pointer.sy) < 6;
  pointer = null;
  if (!tap || picnic.portrait || (voyages.id && !voyages.hunt?.ready) || inspect || scooting || sunsetWatch || outings.active) return;
  ray.setFromCamera(
    {
      x: (e.clientX / innerWidth) * 2 - 1,
      y: 1 - (e.clientY / innerHeight) * 2,
    },
    camera,
  );
  if(voyages.hunt?.ready){chooseCloud(voyages.hunt.hit(ray.ray));return;}
  if (!$("#scooter").hidden && ray.intersectObject(scooter,true).length) {mountScooter();return;}
  if (stations.active) {
    stations.hit(ray);
    return;
  }
  if (mode === "walk" && zone === "house" && !game.active) {
    const order = Object.values(furniture)
      .map((f) => ({
        f,
        hit: ray.ray.intersectSphere(new T.Sphere(f.target, f.radius), V()),
      }))
      .filter((h) => h.hit)
      .sort(
        (a, b) =>
          a.hit.distanceTo(camera.position) - b.hit.distanceTo(camera.position),
      );
    if (
      order.length &&
      (resting
        ? order[0].f.id === "tv"
        : avatar.position.distanceTo(order[0].f.target) < 5.3)
    ) {
      interact(order[0].f.id);
      return;
    }
  }
  if (!ride && zone === "out" && mode === "walk" && !game.active) {
    const stationId = near?.id;
    if(outings.hit(stationId,ray)){interact(stationId);return;}
    if (
      panels[stationId] &&
      ray.intersectObject(panels[stationId].stand, true).length
    ) {
      togglePower(stationId);
      return;
    }
  }
  if (game.active) {
    const picks = game.entities
      .filter((o) => o.id === game.active && o.node.visible)
      .map((o) => ({
        o,
        d: ray.ray.intersectSphere(
          new T.Sphere(o.node.getWorldPosition(V()), o.r),
          V(),
        ),
      }))
      .filter((h) => h.d)
      .sort(
        (a, b) =>
          a.d.distanceTo(camera.position) - b.d.distanceTo(camera.position),
      );
    if (picks.length) game.act(picks[0].o);
    return;
  }
  if (mode === "aerial") {
    const hits = ray.intersectObjects(
      [castle, museum, tree, wheel, carousel, coaster, starSlide.root, bus.userData.vehicle],
      true,
    );
    if (hits.length) {
      let o = hits[0].object;
      while (o.parent !== outdoors) o = o.parent;
      const id = new Map([
        [castle, "castle"],
        [museum, "museum"],
        [tree, "tree"],
        [wheel, "wheel"],
        [carousel, "carousel"],
        [coaster, "coaster"],
        [starSlide.root,"starslide"],
        [bus, "bus"],
      ]).get(o);
      if (id) travel(id);
    }
    return;
  }
  if (ride || treeMode || treeRest || treeJourney) return;
  if (zone === "out" && ray.intersectObject(starSlide.treads, true).length) {
    if (slideRun?.stage === "climb") {
      slideRun.auto = 1;
      refresh();
      return;
    }
    if (!slideRun) {
      if (Math.hypot(avatar.position.x - slideEntry[0], avatar.position.z - slideEntry[1]) < 8) startStarSlide(1);
      else startWalkGuide("starslide", null, true);
    }
    return;
  }
  if (slideRun) return;
  if (zone === "out") {
    const leaf = woodlandLeaves.hit(ray, avatar.position);
    if (leaf) {
      if (woodlandLeaves.nearby(avatar.position) === leaf) interact(leaf.id);
      else if (canWalk(...leaf.p)) {
        walkingGuide.manual();
        destination = leaf.position;
        walkPortals.mark(destination,zone,groundY(destination.x,destination.z));
      }
      return;
    }
  }
  const doorPoint=walkPortals.pick(ray);
  if(zone==="house"&&!resting){
    const hit=doorPoint?{point:doorPoint}:ray.intersectObject(salon,true).find(h=>h.object.visible&&h.face?.normal.y>.65&&Math.abs(h.point.y-walkHeight(salon,h.point.x,h.point.z,100,.035))<.14);
    if(hit&&salonWalkable(hit.point.x,hit.point.z,100)){
      roomPlanner??=makeRoomPath({minX:-8,minZ:-19,width:131,height:146,step:.18,
        canWalk:(x,z)=>salonWalkable(x,z,100),heightAt:(x,z)=>walkHeight(salon,x,z,100,.035),costAt:()=>1,
        maxStep:.36});
      roomRoute=roomPlanner(avatar.position.x,avatar.position.z,hit.point.x,hit.point.z)||[];
      destination=roomRoute.shift()||null;
      if(destination)walkPortals.mark(hit.point,zone,walkHeight(salon,hit.point.x,hit.point.z,100,.035));
    }
    return;
  }
  const plane = new T.Plane(V(0, 1, 0), -avatar.position.y),
    p = doorPoint || (zone==="out" ? pickWalkingGround(ray.ray,groundY,22+camera.position.distanceTo(avatar.position)) : ray.ray.intersectPlane(plane, V()));
  if (p && p.distanceTo(avatar.position) < 22 && canWalk(p.x, p.z)) {
    walkingGuide.manual();destination = p;
    walkPortals.mark(p,zone,walkingFloor(p.x,p.z,standingHeight()));
  }
};
canvas.onwheel = (e) => {
  e.preventDefault();if(lensKind()&&rideLens.locked)return;
  if (inspect)
    inspect.distance = T.MathUtils.clamp(
      inspect.distance + e.deltaY * 0.011,
      1.5,
      Math.max(22, views[inspect.id][inspect.index][2] * 1.5),
    );
  else if (mode === "aerial")
    orbitRadius = T.MathUtils.clamp(orbitRadius + e.deltaY * 0.039, 35, 120);
  else zoom = T.MathUtils.clamp(zoom + e.deltaY * 0.006, 1.8, 6.8);
};
canvas.addEventListener("wheel", () => {}, { passive: false });
const tempPos = V(),
  tempAim = V(),
  viewAim = V(),
  target = V(),
  seatPos = V(),
  seatRot = new T.Quaternion(),
  up = V(0, 1, 0);
let motorCameraDistance = 0;
let motorCameraEyeY = 0;
let motorCameraAimY = 0;
function resetMotorView() {
  if(outings.active==="motor" && passengerView)rideLens.swap();
  yaw = 0;
  pitch = 0.065;
  zoom = 5.15;
}
$("#recenter-motor").onclick = resetMotorView;
$("#motor-tracks").onclick=openMotorTracks;
function motorFollowCamera(p, heading, dt) {
  const angle = heading + yaw;
  const dx = Math.sin(angle), dz = Math.cos(angle);
  const lead = 0.30 + 0.45 * Math.abs(Math.sin(yaw));
  tempAim.set(p.x + lead * Math.sin(heading), p.y + .70, p.z + lead * Math.cos(heading));

  // The camera follows the rider's framing. Nearby scenery opens a sightline
  // around the vehicle without changing this distance.
  const distance = T.MathUtils.clamp(zoom * .78, 2.65, 5.1);
  motorCameraDistance = cameraReady
    ? T.MathUtils.damp(motorCameraDistance, distance, 6, dt)
    : distance;
  tempPos.set(
    tempAim.x + dx * motorCameraDistance,
    tempAim.y + 1.12 + motorCameraDistance * Math.sin(pitch),
    tempAim.z + dz * motorCameraDistance,
  );
  // Road edges and bridge decks have discrete heights. Keep ample eye clearance
  // while easing both ends of the sightline independently of those steps.
  const surfaceY = groundY(tempPos.x, tempPos.z);
  const desiredY = Math.max(tempPos.y, surfaceY + 2.12);
  motorCameraEyeY = cameraReady
    ? Math.max(surfaceY + 0.55, T.MathUtils.damp(motorCameraEyeY, desiredY, 7, dt))
    : desiredY;
  motorCameraAimY = cameraReady ? T.MathUtils.damp(motorCameraAimY, tempAim.y, 9, dt) : tempAim.y;
  tempPos.y = motorCameraEyeY;
  tempAim.y = motorCameraAimY;
}
function cameras(dt) {
  const motorExterior = outings.active === "motor" && !passengerView;
  const sideAspect = 0.85 * Math.abs(Math.sin(yaw));
  const parkFov = motorExterior && camera.aspect < sideAspect
    ? T.MathUtils.radToDeg(
        2 * Math.atan(Math.tan(T.MathUtils.degToRad(43) / 2) * sideAspect / camera.aspect),
      )
    : 43;
  const fov = slideRun ? (slideRun.stage==="slide" ? (camera.aspect<.85?76:66) : 60) : zone!=="out"&&!inspect&&!resting&&!stations.active?(roomEye?69:61):balloonOptics?(camera.aspect<.85?52:43):sunsetWatch?.lens?(camera.aspect>.9?62:76):stations?.soar?.bridge?68:stations?.captain?.bridge?66:stations?.reef?.cockpit&&!stations.reef.watching?68:stations?.promenade?.scoped?(stations.promenade.zoomed?13:26):stations?.promenade&&!stations.promenade.overview?74:stations?.whales?.scoped?Math.max(10.5,10.8/camera.aspect):
    stations?.sailing?.deck?73:stations?.orchard?.cockpit?70:stations?.tram?.windowView?72:stations?.fleet?.onboard?72:stations?.seaplane?.surveying?(camera.aspect<.85?49:39):stations?.seaplane?.cockpit?69:inspect
      ? inspect.fov
      : (voyages.id && voyages.onboardView) || (outings.active && passengerView) || (ride?.view === "seat" && !ride.wait && !ride.opening && !ride.exiting)
        ? 66
        : parkFov;
  if (camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  const p = avatar.position;
  if (picnic.portrait) {
    picnic.camera(tempPos,tempAim,camera.aspect);
  } else if (voyages.hunt?.ready) {
    voyages.hunt.camera(tempPos,tempAim,camera.aspect);
  } else if (voyages.id) {
    voyages.camera(tempPos,tempAim,yaw,pitch,zoom,camera.aspect);
    if(balloonOptics)balloonOptics.aim(tempPos,tempAim);
  }else if(outings.active){
    const h=avatar.rotation.y;
    if(passengerView){
      const seatYaw=(yaw+(outings.active==="motor"?0:outings.active==="rowboat"?.89:1.52))*.65;
      const aside=outings.active==="motor"?.25:outings.active==="bicycle"?.12:0;
      const glance=seatYaw+(outings.active==="motor"?.34:outings.active==="bicycle"?.19:0);
      tempPos.copy(p).add(V(aside*Math.cos(h),.84,-aside*Math.sin(h)));
      tempAim.copy(tempPos).add(V(Math.sin(h+glance),pitch*.5,Math.cos(h+glance)).multiplyScalar(5));
    }else if (outings.active === "motor") {
      motorFollowCamera(p, h, dt);
    }else{
      const lead=outings.active==="bicycle"?.85:.30;
      tempAim.copy(p).add(V(lead*Math.sin(h),.70,lead*Math.cos(h)));
      const rowing=outings.active==="rowboat",dist=T.MathUtils.clamp(zoom*.78,2.65,5.1);
      const bankward=Math.atan2(-dist,riverZ(p.x-dist)-p.z);
      const desired=rowing?bankward+yaw+.89:h+Math.PI+yaw;
      let angle=desired;
      for(const adjustment of [0,.52,-.52,1.05,-1.05,1.57,-1.57,2.1,-2.1,Math.PI]){
        angle=desired+adjustment;
        if(clearPassengerView(tempAim.x,tempAim.z,Math.sin(angle)*dist,Math.cos(angle)*dist))break;
      }
      tempPos.copy(tempAim).add(V(Math.sin(angle)*dist,(rowing?1.48:1.12)+dist*Math.sin(pitch),Math.cos(angle)*dist));
      tempPos.y=Math.max(tempPos.y,groundY(tempPos.x,tempPos.z)+(rowing?1.40:2.12));
    }
  }else if(sunsetWatch){
    tempPos.set(overlook[0],groundY(...overlook)+2.18,overlook[1]);
    if(sunsetWatch.lens){const x=overlook[0]-3.9,z=overlook[1]-3.0;tempPos.set(x,groundY(x,z)+2.45,z);sunsetWatch.lens.aim(tempPos,tempAim);}
    else if (sunsetWatch.kind==="meteors"){tempPos.set(overlook[0]+.4,groundY(...overlook)+1.86,overlook[1]+1.25);tempAim.copy(meteorRadiant).multiplyScalar(330).add(tempPos);tempAim.y-=73;}
    else if (sunsetWatch.kind === "aurora") {tempPos.set(telescopeSite[0],groundY(...telescopeSite)+1.8,telescopeSite[1]+.6);tempAim.copy(tempPos).add(V(4,6,18));}
    else if (sunsetWatch.kind === "fireflies") tempAim.copy(tempPos).add(V(-10, -2.5, 14));
    else tempAim.copy(tempPos).add(V(-22, sunsetWatch.kind === "rainbow" ? 5.4 : 1.55, -7.5));
  } else if (inspect) {
    tempAim.copy(inspect.target);
    tempPos
      .set(
        Math.sin(inspect.az) * Math.cos(inspect.el),
        Math.sin(inspect.el),
        Math.cos(inspect.az) * Math.cos(inspect.el),
      )
      .multiplyScalar(inspect.distance)
      .add(tempAim);
    if (zone === "out")
      tempPos.y = Math.max(tempPos.y, groundY(tempPos.x, tempPos.z) + 0.55);
    else if (!inspect.cutaway) {
      tempPos.x = T.MathUtils.clamp(tempPos.x, -6.8, 6.8);
      tempPos.z = T.MathUtils.clamp(tempPos.z, -6.1, 5.95);
    }
  } else if (mode === "aerial") {
    const radius =
      orbitRadius * Math.min(1.28, Math.max(1, 1.36 / camera.aspect));
    target.set(0.5, 4.3, -5.8);
    tempPos
      .set(
        Math.sin(orbitYaw) * Math.cos(orbitPitch) * radius,
        Math.sin(orbitPitch) * radius,
        Math.cos(orbitYaw) * Math.cos(orbitPitch) * radius,
      )
      .add(target);
    tempAim.copy(target);
  } else if (ride && (ride.opening > 0 || ride.wait > 0 || ride.exiting > 0)) {
    const access = ride.obj.userData.access,
      landing = access.threshold.getWorldPosition(V()),
      entry = access.approach.getWorldPosition(V());
    const beyond = entry.clone().sub(landing);
    beyond.y = 0;
    beyond.normalize();
    const side = V(beyond.z, 0, -beyond.x);
    tempAim.lerpVectors(landing, avatar.position, 0.4);
    tempAim.y += 0.68;
    tempPos
      .copy(tempAim)
      .addScaledVector(beyond, 3.55)
      .addScaledVector(side, -2.67);
    tempPos.y += 1.3;
  } else if (ride && ride.wait <= 0 && ride.opening <= 0 && !ride.exiting) {
    if (ride.view === "seat") {
      seatCamera(ride, tempPos, tempAim, yaw, pitch);
    } else if (ride.id === "carousel") {
      const a =
        Math.atan2(p.x - carousel.position.x, p.z - carousel.position.z) +
        yaw * 0.64;
      tempPos.set(p.x + Math.sin(a) * 3.6, p.y + 1.45, p.z + Math.cos(a) * 3.6);
      tempAim.copy(p);
      tempAim.y += 0.68;
    } else if (ride.id === "coaster" || ride.id === "bus") {
      pathDirection
        .set(0, 0, 1)
        .applyQuaternion(seatRot)
        .normalize()
        .applyAxisAngle(up, yaw * 0.67);
      tempPos
        .copy(p)
        .addScaledVector(pathDirection, ride.id === "bus" ? -7.4 : -2.6);
      tempPos.y += ride.id === "bus" ? 4.35 : 1.65;
      tempAim.copy(p).addScaledVector(pathDirection, 2.4);
      tempAim.y += 0.94;
    } else {
      tempPos.set(
        p.x + 3.9 * Math.sin(0.75 + yaw),
        p.y + 2 + pitch,
        p.z + 4.6 * Math.cos(0.75 + yaw),
      );
      tempAim.copy(p).y += 0.45;
    }
  } else if(slideRun) {
    slideCamera(tempPos,tempAim);
  } else if(treeJourney) {
    tempPos.copy(p).add(V(0,1.22,0));
    tempAim.copy(tempPos).sub(V(Math.sin(yaw)*3,.04,Math.cos(yaw)*3));
    avatar.visible=false;
  } else {
    const indoor = zone !== "out";
    const dist = indoor ? Math.min(zoom, 3.45) : zoom;
    target.copy(p);
    target.y += indoor ? 1.03 : leafWalk ? .83 : 1.38;
    tempPos
      .set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist + 0.8,
        Math.cos(yaw) * Math.cos(pitch) * dist,
      )
      .add(target);
    if (indoor) {
      let clipped=false;
      if(roomAbove&&zone==="house"){
        tempPos.set(p.x+Math.sin(yaw)*1.05,p.y+Math.max(5.5,zoom*2.35),p.z+Math.cos(yaw)*1.05);
      }else if(zone==="house"&&!roomEye){
        const start=target;
        for(let i=1;i<=28;i++){
          const t=i/28,x=start.x+(tempPos.x-start.x)*t,y=start.y+(tempPos.y-start.y)*t,z=start.z+(tempPos.z-start.z)*t;
          if(!salonSpace(x,z,y,.14)||salonFurnitureAt(x,z)>y-.12){
            tempPos.lerpVectors(start,tempPos,Math.max(0,(i-2)/28));break;
          }
        }
        clipped=tempPos.distanceTo(start)<1.40;
      }else if(zone==="treeTop"&&!roomEye){
        for(let i=1;i<=20;i++){
          const ratio=i/20;
          if(!tree.userData.cabin.space(target.clone().lerp(tempPos,ratio),.12)){
            tempPos.lerpVectors(target,tempPos,(i-1)/20);
            break;
          }
        }
        clipped=tempPos.distanceTo(target)<1.40;
      }else if(zone==="museum"){
        tempPos.x=T.MathUtils.clamp(tempPos.x,-6.9,6.9);tempPos.z=T.MathUtils.clamp(tempPos.z,-5.95,5.95);
      }
      if(roomEye||clipped){
        tempPos.copy(p);tempPos.y+=1.23;
        target.copy(tempPos);target.x-=Math.sin(yaw)*3;target.z-=Math.cos(yaw)*3;target.y-=Math.tan(pitch)*3+.14;
      }
      avatar.visible=!(roomEye||clipped);
    } else if (!treeMode && !treeRest) {
      for (let i = 1; i <= 8; i++) {
        const sample = target.clone().lerp(tempPos, i / 8);
        if (inFootprint(sample.x, sample.z)) {
          tempPos.copy(target).lerp(sample, 0.84);
          break;
        }
      }
      tempPos.y = Math.max(tempPos.y, groundY(tempPos.x, tempPos.z) + 0.45);
    }
    tempAim.copy(target);
    tempAim.y += indoor ? .14 : leafWalk ? .02 : .35;
    if (leafWalk && !indoor && !treeMode && !treeRest) {
      tempAim.x -= Math.sin(yaw) * .7;
      tempAim.z -= Math.cos(yaw) * .7;
    }
  }
  if (game.active && !treeMode && game.chosen && !ride) {
    const focus = game.chosen.node.getWorldPosition(V()),
      po = avatar.position,
      angle = Math.atan2(po.x - focus.x, po.z - focus.z) + 0.32;
    tempAim.copy(focus);
    tempAim.y += 0.24;
    const dist = game.active === "museum" ? 4.5 : 4.1;
    tempPos.set(
      focus.x + Math.sin(angle) * dist,
      Math.max(focus.y + 1.72, po.y + 2.0),
      focus.z + Math.cos(angle) * dist,
    );
  }
  if (resting) {
    avatar.visible=!roomEye;
    if(roomEye){
      tempPos.copy(p);tempPos.y+=1.13;
      tempAim.set(tempPos.x-3*Math.sin(yaw),tempPos.y-3*Math.tan(pitch),tempPos.z-3*Math.cos(yaw));
    }else if(tvClose&&television.custom&&salon.userData.tvBounds){
      const bounds=salon.userData.tvBounds;bounds.getCenter(tempAim);
      const tan=Math.tan(T.MathUtils.degToRad(camera.fov)*.5),distance=Math.max((bounds.max.y-bounds.min.y)*.64,(bounds.max.x-bounds.min.x)*.56/camera.aspect)/tan;
      tempPos.copy(tempAim);tempPos.y+=.035;tempPos.z+=distance+.04;
    }else{tempPos.set(2.24,2.45,4.35);tempAim.set(-1.42,1.94,-5.9);}
  }
  stations?.camera(tempPos, tempAim, camera.aspect, camera.fov);
  if (!cameraReady || treeJourney || (zone!=="out"&&!inspect&&!stations.active&&!resting) || balloonOptics || sunsetWatch?.lens || (stations?.ferry&&(stations.ferry.watching||!stations.ferry.overview)) || stations?.soar?.bridge || stations?.captain?.bridge || (stations?.promenade&&!stations.promenade.overview) || stations?.sailing?.deck || stations?.orchard?.cockpit || stations?.tram?.windowView || stations?.fleet?.onboard || stations?.seaplane?.surveying || stations?.seaplane?.cockpit || (voyages.id && voyages.onboardView) || (outings.active === "motor" && !passengerView)) {
    camera.position.copy(tempPos);
    viewAim.copy(tempAim);
    cameraReady = true;
  } else {
    const f = 1 - Math.exp(-dt * (ride ? 10 : 8));
    camera.position.lerp(tempPos, f);
    viewAim.lerp(tempAim, f);
  }
  if (stations?.seaplane?.surveying || stations?.ice?.wide) camera.up.set(0, 0, -1);
  else camera.up.set(0, 1, 0);
  camera.lookAt(viewAim);
  rideCutaway(outings.active==="motor"&&!passengerView,camera.position.distanceTo(viewAim));
  camera.updateMatrixWorld();
  if(voyages.hunt?.ready){
    cloudButtons.forEach((b,i)=>{
      voyages.hunt.project(i,camera,target);
      b.hidden=target.z < -1 || target.z > 1 || Math.abs(target.x)>1 || Math.abs(target.y)>1;
      b.style.left=(target.x*.5+.5)*100+"%";
      b.style.top=(.5-target.y*.5)*100+"%";
    });
  }
  if (mode === "aerial")
    for (const { b, loc } of pinEls) {
      const pp = V(...loc.pin);
      pp.y += groundY(pp.x, pp.z);
      pp.project(camera);
      const x = (pp.x * 0.5 + 0.5) * innerWidth,
        y = (-pp.y * 0.5 + 0.5) * innerHeight;
      b.style.left = x + "px";
      b.style.top = y + "px";
      b.hidden =
        x < 42 || x > innerWidth - 42 || y < 88 || y > innerHeight - 72;
    }
}
function updateRide(dt) {
  if (!ride) return;
  const r = ride,
    period = periods[r.id];
  if (r.wait > 0) {
    const step = Math.min(r.wait, dt * r.approachRate);
    r.wait -= step;
    phases[r.id] = (phases[r.id] + step) % period;
    r.obj.userData.update(phases[r.id]);
    if (r.wait <= 0) refresh();
    return;
  }
  if (r.opening > 0 || r.exiting > 0) {
    const leaving = r.exiting > 0;
    r.obj.userData.update(r.base);
    r.obj.updateMatrixWorld(true);
    r.path ??= boardWaypoints(r.obj, r.index, r.start);
    const duration = 2.25,
      clock = leaving ? "exiting" : "opening";
    r[clock] = Math.max(0, r[clock] - dt);
    const elapsed = duration - r[clock];
    r.door = T.MathUtils.clamp(
      Math.min(elapsed / 0.38, (duration - elapsed) / 0.38),
      0,
      1,
    );
    r.obj.userData.setDoor(r.door, r.index);
    const walkProgress = T.MathUtils.clamp(
      (elapsed - 0.38) / (duration - 0.76),
      0,
      1,
    );
    avatar.visible = true;
    placePassenger(r.path, leaving ? 1 - walkProgress : walkProgress, avatar);
    if (!r[clock]) {
      if (leaving) {
        travel(r.id);
        return;
      }
      avatar.visible = r.view !== "seat";
      cameraReady = false;
      refresh();
    }
    return;
  }
  r.t += dt * (rideReturn ? r.speed : service[r.id] ? 1 : 0);
  if (r.t >= period) {
    if (r.id !== "wheel") {
      stamp(r.id);
      chord();
      say("到站啦，新印章已收入手册。");
    }
    if (rideReturn || r.id !== "wheel" || photoTaken) {
      phases[r.id] = r.base;
      r.obj.userData.update(r.base);
      r.exiting = 2.25;
      avatar.visible = true;
      cameraReady = false;
      refresh();
      return;
    }
    r.t %= period;
  }
  phases[r.id] = (r.base + r.t) % period;
  r.obj.userData.update(phases[r.id]);
  r.obj.updateMatrixWorld(true);
  r.seat.getWorldPosition(seatPos);
  r.seat.getWorldQuaternion(seatRot);
  avatar.position.copy(seatPos);
  const forward = V(0, 0, 1).applyQuaternion(seatRot);
  avatar.rotation.set(0, Math.atan2(forward.x, forward.z), 0);
}
function walk(dt) {
  if (picnic.portrait || voyages.id || outings.active || sunsetWatch || resting || castleEntry || stations?.active || inspect) return 0;
  let fw =
      inputAmount("w","arrowup","up") -
      inputAmount("s","arrowdown","down"),
    side =
      inputAmount("d","arrowright","right") -
      inputAmount("a","arrowleft","left");
  if(slideRun)return moveStarSlide(dt,fw);
  if(treeJourney)return moveCanopyJourney(dt);
  if (treeMode) {
    if (fw || side) advanceTree((fw || side) * dt * 0.12);
    return Math.abs(fw || side);
  }
  if (treeRest) return 0;
  if (ride) return 0;
  let dx = side * Math.cos(yaw) - fw * Math.sin(yaw),
    dz = -fw * Math.cos(yaw) - side * Math.sin(yaw);
  if(dx||dz){destination=null;roomRoute=[];walkingGuide.manual();}
  const routePoint=zone==="out"?walkingGuide.tick(avatar.position,dt,yaw):null;
  const targetPoint=routePoint||destination;
  if(!dx&&!dz&&targetPoint){
    dx = targetPoint.x - avatar.position.x;
    dz = targetPoint.z - avatar.position.z;
    if (Math.hypot(dx, dz) < (roomRoute.length ? .07 : .2)) {
      destination = roomRoute.shift()||null;
      dx = dz = 0;
    }
  }
  const n = Math.hypot(dx, dz);
  if (n) {
    const stairX = avatar.position.x - slideEntry[0];
    const stairZ = avatar.position.z - slideEntry[1];
    if (zone === "out" && !game.active && jumpT < 0 && Math.abs(stairX) < .8 &&
        stairZ >= .55 && stairZ < 2.35 && dz > 0 && dz > Math.abs(dx) * .4) {
      startStarSlide(1);
      return 1;
    }
    const pressure = targetPoint ? 1 : Math.min(1, n);
    const speed = Math.min(targetPoint?n:Infinity,(keys.has("shift") ? 6.2 : 3.75) * dt * pressure);
    const before = avatar.position.clone();
    move((dx / n) * speed, (dz / n) * speed, dt);
    if (destination && before.distanceToSquared(avatar.position) < 0.000001)
      destination = null;
  }
  let height=walkingFloor(avatar.position.x,avatar.position.z,standingHeight());
  if(!Number.isFinite(height))height=standingHeight();
  if (jumpT >= 0) {
    jumpT += dt;
    const f = jumpT / 0.68;
    if (f >= 1) jumpT = -1;
    else height += Math.sin(f * Math.PI) * 0.72;
  }
  avatar.position.y = height;
  return n ? 1 : 0;
}
const gridStick=makeGridStick(k=>stations.key(k));
const controller=makeParkGamepad({
  look(x,y,dt) {
    if ((!stations.active || stations.tram) && !voyages.hunt?.ready && !voyages.school && !sunsetWatch && !picnic.portrait)
      rotateView(-x*240*dt,y*170*dt);
  },
  action(items) {
    if (!actButton.hidden) actButton.click();
    else if (items.length) items[0].click();
    else if (mode === "aerial") travel("bridge");
    else jump();
  },
  back() {
    if ($("#panel").open) {
      const back=$("#panel [data-back-roll], #panel [data-back-gallery], #panel [data-guide-back], #panel [data-back-journal]");
      if (back) back.click(); else closePanel();
    } else if (!leave.hidden) leave.click();
    else if (outings.active && !actButton.hidden) actButton.click();
    else aerial();
  },
  extra() { if (!extra.hidden) extra.click(); },
  map() { $("#map").click(); }, journal() { $("#journal").click(); },
  menu() { $("#playmenu").click(); },
  resetView() { if (outings.active === "motor") resetMotorView(); },
});
function inputAmount(a,b,dir) {
  return keys.has(a) || keys.has(b) || held.has(dir) ? 1 : controller.axis(dir);
}
const flightControls = {x:0,y:0};
let lastRenderTime=0;
let lastSunShadow = -Infinity;
let shadowSky = "";
let shadowZone = "";
let graphicsPaused=false,reloadTimer;
const renderPause=$("#render-pause"),reloadPark=renderPause.querySelector("[data-reload-park]");
reloadPark.onclick=()=>location.reload();
renderPause.oncancel=e=>e.preventDefault();
canvas.addEventListener("webglcontextlost",event=>{
  event.preventDefault();
  if(graphicsPaused)return;
  graphicsPaused=true;keys.clear();held.clear();pointer=null;rideTouches.clear();pinchOrigin=null;
  narrator.stop();musicEngine.pauseGraphics(true);
  reloadPark.hidden=true;renderPause.showModal();
  reloadTimer=setTimeout(()=>{reloadPark.hidden=false;},12000);
});
canvas.addEventListener("webglcontextrestored",()=>{
  graphicsPaused=false;clearTimeout(reloadTimer);musicEngine.pauseGraphics(playBreak.check());
  lastSunShadow=-Infinity;lastRenderTime=-Infinity;clockLast=performance.now();
  if(renderPause.open)renderPause.close();
});
document.addEventListener("visibilitychange",()=>{clockLast=performance.now();keys.clear();held.clear();resetCameraPointers();});
function updateVehicleSound(paused) {
  const vehicle = musicEngine.vehicle;
  if (paused) return vehicle();
  if (voyages.id === "plane") return vehicle("biplane", voyages.soundLoad, voyages.onboardView);
  if (voyages.id === "cruise") return vehicle("liner", voyages.soundLoad, voyages.onboardView);
  if (outings.active === "rowboat") return vehicle("oars", Math.abs(outings.speed) / 2.5, passengerView);
  if (stations.rowing) return vehicle("oars", .64);
  if (stations.seaplane && !["ready", "arrived"].includes(stations.seaplane.stage))
    return vehicle("floatplane", stations.seaplane.power, stations.seaplane.cockpit);
  if (stations.writer?.stage === "flying") return vehicle("biplane", .77);
  if (stations.soar?.stage === "tow") return vehicle("tow", .84, stations.soar.bridge);
  if (stations.soar?.windSound) return vehicle("glide", stations.soar.windSound, stations.soar.bridge);
  if (stations.reef) return vehicle("sub", Math.abs(stations.reef.speed) / 2.4, stations.reef.cockpit);
  if (stations.captain?.stage === "sailing") return vehicle("liner", stations.captain.speed / 3.65, stations.captain.bridge);
  if (stations.promenade?.stage === "sailing") return vehicle("liner", stations.promenade.speed * 45, !stations.promenade.overview);
  if (stations.ferry?.state.stage === "sailing") {
    const progress = stations.ferry.state.progress;
    return vehicle("ferry", Math.min(1, 8 * progress, 8 * (1 - progress)));
  }
  if (stations.cove?.stage === "crossing") return vehicle("ferry", stations.cove.crossingLoad);
  if (stations.whales?.stage === "travel") return vehicle("ferry", stations.whales.travelLoad, stations.whales.deck);
  if (stations.sailing?.stage === "sailing") return vehicle("sail", stations.sailing.speed / 2.8, stations.sailing.deck);
  if (stations.fleet?.stage === "sailing") return vehicle("sail", .52, stations.fleet.onboard);
  vehicle();
}
function frame(now) {
  if(playBreak.check()){clockLast=now;requestAnimationFrame(frame);return;}
  if(graphicsPaused||document.hidden){clockLast=now;requestAnimationFrame(frame);return;}
  const frameStart=performance.now(),frameInterval=now-clockLast;
  const dt = Math.min(0.1, Math.max(0.001, frameInterval / 1000));
  clockLast = now;
  controller.poll(dt,now);
  const paused = $("#panel").open;
  if(!paused && sky.advance(dt))updateTimeButton();
  // Dialogs pause the park. Redraw the backdrop occasionally for late assets and resize.
  if(paused) {
    musicEngine.outdoors("",0,0);
    updateVehicleSound(true);
  }
  if(paused && cameraReady && !viewfinderPending && !capturePending && now-lastRenderTime<250){
    requestAnimationFrame(frame);
    return;
  }
  const measureFrame=!paused && !document.hidden && !capturePending && !viewfinderPending;
  if(!measureFrame)renderQuality.suspend();
  const viewDt=paused?Math.min(.25,(now-lastRenderTime)/1000):dt;
  lastRenderTime=now;
  if(!paused && (stations.rail || stations.flowers))gridStick(controller.axis("right")-controller.axis("left"),controller.axis("up")-controller.axis("down"),dt);
  if (!paused && stations.scene) {
    clock += dt;
    if(stations.ferry || stations.soar || stations.captain || stations.reef || stations.promenade || stations.sailing || stations.ice || stations.seaplane || stations.cove || stations.glider || stations.sled || stations.whales?.scoped){
      flightControls.x=inputAmount("d","arrowright","right")-inputAmount("a","arrowleft","left");
      flightControls.y=inputAmount("w","arrowup","up")-inputAmount("s","arrowdown","down");
    }
    stations.update(dt, clock,flightControls);
    const soundscape=stations.squirrels?(stations.squirrels.state.winter?"snow":"autumn"):stations.orchard?.stage==="travel"?"steamtrain":stations.ice?.stage==="skating"?"skates":stations.seaplane?.stage==="water"?"surf":(stations.ferry||stations.sand||stations.captain||stations.promenade||stations.sailing||stations.cove||stations.whales||stations.fleet)?"surf":(stations.lock?.flowing||stations.mill?.flowing)?"lockwater":stations.sled?.stage==="sliding"?"sled":"";
    musicEngine.outdoors(soundscape, dt, stations.orchard?.speed??stations.ice?.speed??stations.sled?.speed??0);
  } else if (!paused) {
    clock += dt;
    for (const [id, o] of Object.entries(rides))
      if (ride?.id !== id && service[id]) {
        phases[id] = (phases[id] + dt) % periods[id];
        o.userData.update(phases[id]);
      }
    for (const panel of Object.values(panels)) panel.frame(dt);
    castle.userData.update?.(dt);
    if (castleEntry) {
      castleEntry.elapsed += dt;
      const t = T.MathUtils.smoothstep(castleEntry.elapsed, 0.48, 1.48);
      avatar.position.lerpVectors(
        castleEntry.from,
        castle.localToWorld(V(2.33, 0, 4.03)),
        t,
      );
      avatar.rotation.y = Math.PI;
      if (castleEntry.elapsed >= 1.5) {
        const walkingKeys = [...keys],
          touchDirections = [...held];
        castleEntry=null;
        const ready=roomBuilders.has("castle");
        enter("castle");
        if(ready){
          walkingKeys.forEach(k=>keys.add(k));
          touchDirections.forEach(k=>held.add(k));
        }else refresh();
      }
    }
    updateRide(dt);
    const wasObserving = voyages.hunt?.ready;
    const basket = voyages.balloon;
    const seenHeight = basket?.count;
    const lesson = voyages.school;
    const flown = lesson?.round;
    const pressed = inputAmount;
    if (lesson || voyages.weatherFlight) {
      flightControls.x = pressed("d","arrowright","right") - pressed("a","arrowleft","left");
      flightControls.y = pressed("w","arrowup","up") - pressed("s","arrowdown","down");
    }
    if (voyages.id && voyages.step(dt,avatar,flightControls)) {
      const id = voyages.id;
      const receipt = id === "cruise" ? riverPost.deliver() : null;
      if (id !== "balloonride") { stamp(id); chord(); }
      travel(id);
      if (id === "balloonride") say("吊篮稳稳落回了草地");
      else if (receipt) { stamp("riverpost"); riverPost.reply(receipt, showPanel, closePanel); }
      else say(id === "plane" ? "飞机平稳着陆，云端飞行章已收入手册" : "游轮抵达对岸，星河船票章已收入手册");
    }
    voyages.balloon?.morning(sky.key==="dawn",sky.sunDirection);
    if (voyages.balloon && basket.count !== seenHeight) {
      if (basket.count === 3) { stamp("balloonride"); chord(); }
      else tone(523 + basket.count*100);
      refresh();
    }
    if (lesson?.active) {
      if (lesson.round !== flown) {
        tone(523 + lesson.round * 110);
        if (lesson.round === 3) { stamp("flightlesson"); chord(); }
        refresh();
      }
      hud(lesson.hint());
    }
    if(!wasObserving && voyages.hunt?.ready)refresh();
    if(outings.active){
      const controls={fw:roadbook.active?0:pressed("w","arrowup","up")-pressed("s","arrowdown","down"),turn:roadbook.active?0:pressed("d","arrowright","right")-pressed("a","arrowleft","left")};
      const replay=outings.active==="motor"?motorTracks?.before(dt,controls.fw,controls.turn):null;
      outings.step(dt,clock,controls,avatar,leaveOuting,replay);
      if(outings.roadWheels)weather.ride(clock,outings.active,outings.roadWheels);
      if(outings.active==="motor")motorTracks?.after(dt);
      roadbook.update(avatar.position);
    }
    const footX=avatar.position.x,footZ=avatar.position.z,wasAirborne=jumpT>=0;
    const movement = scooting ? driveScooter(dt) : mode === "walk" ? walk(dt) : 0;
    const walkingDoors=mode==="walk"&&!scooting&&!ride&&!voyages.id&&!outings.active&&!game.active&&!stations.active&&!inspect&&!castleEntry&&!treeMode&&!treeRest&&!treeJourney&&!slideRun&&!resting&&!sunsetWatch&&!picnic.portrait;
    walkPortals.draw(zone,walkingDoors,clock,dt);
    if(walkingDoors&&movement&&jumpT<0&&!$("#panel").open&&(avatar.position.x!==footX||avatar.position.z!==footZ)){
      const door=walkPortals.crossing(zone,avatar.position);
      if(door){
        if(zone==="out")interact(door);
        else travel(door);
      }
    }
    const listening=zone==="out" && !outings.active && !ride && !voyages.id && !stations.active;
    const season=listening && ["spring","dawn","snow","autumn","rainbow","fireflies","rain"].includes(sky.key) ? sky.key : "";
    const walked=movement && !scooting && jumpT<0 ? Math.hypot(avatar.position.x-footX,avatar.position.z-footZ):0;
    if(listening && mode==="walk" && !scooting && !treeMode && !treeRest && !slideRun && jumpT<0 && (walked || wasAirborne)){
      weather.walk(clock,avatar.position.x,avatar.position.z,avatar.position.x-footX,avatar.position.z-footZ,avatar.rotation.y,wasAirborne);
    }
    musicEngine.outdoors(stations.tram&&["dawn","snow","autumn","rain"].includes(sky.key)?sky.key:season,dt,walked);
    avatar.userData.jumpPhase=jumpT>=0?Math.min(1,jumpT/.68):0;
    avatar.userData.update?.(
      clock,
      ride?.opening > 0 || ride?.exiting > 0 || castleEntry?.elapsed > 0.44
        ? 0.6
        : movement * (!scooting && keys.has("shift")?1.34:1),
      !!stations.tram || (!!voyages.id && voyages.id !== "balloonride") || !!outings.active || resting || slideRun?.stage==="slide" ||
        (!!ride && !ride.exiting && ride.wait <= 0 && ride.opening < 0.24),
    );
    for(const friend of friends){
      const {obj,x,z,i}=friend;
      const nearby=zone==="out" && mode==="walk" && avatar.position.distanceTo(obj.position)<2.4;
      if(nearby&&!friend.greeting)obj.userData.gesture?.(i%2?"listen":"wave",1.8);
      friend.greeting=nearby;
      if(!nearby)friend.phase+=dt*.24;
      const a=friend.phase;
      obj.position.set(x+.85*Math.sin(a),0,z+.47*Math.cos(a));
      obj.position.y=groundY(obj.position.x,obj.position.z);
      const head=nearby?Math.atan2(avatar.position.x-obj.position.x,avatar.position.z-obj.position.z):Math.atan2(.85*Math.cos(a),-.47*Math.sin(a));
      obj.rotation.y+=Math.atan2(Math.sin(head-obj.rotation.y),Math.cos(head-obj.rotation.y))*(1-Math.exp(-5*dt));
      obj.userData.update?.(clock+i,nearby?0:.44);
    }
    game.update(dt, clock, stations.active === "regatta");
    if(stations.steering){
      stations.update(dt,clock,{
        x:inputAmount("d","arrowright","right")-inputAmount("a","arrowleft","left"),
        y:inputAmount("w","arrowup","up")-inputAmount("s","arrowdown","down"),
      });
    }else stations.update(dt,clock);
    atmosphere();
    sky.frame(avatar.position,clock);
    if(zone==="out"){
      if(stations.tram){const seat=stations.tram.seat;weather.shelter.set(seat.x,seat.y+1.94,seat.z,1.12);}
      else if(sky.key==="rain")umbrella.shelter(weather.shelter);
      else weather.shelter.w=0;
      weather.update(clock,avatar.position,mode==="aerial");
    }
    airPostPier.update(avatar.position,clock,zone==="out"&&mode==="walk");
    if(zone==="out")eveningGarden.update(clock,dt);
    if (sunsetWatch) {
      sunsetWatch.elapsed += dt;
      if (sunsetWatch.kind === "sunset") sky.descend(Math.min(1,sunsetWatch.elapsed/24));
    }
    village.update(clock);
    if(zone==="out")for(const bell of starSlide.bells){
      if(bell.start===undefined)continue;
      const t=clock-bell.start;
      bell.charm.rotation.z=t<2? .55*Math.sin(t*11)*Math.exp(-2.5*t):0;
    }
    if (zone === "out" || zone === "treeTop") tree.userData.update?.(clock);
    if (zone === "house") salon.userData.loft.update(dt);
    if (zone === "museum") {
      const lit = earned.has("museum");
      treeGlow.intensity = T.MathUtils.damp(
        treeGlow.intensity,
        lit ? 25 : 6,
        2,
        dt,
      );
    }
    terrain.userData.update?.(clock, dt);
    rainbowStar.rotation.y = Math.sin(clock * 0.6) * 0.25;
    effects.update(dt);
    if (clock - lastHud > 0.16) {
      lastHud = clock;
      updateNear();
    }
  }
  const ridingFerry=stations.ferry?.riding, ferrySpeed=ridingFerry?Math.abs(stations.ferry.state.speed):0;
  if (!paused) {
    updateVehicleSound(false);
    const listener = zone === "out" && mode !== "aerial" && musicEngine.enabled ? avatar.position : null;
    windChimes.update(clock,listener,musicEngine.note);
  }
  musicEngine.motorcycle(outings.active==="motor"||ridingFerry,paused?0:ridingFerry?ferrySpeed:Math.abs(outings.speed),ridingFerry?0:outings.motorGrade,paused||(ridingFerry?ferrySpeed<.06:outings.paused));
  // The shadow map uses the sun's camera. Reuse it between actor updates
  // while the player camera and the scene itself continue at display rate.
  if (!cameraReady || capturePending || shadowSky !== sky.key || shadowZone !== zone || now - lastSunShadow >= renderQuality.shadowInterval) {
    sun.shadow.needsUpdate = true;
    lastSunShadow = now;
    shadowSky = sky.key;
    shadowZone = zone;
  }
  cameras(viewDt);
  if(!paused&&!capturePending&&!viewfinderPending&&stations.ferry?.captureDolphin(camera))capturePending="ferrydolphin";
  if(!paused&&!capturePending&&!viewfinderPending&&stations.seaplane?.armed)capturePending=stations.seaplane.captureMark(camera)||false;
  renderQuality.prepare(capturePending || viewfinderPending);
  if(stations.scene)stations.scene.userData.updateDetail?.(camera,canvas.height);
  else if(zone==="out")terrain.userData.updateDetail(camera,canvas.height);
  const renderScene=stations.scene||scene;
  prepareScene(renderScene);
  if(measureFrame)renderQuality.begin();
  daylight.render(renderScene, stations.scene ? renderScene.userData.nightGlow??0 : sky.night,stations.butterflies?.softFocus&&stations.butterflies.step>=0?camera.position.distanceTo(viewAim):0,clock);
  if(measureFrame)renderQuality.end();
  if(sunsetWatch?.kind==="meteors"){
    const watch=sunsetWatch;
    if(watch.mark){
      target.copy(meteorRadiant).multiplyScalar(330).add(camera.position).project(camera);
      const marker=$("#meteor-radiant");marker.style.left=(target.x*.5+.5)*100+"%";marker.style.top=(.5-target.y*.5)*100+"%";
      marker.hidden=Math.abs(target.x)>1||Math.abs(target.y)>1||target.z>1;
    }
    if(!paused && watch.plate){
      const plate=watch.plate.sample(canvas,watch.elapsed),left=Math.ceil(watch.plate.left);
      if(left!==watch.seconds){watch.seconds=left;hud("正在曝光 · "+left+" 秒");}
      if(plate){
        watch.frames=watch.plate.frames;watch.plate=null;
        capturePending="meteors";savePhoto(plate);refresh();hud("六秒曝光完成");
      }
    }
  }
  rideLens.frame(canvas);
  if (capturePending) savePhoto();
  if (viewfinderPending) {
    viewfinderPending=false;const receive=photoReturn;photoReturn=null;
    const place=$("#location span").textContent;
    receive?.(canvas,zone==="out" && !stations.scene ? place+" · "+timeLabels[sky.key][0] : place);
  }
  if (!$("#load").hidden) $("#load").hidden = true;
  playBreak.start();
  if(measureFrame)renderQuality.observe(frameInterval,performance.now()-frameStart,now);
  requestAnimationFrame(frame);
}
window.addEventListener("resize", () => {
  if(sunsetWatch?.plate){sunsetWatch.plate=null;refresh();hud("画幅变了，可以重新曝光");}
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderQuality.resize();
  cameraReady = false;
});
// A read-only description for keyboard accessibility checks and recorded play sessions.
window.render_game_to_text = () =>
  JSON.stringify({
    playBreak:playBreak.read(),
    zone,
    mode,
    starSlide:slideRun ? {stage:slideRun.stage,climbed:+slideRun.climb.toFixed(3),
      progress:+slideRun.progress.toFixed(3),speed:+slideRun.speed.toFixed(2),
      bells:slideRun.bells,view:slideRun.eye?"eye":"follow"} : null,
    treeJourney:treeJourney ? (treeJourney.up ? "up" : "down") : null,
    time: sky.key,parkClock:sky.clock(),lightLevel:sky.night,
    seasonalTrail: weather.readTrail(),rainUmbrella:{open:umbrella.open,color:umbrella.color},
    renderQuality: renderQuality.read(),
    activity: stations?.active || game?.active || (leafWalk ? "leafpress" : null),
    woodlandLeaves: zone === "out" && mode === "walk" && (leafWalk || near?.leaf || near?.id === "leafpress")
      ? woodlandLeaves.read(camera, avatar.position) : null,
    position: avatar.position.toArray().map((x) => +x.toFixed(3)),
    scooter: {mounted:scooting,gates:bellTrail.passed,speed:rolling,heading:scooter.rotation.y},
    motorTracks:motorTracks?.read()??null,outing:outings.state(),roadbook:roadbook.read(),ridingHelmet:{equipped:helmetShown,...helmetChoice},
    camera: { position: camera.position.toArray(), aim: viewAim.toArray(), passenger: passengerView, zoom,locked:rideLens.locked },
    voyage: voyages.id,
    weatherFlight:voyages.weatherFlight?.read()??null,flightLesson: voyages.school?.read() ?? null,
    balloonRide: voyages.balloon?.read() ?? null,
    kite: stations.readKite(camera),
    snowFriend: stations.readSnow(),
    motorFerry:stations.ferry?.read()??null,squirrel:stations.squirrels?.read()??null,soaring:stations.soar?.read()??null,sandcastle:stations.sand?.read(camera)??null,harbourCaptain:stations.captain?.read()??null,reefDive:stations.reef?.read(camera)??null,millGarden:stations.mill?.read(camera)??null,snowPaper:stations.paperSnow?.read(camera)??null,promenade:stations.promenade?.read()??null,mirrorStudio:stations.mirrors?.read()??null,sailing:stations.sailing?.read()??null,butterflies:stations.butterflies?.read()??null,orchardTrain:stations.orchard?.read()??null,iceDance:stations.ice?.read()??null,seasonTram:stations.tram?.read()??null,flotilla:stations.fleet?.read()??null,lanternRoom:stations.lantern?.read()??null,seaplane:stations.seaplane?.read()??null,whaleWatch:stations.whales?.read()??null,fireflyDuet:stations.duet?.read()??null,
    skywriting:stations.writer?.read()??null,
    canalLock: stations.lock?.read() ?? null,
    snowSled: stations.sled?.read() ?? null,
    paperFlight: stations.glider?.read() ?? null,
    flowerCart: stations.flowers?.read() ?? null,
    railway: stations.rail?.read() ?? null,
    walkingGuide: walkingGuide.read(),itinerary:itinerary.read(),
    starScope: stations.scope?.read() ?? null,
    shellCove:stations.cove?.read() ?? null,
    mistWatch:balloonOptics?"cloudglory":sunsetWatch?.lens?"fogbow":null,
    meteorWatch:sunsetWatch?.kind==="meteors"?{marked:!!sunsetWatch.mark,frames:sunsetWatch.plate?.frames??sunsetWatch.frames??0,exposing:!!sunsetWatch.plate}:null,
    balloons:eveningGarden.released,sunset:sunsetWatch?.elapsed??null,
    castleDoor: castle.userData.doorOpenAmount ?? 0,
    fireplace: fireside,
    story: television?.index ?? -1,bookTV:television?.custom?{title:television.title,page:television.index,total:television.total,close:tvClose}:null,
    seated: resting,
    switchInView:
      near && panels[near.id]
        ? (() => {
            const q = panels[near.id].stand
              .localToWorld(V(0, 1.3, 0.21))
              .project(camera);
            return [
              ((q.x + 1) * innerWidth) / 2,
              ((1 - q.y) * innerHeight) / 2,
            ];
          })()
        : null,
    service,
    phases: Object.fromEntries(
      Object.entries(phases).map(([k, v]) => [k, +v.toFixed(3)]),
    ),
    ride: ride
      ? {
          id: ride.id,
          index: ride.index,
          view: ride.view,
          door: +ride.door.toFixed(2),
          stage:
            ride.wait > 0
              ? "approach"
              : ride.opening > 0
                ? "board"
                : ride.exiting > 0
                  ? "alight"
                  : rideReturn
                    ? "return"
                    : service[ride.id]
                      ? "moving"
                      : "stopped",
          seat: ride.seat
            .getWorldPosition(V())
            .toArray()
            .map((x) => +x.toFixed(3)),
        }
      : null,
  });
const playBreak = makePlayBreak({
  onLock() {
    keys.clear();held.clear();resetCameraPointers();
    clearTimeout(hintSpeechTimer);
    narrator.stop();paperStudio.stop();paperStudio.stopRoom();
    musicEngine.pauseGraphics(true);
  },
  onUnlock() {
    keys.clear();held.clear();resetCameraPointers();
    clockLast=performance.now();
    musicEngine.pauseGraphics(graphicsPaused);
  },
});
aerial();
requestAnimationFrame(frame);
