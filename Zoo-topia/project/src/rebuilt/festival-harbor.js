import * as T from "three";
import { bake, box, lathe, oval, wire } from "./craft.js";
import { seeded } from "./sculpt.js";
import { makeCoastalBay } from "./whale-bay.js";
import { weatherDot } from "./falling-weather.js";

function evening(scene) {
  scene.background = new T.Color(0x5d6483);
  scene.fog = new T.FogExp2(0x82768c, 0.003);
  scene.add(new T.HemisphereLight(0xffe3cc, 0x8485ab, 1.35));
  const key = new T.DirectionalLight(0xffc490, 1.35);
  key.position.set(-32, 33, -40);
  scene.add(key);
  const sky = new T.Mesh(
    new T.SphereGeometry(224, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        low: { value: new T.Color(0xd49888) },
        mid: { value: new T.Color(0x6a6a90) },
        top: { value: new T.Color(0x222f52) },
      },
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;uniform vec3 low,mid,top;void main(){
   vec3 n=normalize(dir);float h=max(0.,n.y);vec3 c=mix(low,mid,smoothstep(-.06,.21,h));c=mix(c,top,smoothstep(.12,.68,h));gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`,
    }),
  );
  sky.position.z = -40;
  sky.renderOrder = -2;
  scene.add(sky);
  const points = [],
    rng = seeded(4381);
  for (let i = 0; i < 410; i++) {
    const a = rng() * Math.PI * 2,
      h = 0.085 + rng() * 0.9,
      r = 186 * Math.sqrt(1 - h * h);
    points.push(r * Math.cos(a), h * 186, -40 + r * Math.sin(a));
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  scene.add(
    new T.Points(
      geo,
      new T.PointsMaterial({
        size: 0.42,
        color: 0xffe9ca,
        map: weatherDot(),
        transparent: true,
        opacity: 0.83,
        depthWrite: false,
        fog: false,
      }),
    ),
  );
  const disc = new T.Shape();
  disc.absarc(0, 0, 1, 0.68, 5.6, false);
  disc.bezierCurveTo(-0.18, -0.86, -0.26, 0.55, 0.78, 0.63);
  const moon = new T.Mesh(
    new T.ShapeGeometry(disc, 40),
    new T.MeshBasicMaterial({
      color: 0xffddad,
      side: T.DoubleSide,
      fog: false,
    }),
  );
  moon.position.set(-93, 34, -151);
  moon.scale.setScalar(3.1);
  moon.lookAt(0, 3, -40);
  scene.add(moon);
  scene.userData.nightGlow = 0.83;
  return () => {};
}
const pearl = new T.MeshStandardMaterial({
  color: 0xf8d1a4,
  emissive: 0xffb05d,
  emissiveIntensity: 1.2,
  roughness: 0.8,
});
function quayLantern(g, x, y, z, paint) {
  const radius = 0.225;
  lathe(
    g,
    paint,
    x,
    y - 0.27,
    z,
    [
      [0.07, 0],
      [0.15, 0.05],
      [radius, 0.15],
      [radius + 0.012, 0.27],
      [radius, 0.38],
      [0.15, 0.48],
      [0.07, 0.53],
    ],
    20,
  );
  for (const h of [0.04, 0.47])
    lathe(
      g,
      0x986b46,
      x,
      y - 0.27 + h,
      z,
      [
        [0.151, 0],
        [0.153, 0.028],
      ],
      20,
    );
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3,
      stops = [
        [0.13, -0.22],
        [0.22, -0.11],
        [0.235, 0],
        [0.22, 0.11],
        [0.13, 0.22],
      ];
    wire(
      g,
      0xe8a26a,
      stops.map(([r, h]) => [x + r * Math.sin(a), y + h, z + r * Math.cos(a)]),
      0.008,
    );
  }
  for (const dx of [-0.025, 0, 0.026])
    wire(
      g,
      0xd98963,
      [
        [x, y - 0.25, z],
        [x + dx * 0.5, y - 0.36, z + 0.01],
        [x + dx, y - 0.42, z + 0.026],
      ],
      0.012,
    );
}
function waterfront(scene) {
  const g = new T.Group(),
    rafter = 0x755047;
  for (let i = 0; i < 92; i++)
    box(
      g,
      i % 4 ? 0xa4775b : 0xb28867,
      -20 + i * 0.43,
      0.74,
      -65,
      0.415,
      0.17,
      3.1,
    );
  for (let i = 0; i <= 12; i++) {
    const x = -20 + i * 3.2;
    for (const z of [-63.65, -66.3])
      lathe(
        g,
        rafter,
        x,
        -0.52,
        z,
        [
          [0.13, 0],
          [0.13, 1.75],
          [0.15, 1.79],
        ],
        12,
      );
    if (i % 3 === 0) {
      lathe(
        g,
        rafter,
        x,
        0.82,
        -65.7,
        [
          [0.11, 0],
          [0.09, 3.95],
        ],
        12,
      );
      if (i < 12) {
        const line = [];
        for (let j = 0; j <= 8; j++) {
          const f = j / 8,
            x1 = x + 9.6 * f,
            h = 4.64 - 2.8 * f * (1 - f);
          line.push([x1, h, -65.7]);
          if (j % 2) {
            wire(
              g,
              rafter,
              [
                [x1, h, -65.7],
                [x1, h - 0.2, -65.7],
              ],
              0.014,
            );
            quayLantern(g, x1, h - 0.45, -65.7, pearl);
          }
        }
        wire(g, rafter, line, 0.021);
      }
    }
  }
  for (const x of [-14, -3.5, 8, 16]) {
    const w = x === 16 ? 3.5 : 5.6;
    box(g, 0xdaad83, x, 2.07, -69, w, 3.3, 4.3);
    box(g, 0x715953, x, 0.99, -66.8, w + 0.05, 0.35, 0.12);
    for (const side of [-1, 1]) {
      const col = x + side * (w / 2 - 0.13);
      box(g, rafter, col, 2.26, -66.78, 0.156, 2.9, 0.2);
      box(g, rafter, col, 3.56, -66.5, 0.2, 0.22, 0.78);
    }
    for (let i = -1; i <= 1; i++) {
      box(g, 0x593e3e, x + i * w * 0.28, 2.05, -66.82, 0.89, 1.43, 0.1);
      box(g, pearl, x + i * w * 0.28, 2.12, -66.76, 0.74, 0.99, 0.06);
      if (i === 0) {
        box(g, rafter, x, 1.38, -66.74, 0.9, 0.59, 0.09);
        for (const sign of [-1, 1])
          box(g, 0xd3ac71, x + sign * 0.084, 1.52, -66.67, 0.038, 0.1, 0.056);
      }
      for (const y of [1.84, 2.38])
        box(g, rafter, x + i * w * 0.28, y, -66.7, 0.79, 0.04, 0.05);
      for (const k of [-0.22, 0, 0.22])
        box(g, rafter, x + i * w * 0.28 + k, 2.12, -66.71, 0.031, 1.03, 0.04);
    }
    for (const side of [-1, 1]) {
      const roof = box(
        g,
        0x4e6666,
        x,
        4.03,
        -69 + side * 1.3,
        w + 1.0,
        0.19,
        2.85,
      );
      roof.rotation.x = side * 0.34;
      for (let j = 0; j < Math.ceil((w + 0.68) / 0.27); j++) {
        const xx = x - (w + 0.68) / 2 + j * 0.27;
        wire(
          g,
          0x607e77,
          [
            [xx, 4.59, -69],
            [xx, 4.24, -69 + side * 0.91],
            [xx, 3.91, -69 + side * 1.85],
            [xx, 3.69, -69 + side * 2.6],
          ],
          0.047,
        );
      }
      wire(
        g,
        0x56716d,
        [
          [-w * 0.5 + x - 0.52, 4.01, -69 + side * 2.65],
          [x - w * 0.4, 3.68, -69 + side * 2.65],
          [x, 3.59, -69 + side * 2.65],
          [x + w * 0.4, 3.68, -69 + side * 2.65],
          [x + w * 0.5 + 0.52, 4.01, -69 + side * 2.65],
        ],
        0.105,
      );
    }
  }
  scene.add(bake(g));
}
export function makeFestivalHarbor() {
  const coast = makeCoastalBay(evening, () => "dusk");
  waterfront(coast.scene);
  return coast;
}
// A small traveling patch of reflected light on the water under each lantern.
export function lanternReflection(width, length) {
  const mat = new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(0xf7b363) }, time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader:
      "varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 p;uniform vec3 tint;uniform float time;void main(){
   float u=p.x+.09*sin(p.y*16.+time*.7);float shape=exp(-u*u*5.-p.y*p.y*3.)*(1.-smoothstep(.68,1.,abs(p.y)))*(1.-smoothstep(.74,1.,abs(p.x)));
   float ripple=.45+.55*pow(.5+.5*sin(p.y*49.+u*3.+time*1.3),3.);
   gl_FragColor=vec4(tint,.51*shape*ripple);
   #include <colorspace_fragment>
  }`,
  });
  const m = new T.Mesh(new T.PlaneGeometry(width, length), mat);
  m.rotation.x = -Math.PI / 2;
  return m;
}
