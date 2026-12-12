import * as T from "three";
import {
  nx,
  nz,
  halfX,
  halfZ,
  gridX,
  gridZ,
  beachHeight,
  site,
  seaLevel,
} from "./sand-sculpt.js";
function grid(width, height, at, keep = () => true) {
  const coordinates = new Float32Array(width * height * 3),
    index = [];
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const n = j * width + i;
      coordinates.set(at(i, j, n), n * 3);
      if (i < width - 1 && j < height - 1 && keep(i, j))
        index.push(n, n + width, n + 1, n + 1, n + width, n + width + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(coordinates, 3));
  g.setIndex(index);
  return g;
}
let textures;
function shoreTextures() {
  if (textures) return textures;
  const loader = new T.TextureLoader(),
    read = (name) => {
      const map = loader.load(
        import.meta.env.BASE_URL +
          "rebuilt/meadow/tidal-sand-" +
          name +
          ".webp",
      );
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.anisotropy = 4;
      return map;
    };
  const map = read("grain"),
    normalMap = read("normal");
  map.colorSpace = T.SRGBColorSpace;
  textures = { map, normalMap };
  return textures;
}
function sandUV(g) {
  const pos = g.getAttribute("position"),
    uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) * 0.79;
    uv[i * 2 + 1] = -pos.getZ(i) * 0.79;
  }
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
}
export function sandSurface(scene) {
  const soil = new T.MeshStandardMaterial({
    color: 0xf4dbac,
    roughness: 0.94,
    ...shoreTextures(),
    normalScale: new T.Vector2(0.57, 0.57),
  });
  soil.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float wetSand;varying float dampSand;varying vec2 grainAt;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ndampSand=wetSand;grainAt=position.xz;",
      );
    shader.fragmentShader =
      "varying float dampSand;varying vec2 grainAt;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
    float ripple=sin(grainAt.y*40.+3.9*sin(grainAt.x*4.2+grainAt.y*.62)+grainAt.x*6.);
    float grains=fract(sin(dot(floor(grainAt*167.),vec2(37.71,71.23)))*4375.52)-.5;
    float small=1.-smoothstep(.003,.027,length(fwidth(grainAt)));
    diffuseColor.rgb*=.99+.014*ripple+.049*grains*small;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.54,.60,.60),clamp(dampSand,0.,1.)*.85);
   `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.57,dampSand);",
        );
  };
  const editable = grid(nx, nz, (_, __, k) => [
    gridX(k),
    beachHeight(gridX(k), gridZ(k)),
    gridZ(k),
  ]);
  const wet = new T.BufferAttribute(new Float32Array(nx * nz), 1).setUsage(
    T.DynamicDrawUsage,
  );
  editable.setAttribute("wetSand", wet);
  const pos = editable.getAttribute("position").setUsage(T.DynamicDrawUsage);
  editable.computeVertexNormals();
  sandUV(editable);
  const mesh = new T.Mesh(editable, soil);
  mesh.receiveShadow = true;
  mesh.name = "月牙湾湿沙";
  scene.add(mesh);
  const xEdges = [
    -23,
    -16,
    -11,
    -8,
    -6,
    -4.6,
    -3.9,
    ...Array.from({ length: nx }, (_, i) => gridX(i)),
    3.9,
    4.6,
    6,
    8,
    11,
    16,
    23,
  ];
  const zEdges = [
    -13,
    -8,
    -5.4,
    -3.8,
    -3,
    ...Array.from({ length: nz }, (_, j) => gridZ(j * nx)),
    3.2,
    4,
    5.2,
    6.8,
    8.5,
    12,
    18,
  ];
  const apronHeight = (x, z) =>
    beachHeight(x, Math.min(z, 4.2)) -
    0.052 * Math.max(0, Math.abs(x) - 5) ** 1.42;
  const apron = grid(
    xEdges.length,
    zEdges.length,
    (i, j) => [xEdges[i], apronHeight(xEdges[i], zEdges[j]), zEdges[j]],
    (i, j) =>
      Math.abs((xEdges[i] + xEdges[i + 1]) / 2) > halfX ||
      Math.abs((zEdges[j] + zEdges[j + 1]) / 2) > halfZ,
  );
  const apronWet = Float32Array.from(
    { length: apron.getAttribute("position").count },
    (_, i) =>
      Math.max(
        0,
        Math.min(1, (0.47 - apron.getAttribute("position").getY(i)) / 0.45),
      ),
  );
  apron.setAttribute("wetSand", new T.BufferAttribute(apronWet, 1));
  apron.computeVertexNormals();
  sandUV(apron);
  scene.add(new T.Mesh(apron, soil));
  const water = grid(nx, nz, (_, __, k) => [gridX(k), 0, gridZ(k)]);
  const thickness = new T.BufferAttribute(
    new Float32Array(nx * nz),
    1,
  ).setUsage(T.DynamicDrawUsage);
  water.setAttribute("column", thickness);
  const waterPos = water.getAttribute("position").setUsage(T.DynamicDrawUsage);
  const uniforms = { clock: { value: 0 }, night: { value: 0 } };
  const waterMat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute float column;varying float depth;varying vec2 at;
 void main(){depth=column;at=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float clock,night;varying float depth;varying vec2 at;
 void main(){if(depth<.003)discard;
 float reach=smoothstep(.0,.28,depth);
 vec2 warped=at+vec2(.12*sin(at.y*3.1+clock*.58)+.17*cos(at.x*.97+at.y*1.3),.15*cos(at.x*5.6-clock*.45)+.16*sin(at.y*2.37));
 float s=sin(dot(warped,vec2(3.3,9.3))+clock*1.66);
 float r=sin(dot(warped,vec2(-8.1,4.5))+clock*1.05+.7*sin(at.y*5.3+clock*.54));
 float wave=(s*.53+r*.32+.15*sin(dot(at,vec2(12.2,17.1))-clock*2.22));
 float glint=pow(max(0.,wave),5.);
 float foam=(1.-smoothstep(.004,.019,abs(depth-.018-.005*s)))*(.55+.45*r);
 vec3 color=mix(vec3(.30,.55,.47),vec3(.078,.33,.35),reach);
 color+=vec3(.16,.22,.18)*glint+vec3(.017,.032,.025)*wave;
 color=mix(color,vec3(.69,.82,.75),foam*.67);
 vec2 cell=floor(at*33.);float seed=fract(sin(dot(cell,vec2(43.17,29.49)))*6543.1);
 float stars=smoothstep(.945,.99,seed)*(1.-smoothstep(.07,.38,length(fract(at*33.)-.5)))*(.45+.55*sin(clock*1.75+seed*441.));
 color=mix(color,color*vec3(.27,.46,.65)+vec3(.08,.61,.63)*(foam+.5*glint+stars),night);
 float distanceOutside=length(max(abs(at)-vec2(3.3,2.5),vec2(0.)));
 gl_FragColor=vec4(color,min(.94,.25+reach*.66+foam*.2)*(1.-smoothstep(1.2,9.,distanceOutside)));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const sheet = new T.Mesh(water, waterMat);
  sheet.renderOrder = 3;
  sheet.frustumCulled = false;
  scene.add(sheet);
  // Continue incoming water outside the simulated edge, with the same optical depth.
  const inlet = apron.clone();
  const inletPos = inlet.getAttribute("position"),
    columns = new T.BufferAttribute(new Float32Array(inletPos.count), 1);
  inlet.setAttribute("column", columns);
  const mouth = new T.Mesh(inlet, waterMat);
  mouth.renderOrder = 3;
  mouth.frustumCulled = false;
  scene.add(mouth);
  const shore = [];
  const apronPosition = apron.getAttribute("position"),
    outerWet = apron.getAttribute("wetSand");
  for (const i of new Set(apron.index.array)) {
    const x = apronPosition.getX(i),
      z = apronPosition.getZ(i),
      dist = Math.hypot(
        Math.max(0, Math.abs(x) - halfX),
        Math.max(0, Math.abs(z) - halfZ),
      );
    const f = T.MathUtils.smoothstep(dist, 0, 1.9);
    shore.push({ i, edge: site(x, z), ground: apronPosition.getY(i), f });
  }
  const head = new Float32Array(nx * nz),
    neighbours = [-1, 1, -nx, nx];
  const dampLine = (y) =>
    0.46 * T.MathUtils.clamp((seaLevel + 0.29 - y) / 0.29, 0, 1);
  let revision = -1,
    last = -Infinity;
  function update(model, night, force = false) {
    const t = model.tide.time;
    uniforms.clock.value = t;
    uniforms.night.value = night ? 1 : 0;
    if (force || revision !== model.revision) {
      revision = model.revision;
      for (let i = 0; i < model.bed.length; i++) pos.setY(i, model.bed[i]);
      pos.needsUpdate = true;
      editable.computeVertexNormals();
      editable.computeBoundingSphere();
      editable.computeBoundingBox();
      last = -Infinity;
    }
    if (!force && t >= last && t - last < 1 / 16) return;
    last = t;
    const { bed, tide } = model;
    for (let i = 0; i < bed.length; i++) {
      const d = tide.depth[i];
      let y = bed[i] + d;
      if (d < 0.003) {
        let sum = 0,
          n = 0;
        for (const off of neighbours) {
          const k = i + off;
          if (
            k < 0 ||
            k >= bed.length ||
            (off === 1 && i % nx === nx - 1) ||
            (off === -1 && i % nx === 0)
          )
            continue;
          if (tide.depth[k] > 0.003) {
            sum += bed[k] + tide.depth[k];
            n++;
          }
        }
        // Let the water meet a steep dry bank horizontally. Clipping the signed
        // depth stops water triangles crawling up the vertical face of a channel.
        y = n ? Math.min(bed[i], sum / n) : bed[i] - 0.016;
      }
      head[i] = y;
      waterPos.setY(i, y + 0.003);
      thickness.setX(i, y - bed[i]);
      wet.setX(i, Math.max(dampLine(bed[i]), tide.wetness[i]));
    }
    for (const { i, edge, ground, f } of shore) {
      const y = T.MathUtils.lerp(head[edge], tide.sea, f);
      inletPos.setY(i, y + 0.003);
      columns.setX(i, y - ground);
      outerWet.setX(
        i,
        T.MathUtils.lerp(
          wet.getX(edge),
          Math.max(
            dampLine(ground),
            T.MathUtils.clamp((tide.sea - ground) * 29, 0, 1),
          ),
          f,
        ),
      );
    }
    columns.needsUpdate = inletPos.needsUpdate = outerWet.needsUpdate = true;
    thickness.needsUpdate = waterPos.needsUpdate = wet.needsUpdate = true;
  }
  return { mesh, update, apronHeight };
}
