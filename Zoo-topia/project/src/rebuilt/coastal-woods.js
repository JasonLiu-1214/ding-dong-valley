import * as T from "three";
import { twigSprays, coniferSprays } from "./garden-flora.js";
import { gardenTexture } from "./garden-terrain.js";
import { seeded } from "./sculpt.js";

const colors = {
  green: [0x6f925e, 0x809b6c, 0x99a86f],
  autumn: [0xb85533, 0xd98346, 0xd5ac54],
  snow: [0xd4ded4, 0xc4d3c4, 0xe4e4d5],
  spring: [0xadbd86, 0xc5bb9c, 0xb8bb83],
  rain: [0x5c8066, 0x759174, 0x8c9969],
};

export function makeCoastalWoods(islands) {
  const rng = seeded(51027),
    group = new T.Group(),
    pencil = new T.Object3D(),
    branches = [],leafOrigins=[],
    pines = [],
    detailedPines = [],
    sprigs = [[], [], []],
    limbs = [],
    snowLimbs = [],
    rock = [],
    crowns = [[], [], []],
    pineCone = new T.ConeGeometry(1, 1, 11),
    twig = new T.CylinderGeometry(0.64, 1, 1, 8);
  const crown = new T.IcosahedronGeometry(1, 1),
    boulder = new T.IcosahedronGeometry(1, 0);
  const p = crown.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      s =
        1 +
        0.083 * Math.sin(6 * x + 5 * y + 3 * z) +
        0.055 * Math.sin(9 * z - 4 * x);
    p.setXYZ(i, x * s, y * s, z * s);
  }
  crown.computeVertexNormals();
  const paint = (hex) =>
      new T.MeshStandardMaterial({ color: hex, roughness: 0.93 }),
    pinePaint = paint(0x486e60),
    canopy = colors.green.map(paint),
    leafMaps = colors.green.map(paint),
    pineNeedles = paint(0x63836b),
    branchPaint = paint(0x806e5f),
    frost = paint(0xcddbd9),
    season = { value: 0 };
  for (const m of [...canopy, ...leafMaps, pineNeedles]) {
    const cut = leafMaps.includes(m);
    m.map = gardenTexture(cut ? "leaf-spray" : "leaf-dapple");
    m.side = T.DoubleSide;
    if (cut) m.alphaTest = 0.34;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.shoreFrost = season;
      shader.vertexShader =
        "varying float coastFacing;\n" +
        shader.vertexShader.replace(
          "#include <defaultnormal_vertex>",
          "#include <defaultnormal_vertex>\ncoastFacing=inverseTransformDirection(transformedNormal,viewMatrix).y;",
        );
      shader.fragmentShader =
        "uniform float shoreFrost;varying float coastFacing;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
        vec4 leaves=texture2D(map,vMapUv);
        float flecks=dot(leaves.rgb,vec3(.22,.66,.12));
        diffuseColor.rgb*=.51+.89*sqrt(flecks);diffuseColor.a*=leaves.a;
        float ice=smoothstep(.18,.81,coastFacing+.27*(flecks-.4));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.81,.80),ice*shoreFrost*.91);`,
        );
    };
  }
  pineNeedles.vertexColors = true;
  const end = new T.Vector3(),
    from = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  function limb(list, x, y, z, dx, dy, dz, r) {
    from.set(x, y, z);
    end.set(dx, dy, dz);
    pencil.position.copy(from).addScaledVector(end, 0.5);
    pencil.scale.set(r, end.length(), r);
    pencil.quaternion.setFromUnitVectors(up, end.normalize());
    pencil.updateMatrix();
    list.push(pencil.matrix.clone());
  }
  function pose(list, x, y, z, sx, sy, sz, spin = 0, tilt = 0) {
    pencil.position.set(x, y, z);
    pencil.scale.set(sx, sy, sz);
    pencil.rotation.set(0, spin, tilt, "YXZ");
    pencil.updateMatrix();
    list.push(pencil.matrix.clone());
  }
  function batch(shape, mat, poses, name) {
    const m = new T.InstancedMesh(shape, mat, poses.length);
    if (name) m.name = name;
    poses.forEach((matrix, i) => m.setMatrixAt(i, matrix));
    m.computeBoundingSphere();
    group.add(m);
  }
  islands.forEach((land, index) => {
    const geo = land.geometry.attributes.position,
      normal = land.geometry.attributes.normal,
      small = index >= 6;
    const used = [];
    for (
      let attempt = 0, accepted = 0;
      attempt < 450 && accepted < (small ? 48 : 39);
      attempt++
    ) {
      const v = Math.floor(rng() * (geo.count - 63)) + 63,
        x = geo.getX(v),
        z = geo.getZ(v),
        y = geo.getY(v);
      if (y < 0.38 || y > (small ? 8 : 18) || normal.getY(v) < 0.55) continue;
      if (
        small &&
        ((Math.abs(x + 67) < 2.0 && Math.abs(z - 10) < 2.0) ||
          (Math.abs(z - 44) < 2.2 && x < -28 && x > -41))
      )
        continue;
      if (
        used.some(
          (pt) => (pt[0] - x) ** 2 + (pt[1] - z) ** 2 < (small ? 1.75 : 7),
        )
      )
        continue;
      used.push([x, z]);
      accepted++;
      if (attempt % 6 === 0) {
        pose(
          rock,
          x,
          y - 0.12,
          z,
          0.49 + rng(),
          0.35 + rng() * 0.55,
          0.74 + rng() * 0.72,
          rng() * 5,
          0.17,
        );
        continue;
      }
      const h = (small ? 1.7 : 2.5) + rng() * (small ? 2.45 : 3.05),
        spin = rng() * Math.PI * 2;
      pose(branches, x, y + h * 0.23, z, h * 0.055, h * 0.62, h * 0.049, spin);
      if ((accepted + index) % 3 === 0) {
        if (small) {
          pose(detailedPines, x, y - 0.17 * h, z, h, h * 1.25, h, spin);
          continue;
        }
        for (let j = 0; j < 3; j++) {
          const r = h * (0.29 - 0.065 * j);
          pose(
            pines,
            x,
            y + h * (0.44 + 0.22 * j),
            z,
            r,
            h * (0.57 - 0.08 * j),
            r,
            spin + j,
          );
        }
      } else {
        const k = (index + accepted) % 3,
          shade = crowns[k];
        const r = h * 0.285;
        if(small && y<3.1)leafOrigins.push({index,x,y:y+h*.79,z});
        for (let j = 0; j < 4; j++) {
          const a = spin + j * 2.095,
            off = j < 3 ? r * 0.55 : 0;
          const dx = Math.cos(a) * off,
            dz = Math.sin(a) * off;
          if (small)
            pose(
              sprigs[k],
              x + dx,
              y + h * (j < 3 ? 0.68 : 0.84),
              z + dz,
              r * 1.19,
              r * 1.31,
              r * 1.15,
              a,
            );
          if (j < 3) {
            const x1 = Math.cos(a) * h * 0.14,
              z1 = Math.sin(a) * h * 0.14;
            limb(limbs, x, y + h * 0.36, z, x1, h * 0.25, z1, h * 0.031);
            if (small) {
              for (const sign of [-1, 1]) {
                const b = a + sign * 0.64,
                  tx = Math.cos(b) * h * 0.12,
                  tz = Math.sin(b) * h * 0.12;
                limb(
                  limbs,
                  x + x1,
                  y + h * 0.61,
                  z + z1,
                  tx,
                  h * 0.22,
                  tz,
                  h * 0.019,
                );
                limb(
                  limbs,
                  x + x1 + tx,
                  y + h * 0.83,
                  z + z1 + tz,
                  Math.cos(b + 0.36) * h * 0.081,
                  h * 0.11,
                  Math.sin(b + 0.36) * h * 0.081,
                  h * 0.009,
                );
                limb(
                  snowLimbs,
                  x + x1,
                  y + h * 0.61 + 0.012,
                  z + z1,
                  tx,
                  h * 0.22,
                  tz,
                  h * 0.02,
                );
              }
            }
          }
          pose(
            shade,
            x + Math.cos(a) * off,
            y + h * (j < 3 ? 0.64 : 0.83),
            z + Math.sin(a) * off,
            r * (j < 3 ? 0.86 : 0.73),
            r * (j < 3 ? 1.02 : 1.1),
            r * 0.87,
            a,
            (rng() - 0.5) * 0.36,
          );
        }
      }
    }
  });
  batch(twig, branchPaint, [...branches, ...limbs], "海岛树干与分枝");
  batch(twig, frost, snowLimbs, "近岸枝上积雪");
  batch(coniferSprays(), pineNeedles, detailedPines, "近岸松树枝层");
  const spray = twigSprays();
  leafMaps.forEach((m, i) => batch(spray, m, sprigs[i], "近岸枫梢"));
  frost.visible = false;
  batch(pineCone, pinePaint, pines);
  batch(boulder, paint(0x989489), rock);
  canopy.forEach((mat, i) => batch(crown, mat, crowns[i], "海岛阔叶树冠"));
  let last;
  function color(key) {
    const mode = colors[key] ? key : "green";
    if (mode === last) return;
    last = mode;
    for (const [i, m] of canopy.entries()) {
      m.color.setHex(colors[mode][i]);
      leafMaps[i].color.copy(m.color);
      m.visible = leafMaps[i].visible = mode !== "snow";
    }
    season.value = mode === "snow" ? 1 : 0;
    frost.visible = mode === "snow";
    pinePaint.color.setHex(mode === "snow" ? 0x95afa5 : 0x486e60);
  }
  return { group, color,leafOrigins };
}
