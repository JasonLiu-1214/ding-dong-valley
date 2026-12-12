import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { snowSky, snowyBoughs, timberLodge } from "./sled-hill.js";
import { seeded } from "./sculpt.js";
import { makeFallingWeather, weatherDot } from "./falling-weather.js";
export const iceWidth = 9.6,
  iceDepth = 7.7;
const lakeY = 0.065;
function reflectedForest(trees) {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 160;
  const c = cv.getContext("2d");
  const sky = c.createLinearGradient(0, 0, 0, 160);
  sky.addColorStop(0, "#b3cdde");
  sky.addColorStop(0.72, "#ead9ca");
  sky.addColorStop(1, "#d0c7b9");
  c.fillStyle = sky;
  c.fillRect(0, 0, 1024, 160);
  for (const { x, z, s, height } of [...trees].sort(
    (a, b) => b.range - a.range,
  )) {
    const angle = Math.atan2(x, z),
      u = (angle / (2 * Math.PI) + 0.5) * 1024,
      r = Math.hypot(x, z),
      h = Math.atan2(s * 3.85 + height, r) * 255,
      w = ((1.65 * s) / r) * 164;
    for (const dx of [-1024, 0, 1024]) {
      for (let j = 0; j < 4; j++) {
        const y = 160 - h * (1 - j * 0.15),
          cx = u + dx,
          ww = w * (0.55 + j * 0.15);
        c.fillStyle = j % 2 ? "#72918b" : "#899f96";
        c.beginPath();
        c.moveTo(cx, y);
        c.lineTo(cx + ww, y + h * 0.43);
        c.lineTo(cx - ww, y + h * 0.43);
        c.fill();
      }
    }
  }
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  return map;
}
function frostMap() {
  const rng = seeded(6741),
    c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#687e83";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) {
    const x = rng() * 512,
      y = rng() * 512;
    g.strokeStyle = i % 2 ? "#efefeb35" : "#2b596331";
    g.lineWidth = 0.3 + rng() * 0.7;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + rng() * 14,
      y - 1,
      x + 3 + rng() * 21,
      y - 4 + rng() * 5,
    );
    g.stroke();
  }
  for (let j = 0; j < 36; j++) {
    const ox = rng() * 512,
      oy = rng() * 512;
    for (let n = 0; n < 3 + Math.floor(rng() * 7); n++) {
      const x = ox + (rng() - 0.5) * 17,
        y = oy + (rng() - 0.5) * 13,
        r = 0.45 + rng() ** 2 * 2.4;
      g.fillStyle = "#46646b75";
      g.beginPath();
      g.ellipse(x + 0.4, y + 0.6, r, r * 0.73, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#d3eeeea8";
      g.lineWidth = 0.65;
      g.beginPath();
      g.ellipse(x, y, r, r * 0.73, 0, Math.PI, 2 * Math.PI);
      g.stroke();
    }
  }
  for (let i = 0; i < 28; i++) {
    let x = rng() * 512,
      y = rng() * 512,
      a = rng() * 6.28;
    g.strokeStyle = "#d4eaec51";
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(x, y);
    for (let j = 0; j < 6; j++) {
      a += (rng() - 0.5) * 0.88;
      const l = 3 + rng() * 17;
      x += Math.cos(a) * l;
      y += Math.sin(a) * l;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
function iceSurface(trees) {
  const geo = new T.CircleGeometry(1, 128),
    mat = new T.ShaderMaterial({
      uniforms: {
        woods: { value: reflectedForest(trees) },
        frost: { value: frostMap() },
      },
      vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p;uniform sampler2D woods,frost;
   void main(){vec2 uv=p.xz;float s=texture2D(frost,uv*.19).r;
    vec3 eye=normalize(cameraPosition-p),n=normalize(vec3(.023*(s-.45),1.,.014*sin(uv.x*2.+uv.y)));
    vec3 r=reflect(-eye,n);float ang=atan(r.x,r.z)/6.283185+.5;
    vec3 reflection=texture2D(woods,vec2(ang,.025+clamp(r.y*1.6,0.,.975))).rgb;
    float deep=.5+.5*sin(uv.x*.42+sin(uv.y*.7));
    vec3 ice=mix(vec3(.067,.205,.27),vec3(.24,.46,.50),deep*.64+s*.25);
    float fres=pow(1.-max(0.,dot(n,eye)),2.);
    vec3 col=mix(ice,reflection,.14+fres*.59)+(s-.42)*.32;
    float rim=smoothstep(.88,1.,length(uv/vec2(9.6,7.7))+.014*sin(uv.x*2.8));
    col=mix(col,vec3(.65,.79,.8),rim*.78);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
    });
  const m = new T.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.scale.set(iceWidth, iceDepth, 1);
  m.position.y = lakeY;
  m.name = "松铃冰面";
  return m;
}
function landscape(scene) {
  const rng = seeded(9327),
    dummy = new T.Object3D(),
    trees = [];
  for (let i = 0; i < 140; i++) {
    const a = i * 2.39996 + rng() * 0.35,
      d = 1.44 + rng() * 3.1,
      s = 0.56 + rng() * 1.28,
      x = iceWidth * d * Math.sin(a),
      z = iceDepth * d * Math.cos(a);
    if (Math.hypot(x + 6, z + 11) < 3.3) continue;
    trees.push({ x, z, s, height: 0, range: Math.hypot(x, z) });
  }
  const mat = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    }),
    crowns = new T.InstancedMesh(snowyBoughs(), mat, trees.length),
    trunks = new T.InstancedMesh(
      new T.CylinderGeometry(0.14, 0.21, 3.0, 9),
      finish(0x856e59),
      trees.length,
    );
  trees.forEach(({ x, z, s }, i) => {
    dummy.position.set(x, 0.01, z);
    dummy.rotation.y = rng() * 6.28;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
    dummy.position.y += 1.45 * s;
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
  });
  scene.add(crowns, trunks);
  const ground = new T.Mesh(new T.CircleGeometry(125, 120), finish(0xd8e4e2));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const dec = new T.Group(),
    cedar = 0x936f50;
  for (let i = 0; i < 50; i++) {
    const a = (i * 2 * Math.PI) / 50,
      x = Math.cos(a) * (iceWidth + 0.4),
      z = Math.sin(a) * (iceDepth + 0.48);
    if (z > 5.6 && Math.abs(x) < 3) continue;
    const b = ((i + 1) * 2 * Math.PI) / 50;
    oval(
      dec,
      i % 3 ? 0xd8e5e3 : 0xcbd9d9,
      x,
      0.075,
      z,
      0.55 + rng() * 0.46,
      0.1 + rng() * 0.18,
      0.44 + rng() * 0.54,
    );
    if (i < 24 && i % 3 === 0) {
      lathe(
        dec,
        cedar,
        x,
        0.05,
        z,
        [
          [0.086, 0],
          [0.074, 0.79],
        ],
        12,
      );
      if (i < 21) {
        const c = ((i + 3) * 2 * Math.PI) / 50;
        wire(
          dec,
          0xb99570,
          [
            [x, 0.66, z],
            [
              Math.cos(b) * (iceWidth + 0.4),
              0.54,
              Math.sin(b) * (iceDepth + 0.48),
            ],
            [
              Math.cos(c) * (iceWidth + 0.4),
              0.66,
              Math.sin(c) * (iceDepth + 0.48),
            ],
          ],
          0.023,
        );
      }
    }
  }
  const lodge = timberLodge(scene);
  lodge.position.set(-6, 0.04, -11.4);
  lodge.rotation.y = 0.37;
  for (const px of [-3.0, 3.2]) {
    for (const n of [-1, 1])
      box(dec, cedar, px + n * 0.51, 0.24, 8.71, 0.09, 0.47, 0.34);
    box(dec, 0xb48565, px, 0.5, 8.71, 1.49, 0.11, 0.48);
    box(dec, 0xe5e6dc, px, 0.58, 8.71, 1.53, 0.066, 0.49);
  }
  scene.add(bake(dec));
  return trees;
}
function penguin() {
  const g = new T.Group(),
    dark = 0x364f57,
    cream = 0xffe8c5;
  oval(g, dark, 0, 0.34, 0, 0.25, 0.33, 0.24);
  oval(g, cream, 0, 0.33, 0.134, 0.2, 0.235, 0.117);
  oval(g, dark, 0, 0.65, 0.025, 0.206, 0.194, 0.21);
  for (const side of [-1, 1]) {
    oval(g, cream, side * 0.08, 0.655, 0.19, 0.102, 0.108, 0.06);
    oval(g, 0x2b3434, side * 0.084, 0.689, 0.235, 0.024, 0.028, 0.018);
    oval(g, 0xd79d5c, side * 0.113, 0.09, 0.065, 0.092, 0.055, 0.143);
    oval(g, dark, side * 0.251, 0.39, 0.004, 0.062, 0.18, 0.099).rotation.z =
      side * 0.31;
  }
  oval(g, 0xd6a163, 0, 0.605, 0.232, 0.057, 0.033, 0.062);
  ring(g, 0xb56754, 0, 0.527, 0.005, 0.196, 0.036, true);
  box(g, 0xc57c63, 0.14, 0.436, 0.142, 0.063, 0.16, 0.046).rotation.z = -0.18;
  return bake(g);
}
export function makeIceRink() {
  const scene = new T.Scene();
  snowSky(scene, seeded(4192));
  const ice = iceSurface(landscape(scene));
  scene.add(ice);
  const buddy = penguin();
  scene.add(buddy);
  const falling = makeFallingWeather(scene, seeded(825));
  falling.select("snow");
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: weatherDot(),
      color: 0x60828b,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(0.95, 0.6, 1);
  scene.add(shadow);
  const marker = new T.Group(),
    base = ring(marker, 0xe4bf71, 0, 0, 0, 0.33, 0.023, true);
  base.position.y = 0.012;
  const s = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.076 : 0.169;
    const x = Math.sin(a) * r,
      y = Math.cos(a) * r;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  s.closePath();
  const star = piece(
    marker,
    new T.ExtrudeGeometry(s, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.009,
    }),
    new T.MeshStandardMaterial({
      color: 0xf5ce7e,
      emissive: 0xe3ad5a,
      emissiveIntensity: 0.68,
    }),
    0,
    0.35,
    0,
  );
  scene.add(marker);
  return {
    scene,
    ice,
    buddy,
    marker,
    update(t, anchor) {
      shadow.position.set(anchor.x, 0.073, anchor.z);
      falling.update(t, anchor, 26, 14);
      star.rotation.y = t * 0.94;
      star.position.y = 0.34 + 0.06 * Math.sin(t * 2.2);
    },
  };
}
