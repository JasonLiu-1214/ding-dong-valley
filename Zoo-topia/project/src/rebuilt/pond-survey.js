import * as T from "three";
import { bake, finish, oval, wire } from "./craft.js";
import { seeded } from "./sculpt.js";
import { habitats } from "./pond-hatch.js";

function fin(g, mat, points) {
  const p = new T.Shape();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  const mesh = new T.Mesh(new T.ShapeGeometry(p), mat);
  g.add(mesh);
  return mesh;
}
const dark = finish(0x242f35, 0, 0.47),
  pearl = finish(0xfff2c5, 0, 0.24);
const fins = (color) =>
  new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: 0.51 });

function goldfish() {
  const g = new T.Group(),
    body = new T.Group();
  g.add(body);
  const saffron = finish(0xe68035, 0.05, 0.33),
    apricot = finish(0xf7b85a, 0, 0.53),
    silk = fins(0xe9974f);
  oval(body, saffron, 0, 0, 0, 0.58, 0.31, 0.21);
  oval(body, apricot, 0.39, -0.035, 0.005, 0.245, 0.24, 0.19);
  for (const side of [-1, 1]) {
    oval(body, pearl, 0.43, 0.075, side * 0.15, 0.083, 0.087, 0.065);
    oval(body, dark, 0.46, 0.08, side * 0.205, 0.047, 0.048, 0.021);
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 4; i++)
        oval(
          body,
          apricot,
          -0.24 + i * 0.105 + 0.03 * row,
          -0.08 + row * 0.12,
          side * (0.185 + 0.012 * Math.sin(i)),
          0.052,
          0.04,
          0.018,
        );
    const flipper = fin(body, silk, [
      [0.17, -0.04],
      [-0.06, -0.23],
      [-0.17, -0.18],
      [-0.04, -0.04],
    ]);
    flipper.position.z = side * 0.17;
    flipper.rotation.x = side * 0.63;
  }
  fin(body, silk, [
    [-0.32, 0.19],
    [-0.29, 0.44],
    [-0.16, 0.37],
    [0.01, 0.42],
    [0.17, 0.26],
    [0.25, 0.2],
  ]);
  const tail = new T.Group();
  tail.position.x = -0.47;
  g.add(tail);
  fin(tail, silk, [
    [0.04, 0.085],
    [-0.37, 0.34],
    [-0.47, 0.31],
    [-0.4, 0.08],
    [-0.29, -0.02],
    [-0.43, -0.25],
    [-0.35, -0.29],
    [0.04, -0.06],
  ]);
  g.remove(body);
  g.add(bake(body));
  return { g, tail };
}

function shrimp() {
  const g = new T.Group(),
    h = new T.Group(),
    prawn = finish(0xd88b70, 0.05, 0.38),
    band = finish(0xe8aa81),
    shell = finish(0xe1a484);
  oval(h, shell, 0.23, 0.06, 0, 0.32, 0.19, 0.17);
  for (let i = 0; i < 6; i++) {
    const t = i / 5,
      x = -0.04 - i * 0.11,
      y = 0.11 - 0.29 * t * t;
    const segment = oval(
      h,
      i % 2 ? prawn : band,
      x,
      y,
      0,
      0.136 - i * 0.009,
      0.162 - i * 0.011,
      0.15 - i * 0.01,
    );
    segment.rotation.z = t * 0.57;
  }
  for (const side of [-1, 1]) {
    oval(h, prawn, -0.67, -0.2, side * 0.073, 0.16, 0.04, 0.09).rotation.z =
      0.25;
    wire(
      h,
      band,
      [
        [0.38, 0.14, side * 0.07],
        [0.51, 0.28, side * 0.11],
      ],
      0.022,
    );
    oval(h, dark, 0.53, 0.29, side * 0.115, 0.052, 0.052, 0.044);
    wire(
      h,
      band,
      [
        [0.48, 0.1, side * 0.07],
        [0.73, 0.32, side * 0.17],
        [1.02, 0.43, side * 0.22],
        [1.26, 0.34, side * 0.31],
      ],
      0.013,
    );
    for (let i = 0; i < 4; i++)
      wire(
        h,
        band,
        [
          [0.27 - i * 0.13, -0.04, side * 0.1],
          [0.31 - i * 0.12, -0.24, side * 0.2],
          [0.45 - i * 0.11, -0.3, side * 0.25],
        ],
        0.014,
      );
  }
  g.add(bake(h));
  return { g };
}

function turtle() {
  const g = new T.Group(),
    olive = finish(0x87aa60, 0, 0.58),
    shell = finish(0x527653, 0, 0.68),
    tile = finish(0x7f995c);
  oval(g, 0xe1c08b, 0, 0.02, 0, 0.58, 0.14, 0.39);
  oval(g, shell, -0.03, 0.14, 0, 0.6, 0.33, 0.4);
  for (const [x, z, rx, rz] of [
    [0, 0, 0.18, 0.16],
    [-0.32, 0, 0.135, 0.14],
    [0.28, 0, 0.135, 0.14],
    [0.02, 0.23, 0.16, 0.093],
    [0.02, -0.23, 0.16, 0.093],
    [-0.27, 0.2, 0.13, 0.08],
    [-0.27, -0.2, 0.13, 0.08],
  ]) {
    const y =
      0.14 +
      0.33 *
        Math.sqrt(Math.max(0.05, 1 - ((x + 0.03) / 0.6) ** 2 - (z / 0.4) ** 2));
    oval(g, tile, x, y - 0.025, z, rx, 0.037, rz);
  }
  oval(g, olive, 0.65, 0.12, 0, 0.245, 0.154, 0.167);
  const feet = [];
  for (const side of [-1, 1]) {
    oval(g, pearl, 0.74, 0.164, side * 0.134, 0.039, 0.043, 0.024);
    oval(g, dark, 0.754, 0.167, side * 0.152, 0.024, 0.029, 0.014);
    for (const x of [-0.36, 0.32]) {
      const limb = new T.Group();
      limb.position.set(x, 0.015, side * 0.24);
      g.add(limb);
      oval(limb, olive, 0.06, -0.03, side * 0.11, 0.17, 0.068, 0.17);
      for (let j = -1; j <= 1; j++)
        oval(
          limb,
          0xc9ba81,
          0.17,
          -0.05,
          side * 0.13 + j * 0.049,
          0.042,
          0.021,
          0.029,
        );
      feet.push(limb);
    }
  }
  oval(g, olive, -0.62, 0.05, 0, 0.19, 0.067, 0.065);
  return { g, feet };
}

function plants(scene, rng) {
  const positions = [],
    indices = [],
    colors = [];
  const palette = [0x367a69, 0x4c9680, 0x6f9d76, 0x71a788];
  const c = new T.Color();
  for (let i = 0; i < 205; i++) {
    const x = (rng() - 0.5) * 34,
      z = -3 - rng() * 13;
    if (z > -7 && habitats.some((h) => Math.abs(x - h.x) < 1.65)) continue;
    const height = 0.4 + rng() * 2.35,
      w = 0.08 + rng() * 0.14,
      dir = (rng() - 0.5) * 0.86,
      twist = rng() * 6.28;
    c.setHex(palette[i % 4]);
    const start = positions.length / 3;
    for (let j = 0; j <= 9; j++) {
      const t = j / 9,
        mid = x + dir * t + Math.sin(t * 4.2 + twist) * t * 0.24;
      const width = w * (1 - t * 0.93) * (0.67 + 0.33 * Math.sin(Math.PI * t));
      for (const sign of [-1, 1]) {
        positions.push(
          mid + sign * width,
          height * t,
          z + Math.sin(t * 2.6 + twist) * 0.26 * t + sign * width * 0.32,
        );
        colors.push(c.r * (0.74 + 0.26 * t), c.g * (0.74 + 0.26 * t), c.b);
      }
      if (j < 9) {
        const a = start + j * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.83,
  });
  scene.add(new T.Mesh(geo, mat));
}

export function makePondSurvey() {
  const scene = new T.Scene(),
    rng = seeded(1389);
  scene.background = new T.Color(0x5bada6);
  scene.fog = new T.FogExp2(0x5aa4a4, 0.058);
  scene.add(new T.HemisphereLight(0xe3fff2, 0x92976d, 2.1));
  const sunlight = new T.DirectionalLight(0xffedc8, 2.55);
  sunlight.position.set(-6, 12, 4);
  scene.add(sunlight);
  const uniform = { value: 0 };
  // Backlight through the rippled surface, drawn behind the reeds in one pass.
  const waterColumn = new T.Mesh(
    new T.PlaneGeometry(60, 20),
    new T.ShaderMaterial({
      uniforms: { pondTime: uniform },
      vertexShader: `varying vec2 p;
        void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float pondTime;varying vec2 p;
        void main(){
          float h=smoothstep(-9.,5.,p.y);
          float r=p.x*.85-p.y*.38+.12*sin(p.y*.67+pondTime*.19);
          float beams=pow(.5+.5*cos(r+.7*sin(1.73*r+pondTime*.13)),8.);
          vec3 col=mix(vec3(.077,.29,.28),vec3(.28,.61,.51),h);
          gl_FragColor=vec4(col+beams*vec3(.035,.058,.042),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  );
  waterColumn.position.set(0,8,-15);
  scene.add(waterColumn);
  const bottom = new T.MeshStandardMaterial({
    color: 0xcbb788,
    roughness: 0.89,
  });
  bottom.onBeforeCompile = (shader) => {
    shader.uniforms.pondTime = uniform;
    shader.vertexShader =
      "varying vec2 sandUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsandUV=position.xy;",
      );
    shader.fragmentShader =
      "varying vec2 sandUV;uniform float pondTime;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec2 p=sandUV*.94;
      float waves=sin(p.x*1.48+p.y*.72+sin(p.y*1.65+pondTime*.40))+cos(p.y*1.28-p.x*.43+sin(p.x*1.25-pondTime*.32));
      diffuseColor.rgb*=.89+.14*sin(p.y*6.+.48*sin(p.x*.95))+.25*exp(-18.*waves*waves);`,
      );
  };
  const sand = new T.Mesh(new T.PlaneGeometry(52, 48), bottom);
  sand.rotation.x = -Math.PI / 2;
  sand.position.z = -6;
  scene.add(sand);
  const stones = new T.Group(),
    stoneColors = [0x91a396, 0xb8ac8b, 0x919f91, 0xc2b795, 0x859b91];
  for (let i = 0; i < 112; i++) {
    const x = (rng() - 0.5) * 28,
      z = 2 - rng() * 18,
      size = 0.09 + Math.pow(rng(), 2) * 0.7;
    if (
      z > -8 &&
      z < -3 &&
      habitats.some((h) => Math.abs(x - h.x) < 1.25) &&
      size > 0.3
    )
      continue;
    oval(
      stones,
      stoneColors[i % 5],
      x,
      0.1 * size,
      z,
      size,
      0.45 * size,
      0.72 * size,
    ).rotation.y = rng() * Math.PI;
  }
  for (const [x, y, z, size] of [
    [-1.2, 0.23, -7, 0.9],
    [1.4, 0.16, -6, 0.51],
    [-0.3, 0.12, -6.3, 0.3],
  ])
    oval(stones, 0x766b54, x, y, z, size, 0.44 * size, 0.5 * size);
  wire(
    stones,
    0x826d55,
    [
      [-1.7, 0.13, -6.2],
      [-0.86, 0.18, -6.38],
      [0.15, 0.36, -6.6],
      [1.55, 0.69, -6.8],
    ],
    0.15,
  );
  wire(
    stones,
    0x8c795d,
    [
      [0.31, 0.39, -6.6],
      [0.64, 0.67, -6.55],
      [0.78, 0.83, -6.44],
    ],
    0.07,
  );
  scene.add(bake(stones));
  plants(scene, rng);
  const school = Array.from({ length: 4 }, () => goldfish()),
    prawn = shrimp(),
    terrapin = turtle();
  school.forEach((f) => scene.add(f.g));
  scene.add(prawn.g, terrapin.g);
  const dust = new Float32Array(165 * 3);
  for (let i = 0; i < 165; i++) {
    dust[i * 3] = (rng() - 0.5) * 30;
    dust[i * 3 + 1] = 0.4 + rng() * 6;
    dust[i * 3 + 2] = 2 - rng() * 15;
  }
  const particles = new T.BufferGeometry();
  particles.setAttribute("position", new T.BufferAttribute(dust, 3));
  const silt = new T.Points(
    particles,
    new T.PointsMaterial({
      size: 0.022,
      color: 0xc9e9c6,
      transparent: true,
      opacity: 0.51,
      depthWrite: false,
    }),
  );
  scene.add(silt);
  let index = 0,
    elapsed = 0,
    t = 0;
  const focus = new T.Vector3();
  function select(i) {
    index = i;
    elapsed = 0;
  }
  function update(dt) {
    t += dt;
    elapsed += dt;
    uniform.value = t;
    silt.position.y = Math.sin(t * 0.17) * 0.13;
    school.forEach(({ g, tail }, i) => {
      const a = t * 0.51 + i * 0.73;
      g.position.set(
        -6 + Math.sin(a) * 0.48 + (i % 2 ? -0.54 : 0.3),
        1.13 + i * 0.21 + Math.sin(a * 1.8) * 0.13,
        -5.8 - i * 0.28,
      );
      g.rotation.y = Math.sin(a) * 0.43 + (i === 2 ? Math.PI : 0);
      g.scale.setScalar(i === 0 ? 0.92 : 0.62);
      tail.rotation.y = 0.43 * Math.sin(t * 5.2 + i);
    });
    prawn.g.position.set(
      Math.sin(t * 0.36) * 0.2,
      0.6 + Math.sin(t * 1.4) * 0.04,
      -5.7,
    );
    prawn.g.rotation.y = -0.24 + Math.sin(t * 0.43) * 0.15;
    terrapin.g.position.set(
      6 + Math.sin(t * 0.41) * 0.37,
      0.89 + Math.cos(t * 0.67) * 0.11,
      -5.9,
    );
    terrapin.g.rotation.y = -0.62 + Math.sin(t * 0.58) * 0.23;
    terrapin.feet.forEach(
      (leg, i) =>
        (leg.rotation.y = Math.sin(t * 2.7 + i * Math.PI * 0.67) * 0.42),
    );
  }
  const subjects = () =>
    index === 0 ? school.map((f) => f.g) : [index === 1 ? prawn.g : terrapin.g];
  function camera(pos, aim, aspect) {
    focus.set(
      habitats[index].x + (index === 0 ? 0 : 0.12),
      index === 0 ? 1.46 : index === 1 ? 0.7 : 0.99,
      -5.9,
    );
    aim.copy(focus);
    const distance = (index === 0 ? 3.65 : 2.95) * Math.max(1, 1.18 / aspect);
    pos.copy(focus);
    pos.z += distance;
    pos.x += distance * 0.13;
    pos.y += distance * 0.22;
  }
  update(0);
  return {
    scene,
    select,
    update,
    camera,
    hit(ray) {
      return (
        elapsed > 0.42 && ray.intersectObjects(subjects(), true).length > 0
      );
    },
    get ready() {
      return elapsed > 0.42;
    },
    get habitat() {
      return habitats[index];
    },
    get index() {
      return index;
    },
  };
}
