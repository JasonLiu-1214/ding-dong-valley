import * as T from "three";
import { seeded } from "./sculpt.js";
import { gardenTexture } from "./garden-terrain.js";
export const islands = [
  [-166, -95, 50, 29, 29],
  [-116, -161, 49, 33, 37],
  [-49, -183, 61, 29, 42],
  [28, -191, 54, 34, 39],
  [107, -169, 59, 37, 42],
  [169, -111, 42, 25, 27],
  [-69, 11, 16, 12, 6],
  [63, 18, 17, 16, 9],
  [-37, 47, 16, 9, 7],
].map(([x, z, rx, rz, h], i) => ({
  x,
  z,
  rx,
  rz,
  h,
  phase: seeded(74 + i)() * 7.5,
}));
function edge(a, phase) {
  return 1 + 0.075 * Math.sin(a * 4 + phase) + 0.048 * Math.cos(a * 7 + phase);
}
export function shorePoint(island, r, a) {
  const { x, z, rx, rz, phase } = island,
    k = r * edge(a, phase);
  return [x + Math.cos(a) * rx * k, z + Math.sin(a) * rz * k];
}
export function shoreHeight(island, x, z) {
  const { rx, rz, h, phase } = island,
    px = x - island.x,
    pz = z - island.z,
    r =
      Math.hypot(px / rx, pz / rz) / edge(Math.atan2(pz / rz, px / rx), phase);
  return (
    (1 - r ** 1.85) *
      h *
      (0.52 +
        0.28 * Math.sin((px / rx) * 3 + phase) +
        0.31 * Math.cos((pz / rz) * 2.5)) +
    Math.min(1, 5 * r) *
      (1 - r) *
      h *
      0.08 *
      Math.sin(2.7 + px * 0.48 + pz * 0.4) -
    0.4
  );
}
export const lighthouseGround = shoreHeight(islands[6], -67, 10);
export function shoreMaterial(winter) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    side: T.DoubleSide,
  });
  const stone = { value: gardenTexture("crag") },
    meadow = { value: gardenTexture("meadow-floor") };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      coastalSnow: winter,
      shoreStone: stone,
      shoreGrass: meadow,
    });
    s.vertexShader =
      "varying vec3 shoreAt; varying vec3 shoreNormal;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n shoreAt=position;shoreNormal=normal;",
      );
    s.fragmentShader =
      "varying vec3 shoreAt; varying vec3 shoreNormal; uniform sampler2D shoreStone,shoreGrass; uniform float coastalSnow;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 n=normalize(shoreNormal); vec2 uv=shoreAt.xz*.27+n.xz*shoreAt.y*.21;
        float detail=dot(texture2D(shoreStone,uv).rgb,vec3(.28,.53,.19));
        float grassDetail=dot(texture2D(shoreGrass,shoreAt.xz*.21).rgb,vec3(.22,.69,.09));
        float meadow=smoothstep(.55,.90,n.y)*smoothstep(.36,2.55,shoreAt.y+.43*sin(shoreAt.x*.9));
        vec3 rock=diffuseColor.rgb*(.76+.58*detail);
        vec3 ground=diffuseColor.rgb*vec3(.78,1.19,.68)*(.75+1.39*sqrt(grassDetail));
        vec3 dry=mix(rock,ground,meadow);
        vec3 wet=rock*vec3(.66,.74,.77);
        dry=mix(wet,dry,smoothstep(.02,.51,shoreAt.y+detail*.16));
        float cap=smoothstep(.38,.9,n.y)*smoothstep(.14,.95,shoreAt.y+detail*.43);
        diffuseColor.rgb=mix(dry,vec3(.78,.84,.86)*(.92+.09*detail),coastalSnow*cap*.94);`,
      );
  };
  return mat;
}
