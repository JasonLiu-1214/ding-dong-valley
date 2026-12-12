import { paint, palette } from "./landmark-craft.js";

// Separate pigments allow the library's rose limestone and celadon joinery to
// respond to the evening sun without tinting the rabbit castle or its room.
export const libraryPalette = {
  get ivory() {
    return paint("#efd0b5", "petal-stone", 2);
  },
  get rose() {
    return paint("#d39780", "sitting-plaster", 2);
  },
  get aqua() {
    return paint("#548b83", "ceramic-grain", 2);
  },
  get jade() {
    return paint("#40756f", "ceramic-grain", 2);
  },
  get deep() {
    return paint("#365f5c", "ceramic-grain", 2);
  },
  get brass() {
    return palette.brass;
  },
  get brassDark() {
    return palette.brassDark;
  },
  get walnut() {
    return palette.walnut;
  },
};
let shell;
const sunWarmth = { value: 0.94 };
export function petalStone() {
  if (shell) return shell;
  shell = paint("#f0d3c1", "petal-stone", 3).clone();
  shell.name = "花瓣屋面 · 玫瑰石灰岩";
  shell.onBeforeCompile = (shader) => {
    shader.uniforms.libraryDusk = sunWarmth;
    shader.vertexShader =
      "varying float westFacing;\n" +
      shader.vertexShader.replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
   vec3 stoneNormal=normalize(mat3(modelMatrix)*objectNormal);
   westFacing=smoothstep(-.62,.85,dot(stoneNormal,normalize(vec3(-.88,.20,.43))));`,
      );
    shader.fragmentShader =
      "varying float westFacing;uniform float libraryDusk;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
   vec3 evening=mix(vec3(.53,.57,.70),vec3(1.64,1.24,.96),westFacing);
   diffuseColor.rgb*=mix(vec3(1.),evening,libraryDusk);`,
      );
  };
  return shell;
}
export function setLibraryLight(n) {
  sunWarmth.value =
    1 - Math.min(1, Math.abs(n - 0.35) / (n < 0.35 ? 0.35 : 0.65));
}
export function limestoneFloor() {
  return paint("#d6bca1", "petal-stone", 9);
}

// Light transmitted through the high drum. The pale blotches form broad gaps in
// the canopy, with smaller leaf shadows softening the edge on the stone floor.
export function makeReadingLight(T, room) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#292929";
  g.fillRect(0, 0, 256, 256);
  let seed = 4782;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 75; i++) {
    const x = random() * 256,
      y = random() * 256,
      r = 8 + random() * 32,
      glow = g.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, "rgba(255,255,255,.87)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = glow;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const cookie = new T.CanvasTexture(c);
  const sunshaft = new T.SpotLight("#fff0d7", 120, 16, 0.78, 0.55, 2);
  sunshaft.map = cookie;
  sunshaft.position.set(-1.22, 7.15, -1.45);
  sunshaft.target.position.set(0.74, 0, -0.95);
  sunshaft.shadow.focus = 0.92;
  room.add(sunshaft, sunshaft.target);
  const bounce = new T.PointLight("#fff5e9", 38, 10, 2);
  bounce.position.set(-1.35, 4.4, -0.55);
  room.add(bounce);
  const panes = new Map();
  room.traverse(({material}) => {
    if (material?.userData.skylightTint) panes.set(material, new T.Color(material.userData.skylightTint));
  });
  const nightSky = new T.Color("#334c71");
  room.userData.setLightLevel = (night) => {
    const afterSunset = T.MathUtils.smoothstep(night, .35, 1);
    for (const [pane, daylight] of panes) {
      pane.color.copy(daylight).lerp(nightSky, afterSunset);
      pane.emissive.copy(pane.color);
    }
    sunshaft.intensity = 33 * (1 - night * 0.91);
    bounce.intensity = 10 * (1 - night * 0.69);
  };
}
