import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring } from "./craft.js";
import { starterGlass, renderGlass } from "./mirror-glass.js";
import { glassOnDisplay, listenGlass } from "./mirror-gallery.js";
export const mirrorBench = [4.15, 1.56];
const brass = finish(0xc9a260, 0.55, 0.3),
  patina = finish(0x3f7970, 0.34, 0.43),
  wood = 0xa87d57,
  ivory = 0xf1dcb2;
function iris(g, r, z, mat) {
  const m = ring(g, mat, 0, 0, z, r, 0.022);
  return m;
}
function drum(g, color, r, len, z) {
  const pipe = piece(g, new T.CylinderGeometry(r, r, len, 48), color, 0, 0, z);
  pipe.rotation.x = Math.PI / 2;
  return pipe;
}
function canvasMount(radius, size) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const face = new T.Mesh(
    new T.CircleGeometry(radius, 96),
    new T.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  function paint(glass) {
    renderGlass(canvas, glass);
    texture.needsUpdate = true;
  }
  return { canvas, face, paint };
}
// Project rays from the exhibit lamp through the actual glass disk onto the
// stone floor. A plane intersection in the shader keeps oblique motifs in register.
function floorLight(root, easel, display) {
  const center = new T.Vector3(0, 0, 0.065)
    .applyQuaternion(easel.quaternion)
    .add(easel.position);
  const right = new T.Vector3(1, 0, 0).applyQuaternion(easel.quaternion),
    normal = new T.Vector3(0, 0, 1).applyQuaternion(easel.quaternion);
  const source = center.clone().add(new T.Vector3(0.34, 1.94, -1.36));
  const corners = [],
    radius = 0.654;
  for (const [u, v] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const d = center.clone().addScaledVector(right, u * radius);
    d.y += v * radius;
    d.sub(source);
    corners.push(
      ...source
        .clone()
        .addScaledVector(d, (0.016 - source.y) / d.y)
        .toArray(),
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(corners, 3));
  geo.setIndex([0, 1, 2, 2, 1, 3]);
  const mat = new T.ShaderMaterial({
    uniforms: {
      pattern: { value: display.face.material.map },
      lamp: { value: source },
      center: { value: center },
      axis: { value: right },
      n: { value: normal },
    },
    vertexShader:
      "varying vec3 floorPt;void main(){floorPt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform sampler2D pattern;uniform vec3 lamp,center,axis,n;varying vec3 floorPt;
    void main(){vec3 ray=floorPt-lamp;float t=dot(n,center-lamp)/dot(n,ray);vec3 d=lamp+t*ray-center;
     vec2 uv=vec2(dot(axis,d),d.y)/1.308+.5;float radius=length((uv-.5)*2.);
     if(radius>.98)discard;vec3 rgb=texture2D(pattern,uv).rgb;
     float chroma=max(rgb.r,max(rgb.g,rgb.b))-min(rgb.r,min(rgb.g,rgb.b));
     vec3 glow=mix(vec3(1.,.97,.70),rgb*1.36,smoothstep(.1,.52,chroma));
     gl_FragColor=vec4(glow,(.22+.57*chroma)*(1.-smoothstep(.85,.98,radius)));
     #include <colorspace_fragment>
    }`,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const light = new T.Mesh(geo, mat);
  light.name = "万花窗投在石地上的彩光";
  root.add(light);
  const ray = center.clone().sub(source);
  const focus = source.clone().addScaledVector(ray, (0.016 - source.y) / ray.y);
  return { light, focus };
}
export function makeMirrorExhibit(parent) {
  const root = new T.Group();
  root.name = "万花筒展台";
  root.position.set(mirrorBench[0], 0, mirrorBench[1]);
  parent.add(root);
  const bench = new T.Group();
  box(bench, wood, 0, 0.83, 0, 2.43, 0.16, 1.29);
  box(bench, ivory, 0, 0.924, 0, 2.42, 0.032, 1.28);
  for (const x of [-1.07, 1.07])
    for (const z of [-0.49, 0.49])
      lathe(
        bench,
        patina,
        x,
        0,
        z,
        [
          [0.1, 0],
          [0.11, 0.09],
          [0.057, 0.16],
          [0.059, 0.55],
          [0.093, 0.68],
          [0.097, 0.79],
        ],
        14,
      );
  for (const z of [-0.47, 0.4]) {
    box(bench, brass, -0.32, 1.08, z, 0.18, 0.31, 0.11);
    const fork = ring(bench, patina, -0.32, 1.57, z, 0.426, 0.053);
    fork.scale.y = 1.03;
    box(bench, patina, -0.32, 1.17, z, 0.51, 0.13, 0.13);
  }
  const barrel = new T.Group(),
    rotor = new T.Group();
  drum(barrel, patina, 0.4, 1.39, 0);
  for (const z of [-0.7, -0.56, 0.15, 0.62, 0.72])
    drum(barrel, brass, 0.414, 0.048, z);
  drum(barrel, 0x604735, 0.416, 0.19, 0.41);
  drum(barrel, 0x686353, 0.432, 0.082, 0.727);
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI * 2) / 28;
    const ridge = box(
      rotor,
      brass,
      Math.cos(a) * 0.422,
      Math.sin(a) * 0.422,
      0.4,
      0.021,
      0.02,
      0.18,
    );
    ridge.rotation.z = a;
  }
  for (const [r, z] of [
    [0.402, 0.768],
    [0.366, 0.772],
    [0.329, 0.773],
  ])
    iris(barrel, r, z, brass);
  const optic = canvasMount(0.337, 640);
  optic.face.position.z = 0.776;
  barrel.position.set(-0.32, 1.57, 0);
  const shell = bake(barrel),
    ridges = bake(rotor);
  barrel.clear();
  rotor.clear();
  rotor.add(ridges);
  barrel.add(shell, rotor, optic.face);
  root.add(barrel);
  for (let i = 0; i < 3; i++) {
    const x = 0.38 + i * 0.27;
    lathe(
      bench,
      0x9c7956,
      x,
      0.95,
      0.3,
      [
        [0.102, 0],
        [0.104, 0.045],
        [0.11, 0.064],
        [0.104, 0.083],
      ],
      14,
    );
    const gem = piece(
      bench,
      i === 1
        ? new T.OctahedronGeometry(0.112)
        : new T.IcosahedronGeometry(0.097),
      [0xc87c67, 0x8cbfc0, 0xe4bd63][i],
      x,
      1.12,
      0.3,
    );
    gem.rotation.set(0.2, i, 0.18);
  }
  const easel = new T.Group(),
    frame = new T.Group();
  box(frame, patina, 0, -0.54, 0, 0.11, 0.81, 0.12);
  box(frame, wood, 0, -0.94, 0, 1.0, 0.1, 0.61);
  drum(frame, patina, 0.713, 0.094, 0);
  iris(frame, 0.702, 0.055, brass);
  iris(frame, 0.675, 0.059, brass);
  const display = canvasMount(0.654, 640);
  display.face.position.z = 0.065;
  const base = bake(bench);
  root.add(base);
  // The disk sits in front of its own easel and has a dedicated sightline.
  const rim = bake(frame);
  easel.add(rim, display.face);
  easel.position.set(0.7, 1.91, -0.39);
  easel.rotation.y = -0.12;
  root.add(easel);
  const projection = floorLight(root, easel, display);
  const starter = starterGlass();
  optic.paint(starter);
  let displayed = null;
  function onDisplay() {
    displayed = glassOnDisplay();
    display.paint(displayed?.glass ?? starter);
    projection.light.visible = !!displayed;
  }
  onDisplay();
  listenGlass(onDisplay);
  return {
    root,
    rotor,
    optic,
    easel,
    display,
    get displayed() {
      return displayed;
    },
    lensWorld(out) {
      return optic.face.getWorldPosition(out);
    },
    floorWorld(out) {
      return root.localToWorld(out.copy(projection.focus));
    },
    displayWorld(out) {
      return display.face.getWorldPosition(out);
    },
  };
}
