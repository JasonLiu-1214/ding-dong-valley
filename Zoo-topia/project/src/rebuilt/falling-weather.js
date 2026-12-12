import * as T from "three";
import {crystalAtlas} from "./weather-crystal.js";
import { seeded } from "./sculpt.js";
function spriteTexture(paint) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext("2d");
  paint(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function maple(ctx) {
  // Draw one half and reflect it so the lobes meet at the stem.
  ctx.translate(48, 48);
  ctx.fillStyle = "#fff5d5";
  const edge = [
    [0, -43],
    [6, -25],
    [13, -31],
    [11, -10],
    [25, -23],
    [24, -14],
    [40, -19],
    [36, -6],
    [43, -5],
    [23, 11],
    [26, 17],
    [4, 15],
    [1, 38],
  ];
  ctx.beginPath();
  for (const [x, y] of edge) ctx.lineTo(x, y);
  for (const [x, y] of [...edge].reverse()) ctx.lineTo(-x, y);
  ctx.fill();
  ctx.strokeStyle = "#b75e32";
  ctx.lineWidth = 1.6;
  for (const [x, y] of [
    [0, -33],
    [-30, -10],
    [30, -10],
    [-13, -20],
    [13, -20],
  ]) {
    ctx.beginPath();
    ctx.moveTo(0, 15);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
}

function cherryPetal(ctx) {
  ctx.translate(48, 48);
  ctx.rotate(0.26);
  const color = ctx.createLinearGradient(0, -39, 0, 39);
  color.addColorStop(0, "#fff1ec");
  color.addColorStop(0.6, "#f5bac9");
  color.addColorStop(1, "#d882a0");
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 39);
  ctx.bezierCurveTo(-8, 20, -37, 6, -30, -19);
  ctx.bezierCurveTo(-27, -38, -10, -43, 0, -27);
  ctx.bezierCurveTo(12, -43, 29, -36, 30, -18);
  ctx.bezierCurveTo(34, 6, 13, 23, 0, 39);
  ctx.fill();
}
function softDot(ctx) {
  const gradient = ctx.createRadialGradient(48, 48, 1, 48, 48, 47);
  gradient.addColorStop(0, "white");
  gradient.addColorStop(0.38, "rgba(255,255,255,.78)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
}

const maps = {};
function texture(name, paint) {
  return (maps[name] ??= spriteTexture(paint));
}
export const weatherDot = () => texture("dot", softDot);
export function makeFallingWeather(parent, rng = seeded(3204)) {
  const leafColors = [0xd74725, 0xf59e28, 0xe46732, 0xc04436];
  const seeds = Array.from({ length: 720 }, () => ({
    x: rng(),
    y: rng(),
    z: rng(),
    phase: rng() * Math.PI * 2,
    size: 0.65 + rng() * 0.75,
  }));
  const time = { value: 0 },
    anchorPoint = { value: new T.Vector3() },
    span = { value: new T.Vector2() },
    shelter = { value: new T.Vector4() };
  function field(count, map, leaves, petals = false, raining = false) {
    const quad = new T.PlaneGeometry(1, 1);
    const geometry = new T.InstancedBufferGeometry();
    geometry.setIndex(quad.index);
    for (const [name, attribute] of Object.entries(quad.attributes))
      geometry.setAttribute(name, attribute);
    geometry.instanceCount = count;
    const phases = new Float32Array(count * 4),
      sizes = new Float32Array(count);
    const colors = leaves && !petals ? new Float32Array(count * 3) : null;
    const color = new T.Color();
    for (let i = 0; i < count; i++) {
      const seed = seeds[i];
      phases.set([seed.x, seed.y, seed.z, seed.phase], i * 4);
      sizes[i] = seed.size;
      if (colors) color.setHex(leafColors[i % 4]).toArray(colors, i * 3);
    }
    geometry.setAttribute(
      "weatherSeed",
      new T.InstancedBufferAttribute(phases, 4),
    );
    geometry.setAttribute(
      "weatherSize",
      new T.InstancedBufferAttribute(sizes, 1),
    );
    if (colors)
      geometry.setAttribute("color", new T.InstancedBufferAttribute(colors, 3));
    const mat = new T.MeshBasicMaterial({
      map,
      side: leaves ? T.DoubleSide : T.FrontSide,
      transparent: true,
      depthWrite: false,
      vertexColors: !!colors,
    });
    mat.forceSinglePass = true;
    if (!leaves && !raining) mat.defines = { SNOW_CRYSTAL: 1 };
    if (raining) {
      mat.defines = { DRIZZLE: 1 };
      mat.opacity = 0.52;
      mat.color.setHex(0xc9dee5);
    }
    if (leaves)
      mat.defines = petals ? { MAPLE_LEAF: 1, PETAL: 1 } : { MAPLE_LEAF: 1 };
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        weatherTime: time,
        weatherShelter: shelter,
        weatherAnchor: anchorPoint,
        weatherSpan: span,
      });
      shader.vertexShader =
        `
        varying float weatherFade;
        #ifdef SNOW_CRYSTAL
        varying float crystalAmount;
        #endif
        attribute vec4 weatherSeed;
        attribute float weatherSize;
        uniform vec4 weatherShelter;
        uniform vec3 weatherAnchor;
        uniform vec2 weatherSpan;
        uniform float weatherTime;
      ` +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
        #ifdef MAPLE_LEAF
          float wave=weatherTime*1.3+weatherSeed.w;
          #ifdef PETAL
            float fall=.38;
          #else
            float fall=.65;
          #endif
        #else
          float wave=weatherTime*.8+weatherSeed.w;
          float fall=1.12;
        #endif
        vec3 span=weatherSpan.xyx;
        vec3 drift=vec3(weatherTime*.38+sin(wave)*.45,-weatherTime*fall*weatherSize,cos(wave)*.37);
        #ifdef DRIZZLE
          drift=vec3(weatherTime*1.05,-weatherTime*(6.7+weatherSize),weatherTime*.35);
        #endif
        vec3 center=weatherAnchor+mod(weatherSeed.xyz*span+drift-weatherAnchor,span)-vec3(span.x*.5,2.,span.z*.5);
        #ifdef MAPLE_LEAF
          #ifdef PETAL
            vec3 p=position*(.135*weatherSize);
            center.x+=sin(wave*.55)*.63;
          #else
            vec3 p=position*(.24*weatherSize);
          #endif
          vec3 a=vec3(sin(wave)*.8,wave*.7,wave*.46);
          vec3 c=cos(a),s=sin(a);
          p.xy=mat2(c.z,s.z,-s.z,c.z)*p.xy;
          p.xz=mat2(c.y,-s.y,s.y,c.y)*p.xz;
          p.yz=mat2(c.x,s.x,-s.x,c.x)*p.yz;
          vec4 mvPosition=modelViewMatrix*vec4(center+p,1.);
        #else
          vec4 mvPosition=modelViewMatrix*vec4(center,1.);
          #ifdef DRIZZLE
            vec2 streak=(modelViewMatrix*vec4(.12,-1.,.045,0.)).xy;
            vec2 along=normalize(streak+vec2(.0001,0.)),across=vec2(-along.y,along.x);
            mvPosition.xy+=(along*position.y*.46+across*position.x*.028)*weatherSize;
          #else
            #ifdef SNOW_CRYSTAL
              crystalAmount=(1.-smoothstep(3.4,11.,-mvPosition.z))*step(4.1,weatherSeed.w);
              float spin=wave*(.27+weatherSeed.z*.31);
              vec2 p=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*position.xy;
              mvPosition.xy+=p*mix(.115,.245,crystalAmount)*weatherSize;
            #else
              mvPosition.xy+=position.xy*(.115*weatherSize);
            #endif
          #endif
        #endif
        weatherFade=smoothstep(.48,1.65,-mvPosition.z);
        if(center.y<weatherShelter.y && distance(center.xz,weatherShelter.xz)<weatherShelter.w)weatherFade=0.;
        gl_Position=projectionMatrix*mvPosition;
      `,
        );
      shader.fragmentShader =
        "varying float weatherFade;\n#ifdef SNOW_CRYSTAL\nvarying float crystalAmount;\n#endif\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `#ifdef SNOW_CRYSTAL
             vec2 atlasUV=vec2(vMapUv.x*.5,vMapUv.y);
             vec4 soft=texture2D(map,atlasUV);
             vec4 crystal=texture2D(map,atlasUV+vec2(.5,0.));
             diffuseColor*=mix(soft,crystal,crystalAmount);
           #else
             #include <map_fragment>
           #endif
           diffuseColor.a*=weatherFade;`,
        );
    };
    const mesh = new T.Mesh(geometry, mat);
    mesh.frustumCulled = false;
    parent.add(mesh);
    return mesh;
  }
  const meshes = new Map();
  let current;
  function select(key) {
    if (current) current.visible = false;
    if (!["snow", "rain", "autumn", "spring"].includes(key)) {
      current = null;
      return;
    }
    if (!meshes.has(key)) {
      const leaves = key === "autumn",
        petals = key === "spring",
        raining = key === "rain";
      const map = leaves
        ? texture("maple", maple)
        : petals
          ? texture("petal", cherryPetal)
          : raining ? weatherDot() : crystalAtlas();
      const mesh = field(
        leaves ? 300 : petals ? 410 : seeds.length,
        map,
        leaves || petals,
        petals,
        raining,
      );
      mesh.name = "飘落天气 · " + key;
      meshes.set(key, mesh);
    }
    current = meshes.get(key);
    current.visible = true;
  }
  return {
    select,
    shelter: shelter.value,
    maple: () => texture("maple", maple),
    petal: () => texture("petal", cherryPetal),
    update(t, anchor, width, height) {
      if (!current) return;
      time.value = t;
      anchorPoint.value.copy(anchor);
      span.value.set(width, height);
    },
  };
}
