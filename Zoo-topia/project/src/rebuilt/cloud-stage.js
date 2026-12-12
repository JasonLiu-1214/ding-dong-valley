import * as T from "three";
import { seeded } from "./sculpt.js";
import { bake, box, lathe, oval, wire } from "./craft.js";
function cloudSheet() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 640;
  const ctx = cv.getContext("2d"),
    rng = seeded(4937);
  ctx.fillStyle = "#8eabc1";
  ctx.fillRect(0, 0, 640, 640);
  for (let i = 0; i < 210; i++) {
    const x = rng() * 640,
      y = rng() * 640,
      r = 15 + rng() * 65,
      t = Math.floor(215 + rng() * 38);
    for (let dy = -640; dy <= 640; dy += 640)
      for (let dx = -640; dx <= 640; dx += 640) {
        const px = x + dx,
          py = y + dy;
        if (px < -r || px > 640 + r || py < -r || py > 640 + r) continue;
        const g = ctx.createRadialGradient(
          px - r * 0.11,
          py - r * 0.08,
          0.2,
          px,
          py,
          r,
        );
        g.addColorStop(
          0,
          "rgba(" + t + "," + Math.min(255, t + 5) + ",250,.83)",
        );
        g.addColorStop(
          0.49,
          "rgba(" + t + "," + Math.min(255, t + 5) + ",245,.51)",
        );
        g.addColorStop(1, "rgba(217,231,242,0)");
        ctx.fillStyle = g;
        ctx.fillRect(px - r, py - r, r * 2, r * 2);
      }
  }
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(4, 4);
  map.anisotropy = 4;
  return map;
}
function balloon(color) {
  const g = new T.Group(),
    trim = 0xf1d4a8;
  const shell = new T.SphereGeometry(1, 24, 18),
    p = shell.attributes.position,
    c = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      l = T.MathUtils.lerp(0.57, 1.1, (y + 1) / 2);
    p.setXYZ(i, x * l, y * 1.2, z * l);
    const a = Math.atan2(x, z),
      col = new T.Color(Math.cos(a * 6) > 0.1 ? color : trim);
    c.push(col.r, col.g, col.b);
  }
  shell.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  shell.computeVertexNormals();
  const main = new T.Mesh(
    shell,
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  g.add(main);
  const rig = new T.Group();
  lathe(
    rig,
    0xbf9061,
    0,
    -1.29,
    0,
    [
      [0.23, 0],
      [0.25, 0.11],
      [0.31, 0.2],
    ],
    14,
  );
  for (const x of [-0.21, 0.21])
    for (const z of [-0.18, 0.18])
      wire(
        rig,
        0x9e8260,
        [
          [x, -1.24, z],
          [x * 0.9, -1.67, z * 0.89],
        ],
        0.014,
      );
  box(rig, 0xa57951, 0, -1.77, 0, 0.43, 0.25, 0.35);
  box(rig, trim, 0, -1.65, 0, 0.47, 0.051, 0.39);
  g.add(bake(rig));
  return g;
}
export function makeCloudStage(backdrop) {
  const scene = new T.Scene(),
    sky = backdrop(scene),
    rng = seeded(7413);
  const floor = new T.Mesh(
    new T.PlaneGeometry(320, 320),
    new T.ShaderMaterial({
      uniforms: { map: { value: cloudSheet() } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 tc;varying vec2 groundXZ;void main(){
      vec4 world=modelMatrix*vec4(position,1.);tc=uv*4.;groundXZ=world.xz;
      gl_Position=projectionMatrix*viewMatrix*world;}`,
      fragmentShader: `uniform sampler2D map;varying vec2 tc;varying vec2 groundXZ;void main(){
      vec3 cloud=texture2D(map,tc).rgb*vec3(.76,.86,.96);float a=1.-smoothstep(45.,140.,length(groundXZ));
      gl_FragColor=vec4(cloud,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
  floor.renderOrder = -30;
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -8;
  scene.add(floor);
  const pieces = [];
  for (let i = 0; i < 43; i++) {
    const a = rng() * Math.PI * 2,
      r = 12 + rng() * 27,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      y = -4 + rng() * 5;
    for (let j = 0; j < 4; j++)
      pieces.push([
        x + (rng() - 0.5) * 3.7,
        y + rng() * 0.8,
        z + (rng() - 0.5) * 2.5,
        1 + rng() * 1.7,
      ]);
  }
  const quad = new T.InstancedBufferGeometry(),
    base = new T.PlaneGeometry(2, 2);
  quad.index = base.index;
  quad.setAttribute("position", base.attributes.position);
  quad.setAttribute("uv", base.attributes.uv);
  quad.setAttribute(
    "puff",
    new T.InstancedBufferAttribute(new Float32Array(pieces.flat()), 4),
  );
  quad.instanceCount = pieces.length;
  const clusters = new T.Mesh(
    quad,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec4 puff;varying vec2 q;varying float seed;void main(){q=position.xy;seed=puff.x+puff.z;
      vec4 mv=viewMatrix*vec4(puff.xyz,1.);mv.xy+=position.xy*vec2(1.6,.91)*puff.w;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `varying vec2 q;varying float seed;
      void main(){
       float wave=.045*sin(8.*q.x+4.*q.y+seed)+.030*sin(13.*q.y-6.*q.x-seed);
       float r=length(q)+wave;float alpha=1.-smoothstep(.56,1.,r);if(alpha<.012)discard;
       float cap=sqrt(max(0.,1.-dot(q,q)));float sun=clamp(.53+.25*cap+.27*q.y-.16*q.x+wave,.0,1.);
       vec3 shade=mix(vec3(.44,.56,.68),vec3(.99,.97,.93),sun);
       gl_FragColor=vec4(shade,alpha*.91);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`,
    }),
  );
  clusters.frustumCulled = false;
  clusters.renderOrder = -20;
  scene.add(clusters);
  const balloons = [balloon(0xc87876), balloon(0x6faaa2)];
  balloons.forEach((b, i) => {
    b.position.set(i ? -10.1 : 11.25, i ? 5.1 : 4.3, i ? 4.8 : 2.5);
    b.scale.setScalar(i ? 0.66 : 0.89);
    scene.add(b);
  });
  return {
    scene,
    update(t) {
      sky(t);
      balloons.forEach((b, i) => {
        b.position.y = (i ? 5.1 : 4.3) + 0.23 * Math.sin(t * 0.36 + i);
        b.rotation.z = 0.035 * Math.sin(t * 0.43 + i);
      });
    },
  };
}
