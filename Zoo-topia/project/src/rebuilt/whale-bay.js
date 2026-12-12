import {islands,shorePoint,shoreHeight,shoreMaterial,lighthouseGround} from "./coastal-terrain.js";
import {makeShoreVillage} from "./shore-village.js";
import {coastalLeafDrift,seaWaves} from "./coastal-leaf-drift.js";
import {morningMist} from "./morning-mist.js";
import * as T from "three";
import { bake, box, lathe, oval, piece, ring, wire } from "./craft.js";
import { makeHarbourBeacon } from "./harbour-beacon.js";
import { makeCoastalWoods } from "./coastal-woods.js";
import { makeFallingWeather } from "./falling-weather.js";
import { seeded } from "./sculpt.js";
export const harbour = [-28, 35],
  watchSites = [
    {
      id: "whaleblow",
      name: "雾角浮标",
      behavior: "呼气的雾柱",
      note: "座头鲸浮出水面换气，头顶升起一团雾。",
      stop: [-52, -7],
      animal: [-70, -112],
    },
    {
      id: "whalefin",
      name: "弯月浮标",
      behavior: "拍水的长鳍",
      note: "它把长长的胸鳍抬出海面，再拍回水里。",
      stop: [4, -21],
      animal: [11, -129],
    },
    {
      id: "whaletail",
      name: "灯塔浮标",
      behavior: "下潜的尾鳍",
      note: "下潜前，两片尾鳍举出水面。尾鳍下方有自己的花纹。",
      stop: [49, -8],
      animal: [78, -111],
    },
  ];
function island(definition,mat) {
  const {x,z,h}=definition,n = 62,
    rows = 16,
    pos = [],
    cols = [],
    idx = [],
    c = new T.Color();
  const bottom = new T.Color(0x847776),
    stone = new T.Color(0x969297),
    grass = new T.Color(0x788b75),
    snow = new T.Color(0xd7d9d2);
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= n; i++) {
      const a=i/n*Math.PI*2,r=j/rows,[wx,wz]=shorePoint(definition,r,a),
        px=wx-x,pz=wz-z,y=shoreHeight(definition,wx,wz);
      pos.push(px + x, y, pz + z);
      c.copy(bottom).lerp(stone, T.MathUtils.smoothstep(y, 0.12, 2.8));
      c.lerp(grass, 0.64 * T.MathUtils.smoothstep(y / h, 0.15, 0.55));
      c.lerp(
        snow,
        T.MathUtils.smoothstep(
          y / h + 0.035 * Math.sin(px * 0.7 + pz * 0.43),
          0.58,
          0.83,
        ),
      );
      c.multiplyScalar(0.93 + 0.08 * Math.sin(px * 0.54 + pz * 0.72));
      cols.push(c.r, c.g, c.b);
      if (j < rows && i < n) {
        const k = j * (n + 1) + i;
        idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new T.Mesh(g, mat);
}
let surfaceGeometry, coastline, woods,lightVillage;
const winter = { value: 0 };
function water() {
  const time = { value: 0 },
    sky = { value: new T.Color() },
    rain = { value: 0 },
    mat = new T.ShaderMaterial({
      uniforms: { time, sky, rain },
      vertexShader: `varying vec3 world;uniform float time;${seaWaves} void main(){
    vec3 p=(modelMatrix*vec4(position,1.)).xyz;
    p.y+=seaLevel(p.xz,time);
    world=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 world;uniform float time;uniform vec3 sky;uniform float rain;void main(){
    vec2 p=world.xz;float t=time;float a=.31*p.y+.095*p.x+t*.84,b=.42*p.x+.08*p.y-t*.93;
    vec2 slope=vec2(.007*cos(a)+.018*cos(b),.023*cos(a)+.003*cos(b));
    float footprint=max(length(dFdx(p)),length(dFdy(p)));
    float medium=1.-smoothstep(.24,1.25,footprint), detail=1.-smoothstep(.09,.55,footprint);
    vec2 displaced=p+vec2(.76*sin(p.y*.37+t*.32),.59*cos(p.x*.52-t*.23));
    slope+=medium*vec2(.023*cos(displaced.x*1.75+displaced.y*.79+t*1.32),.031*sin(displaced.y*2.24-displaced.x*.37-t*1.2));
    float fine=sin(p.x*3.1+p.y*4.53+t*2.6+sin(p.x*.57+t));
    slope+=vec2(.022,-.028)*fine*detail;
    if(rain>.01 && detail>.01){
      vec2 cell=floor(p*.74), q=fract(p*.74)-.5;
      vec2 offset=fract(sin(vec2(dot(cell,vec2(8.7,61.1)),dot(cell,vec2(46.7,13.7))))*2391.17);
      q+=(offset-.5)*.29;float rt=fract(t*.91+offset.x);
      float ring=length(q)-rt*.40, broad=.025+rt*.021;
      float pulse=exp(-ring*ring/(broad*broad))*(1.-rt);
      slope+=normalize(q+vec2(.0001))*pulse*.084*detail;
    }
    vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 eye=normalize(cameraPosition-world);float fres=pow(1.-max(0.,dot(eye,normal)),2.4);
    float bands=.5+.5*sin(p.y*.295+p.x*.09+t*.85+sin(p.x*.19-p.y*.12));
    vec3 sea=mix(vec3(.012,.106,.13),vec3(.034,.201,.217),bands*.46+.25);
    vec3 reflected=reflect(-eye,normal);float bearing=atan(reflected.x,reflected.z);
    float ridge=.055+.055*sin(bearing*6.1+1.8)+.036*sin(bearing*11.4-.7);
    float coast=1.-smoothstep(ridge-.12,ridge+.17,reflected.y);
    vec3 reflection=mix(sky*vec3(.75,.88,.98),mix(sea,vec3(.10,.17,.21),.55),coast*.63);
    vec3 col=mix(sea,reflection,.25+fres*.53);
    float light=smoothstep(.008,.43,dot(sky,vec3(.2126,.7152,.0722)));col*=.28+.72*light;
    float glint=pow(max(0.,dot(reflect(-normalize(vec3(-.34,.57,-.68)),normal),eye)),125.);
    col+=vec3(.78,.63,.44)*glint*(.16+.84*light);float far=length(p-cameraPosition.xz);
    col=mix(col,sky,smoothstep(146.,275.,far)*.88);
    gl_FragColor=vec4(col,.4375);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
    });
  surfaceGeometry ??= new T.PlaneGeometry(505, 490, 142, 136);
  const surface = new T.Mesh(surfaceGeometry, mat);
  surface.rotation.x = -Math.PI / 2;
  surface.position.z = -69;
  return { surface, time, sky, rain };
}
function halo() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const g = cv.getContext("2d"),
    v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  v.addColorStop(0, "#fffffff2");
  v.addColorStop(0.34, "#ffffffbd");
  v.addColorStop(0.7, "#ffffff50");
  v.addColorStop(1, "#ffffff00");
  g.fillStyle = v;
  g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(cv);
}
function spume() {
  const rng = seeded(2463),
    n = 128,
    seeds = [],
    pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++)
    seeds.push([rng() * 6.28, 0.2 + rng() * 0.78, rng(), rng()]);
  const geo = new T.BufferGeometry(),
    buf = new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", buf);
  const mist = new T.Points(
    geo,
    new T.PointsMaterial({
      map: halo(),
      color: 0xe6f6f2,
      transparent: true,
      opacity: 0.49,
      depthWrite: false,
      size: 0.78,
    }),
  );
  mist.frustumCulled = false;
  mist.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <logdepthbuf_vertex>",
      "gl_PointSize*=projectionMatrix[1][1];\n#include <logdepthbuf_vertex>",
    );
  };
  function update(phase, splash) {
    mist.visible = phase >= 0 && phase < 1;
    if (!mist.visible) return;
    for (let i = 0; i < n; i++) {
      const [a, r, delay, h] = seeds[i],
        t = T.MathUtils.clamp((phase - delay * 0.26) / 0.74, 0, 1),
        spread = (splash ? 4.6 : 1.7) * t * r;
      pos[i * 3] = Math.cos(a) * spread + (splash ? 0 : t * t * 0.7);
      pos[i * 3 + 2] = Math.sin(a) * spread * 0.76;
      pos[i * 3 + 1] = splash
        ? Math.sin(t * Math.PI) * (1.4 + 1.6 * h)
        : t * (2.9 + 2.7 * h);
    }
    buf.needsUpdate = true;
    mist.material.opacity =
      (splash ? 0.61 : 0.48) * Math.sin(Math.PI * phase) ** 0.58;
    mist.material.size = splash ? 0.51 : 0.62 + phase * 0.46;
  }
  return { mist, update };
}
function buoy(index) {
  const g = new T.Group(),
    c = [0xc77057, 0xdda851, 0x4b8f86][index];
  lathe(
    g,
    c,
    0,
    -0.21,
    0,
    [
      [0.46, 0],
      [0.51, 0.3],
      [0.41, 0.57],
      [0.2, 0.66],
      [0.14, 0.72],
    ],
    24,
  );
  lathe(
    g,
    0xf0dec0,
    0,
    0.34,
    0,
    [
      [0.426, 0],
      [0.34, 0.115],
    ],
    24,
  );
  lathe(
    g,
    0x64564c,
    0,
    0.41,
    0,
    [
      [0.052, 0],
      [0.046, 0.98],
    ],
    12,
  );
  for (const s of [-1, 1])
    wire(
      g,
      0x9a7450,
      [
        [s * 0.25, 0.31, 0],
        [s * 0.11, 0.88, 0],
        [0, 1.44, 0],
      ],
      0.026,
    );
  oval(g, c, 0, 1.48, 0, 0.143, 0.17, 0.143);
  return bake(g);
}
function makeCoastline() {
  const land = new T.Group(),
    scenery = new T.Group();

  const material=shoreMaterial(winter);
  for(const definition of islands)land.add(island(definition,material));
  woods = makeCoastalWoods(land.children);
  land.add(woods.group);
  const tower=new T.Group();
  const cx = -67,
    cz = 10;
  lathe(
    tower,
    0xede2cd,
    cx,
    2.2,
    cz,
    [
      [1.35, 0],
      [1.22, 0.4],
      [0.9, 5.1],
      [0.95, 5.27],
    ],
    32,
  );
  lathe(
    tower,
    0xbb6452,
    cx,
    4.82,
    cz,
    [
      [1.08, 0],
      [1.015, 0.97],
    ],
    32,
  );
  lathe(
    tower,
    0x535f64,
    cx,
    7.42,
    cz,
    [
      [1.15, 0],
      [1.18, 0.15],
      [0.7, 0.23],
      [0.7, 0.26],
    ],
    24,
  );
  lathe(
    tower,
    0x54646a,
    cx,
    8.83,
    cz,
    [
      [0.89, 0],
      [1.0, 0.11],
      [0.79, 0.23],
      [0, 0.75],
    ],
    32,
  );
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI * 0.25;
    box(
      tower,
      0x4a6569,
      cx + 0.68 * Math.cos(a),
      8.17,
      cz + 0.68 * Math.sin(a),
      0.065,
      0.9,
      0.065,
    );
  }
  tower.position.y=lighthouseGround-2.2;scenery.add(tower);
  lightVillage=makeShoreVillage(scenery,islands[8]);
  const dock = new T.Group();
  for (let j = 0; j < 18; j++)
    box(dock, j % 3 ? 0xb6906a : 0xbf9b75, 0, 0.46, j * 0.37, 2.2, 0.15, 0.345);
  for (const x of [-0.91, 0.91])
    for (const z of [0.2, 2.3, 4.5, 6.25])
      lathe(
        dock,
        0x7d6857,
        x,
        -1.0,
        z,
        [
          [0.105, 0],
          [0.12, 1.8],
        ],
        12,
      );
  dock.position.set(harbour[0] - 2.3, 0, harbour[1] - 1.1);
  scenery.add(dock);
  land.add(bake(scenery));
  return land;
}
export function makeCoastalBay(backdrop, readSky) {
  const scene = new T.Scene(),
    atmosphere = backdrop(scene),
    sea = water();
  const beacon = makeHarbourBeacon(scene);
  coastline ??= makeCoastline();
  scene.userData.waterReflectionLevel=0;
  scene.add(sea.surface, coastline.clone());
  const falling=makeFallingWeather(scene);
  let bank,leafDrift;
  let previous;
  function frame(t, focus, roof = 0, signal) {
    atmosphere(t);
    const k = readSky();
    if (k !== previous) {
      previous = k;
      falling.select(k === "rain" || k === "snow" ? k : "");
      if(k==="dawn"&&!bank){
        bank=morningMist([[-58,1.65,-23,49,3.9],[9,2.2,-143,67,5.1],[64,2.1,-66,47,4.2],[-77,1.8,-110,52,4.1],[38,1.29,-12,28,2.9],[-24,1.7,-77,42,3.9],[7,1.15,8,24,2.4]],true);
        scene.add(bank.mesh);
      }
      bank?.setStrength(k==="dawn"?1:0);
      if(k==="autumn"&&!leafDrift){leafDrift=coastalLeafDrift(woods.leafOrigins,falling.maple(),sea.time);scene.add(leafDrift);}
      if(leafDrift)leafDrift.visible=k==="autumn";
      sea.rain.value = k === "rain" ? 1 : 0;
    }
    beacon.update(t, k, signal);
    winter.value = k === "snow" ? 1 : 0;
    woods.color(k);lightVillage(k);
    falling.shelter.set(focus.x, focus.y + roof, focus.z, roof ? 1.8 : 0);
    falling.update(t, focus, 36, 19);
    if(bank?.mesh.visible)bank.update(t);
    scene.fog.density =
      k === "dawn" ? 0.0047 : k === "rain" || k === "snow" ? 0.0041 : 0.0025;
    sea.time.value = t;
    sea.sky.value.copy(scene.fog.color);
  }
  return { scene, frame };
}
export function makeWhaleBay(backdrop, readSky) {
  const { scene, frame: updateBay } = makeCoastalBay(backdrop, readSky);
  const buoys = watchSites.map((site, i) => {
    const b = buoy(i);
    b.position.set(site.stop[0] + 4, 0, site.stop[1] - 3);
    scene.add(b);
    return b;
  });
  const spray = spume();
  scene.add(spray.mist);
  const foam = new T.Group();
  for (let i = 0; i < 3; i++) {
    const r = new T.Mesh(
      new T.RingGeometry(0.976, 1, 96),
      new T.MeshBasicMaterial({
        color: 0xd2e4de,
        transparent: true,
        opacity: 0.46,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    r.rotation.x = -Math.PI / 2;
    foam.add(r);
  }
  scene.add(foam);
  function frame(t, focus) {
    updateBay(t, focus);
    for (const [i, b] of buoys.entries()) {
      b.position.y = 0.097 * Math.sin(t * 0.92 + i * 0.7);
      b.rotation.z = 0.055 * Math.cos(t * 0.83 + i);
    }
  }
  function splash(origin, phase, isSplash) {
    spray.mist.position.copy(origin);
    spray.update(phase, isSplash);
    foam.visible = phase >= 0 && phase < 1;
    if (foam.visible) {
      foam.position.set(origin.x, 0.12, origin.z);
      foam.children.forEach((r, i) => {
        const s = 0.28 + Math.max(0, phase - i * 0.13) * (isSplash ? 5 : 3);
        r.scale.set(s, s * 0.76, 1);
        r.material.opacity = 0.45 * (1 - phase);
      });
    }
  }
  return { scene, frame, splash };
}
