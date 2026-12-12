// Construction coordinates use the front drawing's pixels. Depth uses the same
// scale, measured from the side elevations; the front door is the park-space anchor.
import * as T from "three";
import {mineralGrain,stoneUV} from "./palace-finishes.js";
import { mergeStaticGeometry, staticPart } from "./merge-static-geometry.js";
import { shingleFinish } from "./castle-joinery.js";
const folder = import.meta.env.BASE_URL + "rebuilt/castle-study/";
async function loadCarvings() {
  if (import.meta.env.PROD && typeof DecompressionStream === "function") {
    try {
      const response = await fetch(folder+"ornaments.json.gz");
      if (!response.ok) throw Error("压缩饰件不可用");
      const bytes = await response.arrayBuffer();
      const header = new Uint8Array(bytes,0,2);
      const body = new Blob([bytes]).stream();
      const decoded = header[0] === 0x1f && header[1] === 0x8b
        ? body.pipeThrough(new DecompressionStream("gzip")) : body;
      return await new Response(decoded).json();
    } catch { /* The plain JSON remains available for older browsers and static hosts. */ }
  }
  const response = await fetch(folder+"ornaments.json");
  if (!response.ok) throw Error("城堡饰件加载失败");
  return response.json();
}
const carvings = await loadCarvings();
const S = 34.91,
  TAU = Math.PI * 2;
function shape(points) {
  const s = new T.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, -y) : s.moveTo(x, -y)));
  s.closePath();
  return s;
}

const friendBack = {
  blue: (x, y) => [1155 - (x - 404) * 0.82, 146 + (y - 146) * 0.87],
  pink: (x, y) => [975 - (x - 555) * 0.9, 148 + (y - 147) * 0.81],
};
function carvedGeometry(id, center, ground, z, reverse) {
  const [xyz, indices] = carvings[id],
    positions = [],
    front = [],
    rear = [],
    profile = [];
  for (let i = 0; i < xyz.length; i += 3) {
    const x = xyz[i],
      y = xyz[i + 1],
      d = xyz[i + 2];
    positions.push(x - center, ground - y, z + d);
    front.push(x / 1536, 1 - y / 1024);
    if (reverse) {
      const [u, v] = reverse(x, y);
      rear.push(u / 1536, 1 - v / 1024);
      const sx = id === "blue" ? 491 + d : 998 - d,
        sy =
          id === "blue"
            ? 538 + ((y - 39) * 89) / 106
            : 553 + ((y - 62) * 72) / 84;
      profile.push(sx / 1536, 1 - sy / 1024);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.setAttribute("uv", new T.Float32BufferAttribute(front, 2));
  if (reverse) {
    geo.setAttribute("rearUv", new T.Float32BufferAttribute(rear, 2));
    geo.setAttribute("profileUv", new T.Float32BufferAttribute(profile, 2));
  }
  geo.computeVertexNormals();
  return geo;
}
// Blend the three painted elevations over the carved hull of each toy.
function porcelain(tex) {
  const m = new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.72,
    side: T.DoubleSide,
  });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec2 rearUv,profileUv; varying vec2 vRear,vProfile,vDirection;\n" +
      shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
     vRear=rearUv;vProfile=profileUv;
     vec3 viewDir=isOrthographic?vec3(0.,0.,1.):normalize(-mvPosition.xyz);
     vDirection=vec2(dot(viewDir,normalize(modelViewMatrix[0].xyz)),dot(viewDir,normalize(modelViewMatrix[2].xyz)));`,
    );
    shader.fragmentShader =
      "varying vec2 vRear,vProfile,vDirection;\n" + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `vec4 face=texture2D(map,vDirection.y>=0.?vMapUv:vRear);
     float sideMix=smoothstep(.18,.82,abs(vDirection.x)/(abs(vDirection.x)+abs(vDirection.y)+.0001));
     diffuseColor*=mix(face,texture2D(map,vProfile),sideMix);`,
    );
  };
  return m;
}
function elevationTexture() {
  const tex = new T.TextureLoader().load(folder + "elevations.webp");
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
export function makeRooftopFriend(blue = true) {
  const id = blue ? "blue" : "pink",
    g = carvedGeometry(id, blue ? 404 : 555, 148, 0, friendBack[id]);
  g.scale(1 / S, 1 / S, 1 / S);
  return new T.Mesh(g, porcelain(elevationTexture()));
}
export function makeCastle() {
  const root = new T.Group(),
    parts = new T.Group(),
    center = 400.5,
    ground = 459;
  const tex = elevationTexture();
  const surface = (color, metalness = 0) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness: metalness ? 0.4 : 0.78,
      side: T.DoubleSide,
    });
  const enamel = new T.MeshPhysicalMaterial({color:0x477f80,roughness:.38,metalness:.12,clearcoat:.62,clearcoatRoughness:.34,side:T.DoubleSide}),
    clay = surface(0xe0ad9b),
    bronze = surface(0xb88c49, 0.53),
    slate = surface(0x456d73),
    shadow = surface(0x624538);
  const painted = new T.MeshStandardMaterial({
    map: tex,
    roughness: 0.83,
    side: T.DoubleSide,
  });
  painted.color.setScalar(1.08);
  const lit = painted.clone();
  lit.emissiveMap = tex;
  lit.emissive.setHex(0xffc476);
  lit.emissiveIntensity = 0.32;
  lit.userData = {
    architecturalGlass: true,
    dayEmission: 0.2,
    nightEmission: 1.62,
  };
  const grain=mineralGrain();
  for(const [material,relief] of [[painted,.008],[clay,.011],[enamel,.003],[bronze,.0025]]){
    material.bumpMap=grain;material.bumpScale=relief;material.roughnessMap=grain;
  }
  const front = (x, y) => [x, y],
    back = (x, y) => [1115 - (x - center) * 1.025, y],
    side = (sign) => (x, y, z) => [
      sign < 0 ? 408 + z : 1114 - z,
      971 + (y - 459) * 1.035,
    ];
  const pt = (x, y, z) => new T.Vector3(x - center, ground - y, z);
  function add(geo, mat, proj, host = parts) {
    if (proj) {
      const pos = geo.attributes.position,
        uv = [];
      for (let i = 0; i < pos.count; i++) {
        const [u, v] = proj(
          pos.getX(i) + center,
          ground - pos.getY(i),
          pos.getZ(i),
        );
        uv.push(u / 1536, 1 - v / 1024);
      }
      geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    }
    const mesh = new T.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    host.add(mesh);
    return mesh;
  }
  function rod(a, b, r, mat = enamel, r2 = r) {
    const p = pt(...a),
      q = pt(...b),
      dir = q.clone().sub(p);
    const geo = new T.CylinderGeometry(r2, r, dir.length(), 14);
    geo.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        dir.normalize(),
      ),
    );
    geo.translate(...p.lerp(q, 0.5).toArray());
    return add(geo, mat);
  }
  function curve(points, r, mat = enamel) {
    return add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((v) => pt(...v))),
        Math.max(12, points.length * 5),
        r,
        8,
        false,
      ),
      mat,
    );
  }
  function grid(fn, cols, rows, mat, proj) {
    const p = [],
      ix = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        p.push(...pt(...fn(i / cols, j / rows)).toArray());
        const k = j * (cols + 1) + i;
        if (i < cols && j < rows)
          ix.push(k, k + 1, k + cols + 2, k, k + cols + 2, k + cols + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return add(g, mat, proj);
  }
  function slab(out, z, d, m, proj = front) {
    const g = new T.ExtrudeGeometry(out, {
      depth: d,
      bevelEnabled: true,
      bevelSize: 1.0,
      bevelThickness: 0.8,
      bevelSegments: 3,
      curveSegments: 24,
    });
    g.translate(-center, ground, z);
    if(proj===front&&z>=160){
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){const x=p.getX(i)+center,y=ground-p.getY(i);p.setZ(i,p.getZ(i)+frontOffset(x,y));}
      g.computeVertexNormals();
    }
    return add(g, m, proj);
  }
  function turn(x, z, profile, m, proj) {
    return grid(
      (u, v) => {
        const row = Math.round(v * (profile.length - 1)),
          [y, r, dx = 0] = profile[row],
          a = u * TAU;
        return [x + dx + r * Math.sin(a), y, z + r * Math.cos(a)];
      },
      64,
      profile.length - 1,
      m,
      proj,
    );
  }
  function relief(id, z, reverse) {
    add(
      carvedGeometry(id, center, ground, z, reverse),
      reverse ? porcelain(tex) : painted,
    );
  }
  const lerp=T.MathUtils.lerp, sine=t=>Math.sin(Math.PI*t);
  const gables=[
    {left:190, peak:288,right:380,tip:109},
    {left:380,peak:484,right:611,tip:98}
  ];
  function sill(x){const g=x<380?gables[0]:gables[1];return 288-4.9*sine((x-g.left)/(g.right-g.left));}
  function plasterZ(x,y){
    const span=T.MathUtils.clamp((x-190)/421,0,1);
    const wing=sine(span)*(.48+.52*Math.cos((x-292)*Math.PI/115));
    const doorway=T.MathUtils.smoothstep(Math.abs(x-482),49,90);
    return 163+doorway*(6.4*wing+2.2*sine((459-y)/220))+T.MathUtils.smoothstep(310-y,0,90)*3;
  }
  function outline(g,edge,t){
    const bow=t-.033*sine(t)+.017*Math.sin(2*Math.PI*t);
    return lerp(edge,g.peak,bow);
  }
  function gable(g,u,v){
    const x=lerp(outline(g,g.left,v),outline(g,g.right,v),u);
    const y=lerp(sill(lerp(g.left,g.right,u)),g.tip,v);
    const depth=plasterZ(x,y)+12*sine(u)*sine(v)-57*v*v;
    return [x,y,depth];
  }
  function frontOffset(x,y){
    const g=x<380?gables[0]:gables[1];
    const v=T.MathUtils.clamp((sill(x)-y)/(sill(x)-g.tip),0,.99);
    const u=T.MathUtils.clamp((x-outline(g,g.left,v))/(outline(g,g.right,v)-outline(g,g.left,v)),0,1);
    return plasterZ(x,y)-163+12*sine(u)*sine(v)-57*v*v;
  }
  function seam(fn,r,mat=enamel,steps=28){
    curve(Array.from({length:steps+1},(_,i)=>fn(i/steps)),r,mat);
  }
  // The masonry is bowed across each bay, with a true opening in the central strip.
  for(const [a,b] of [[190,454],[454,510],[510,611]]){
    grid((u,v)=>{
      const x=lerp(a,b,u),base=a===454?429-Math.sqrt(Math.max(0,28**2-(x-482)**2)):459;
      const y=lerp(base,sill(x),v);return [x,y,plasterZ(x,y)];
    },Math.max(28,Math.ceil((b-a)/3)),24,painted,front);
  }
  for(const g of gables){
    grid((u,v)=>gable(g,u,v),42,36,painted,front);
    seam(u=>{const [x,y,z]=gable(g,u,0);return [x,y,z+2.4]},4.0);
    for(const u of [0,1])seam(v=>{const [x,y,z]=gable(g,u,v);return [x,y,z+2.1]},3.9);
  }
  for(const x of [190,611]){
    seam(v=>{const y=lerp(458,sill(x),v);return [x+(x<400?-1:1)*1.8*sine(v),y,plasterZ(x,y)]},2.4);
  }
  // Stand the four façades around an actual courtyard-sized volume.
  grid(
    (u, v) => [
      190 + 421 * u,
      459 - 174 * v,
      -158 - 1.2 * Math.sin(u * Math.PI),
    ],
    50,
    12,
    painted,
    back,
  );
  for (const sign of [-1, 1])
    grid(
      (u, v) => [
        center + sign * (210 + 1.8 * Math.sin(Math.PI * v)),
        459 - 173 * v,
        158 - 316 * u,
      ],
      44,
      20,
      painted,
      side(sign),
    );
  // Curved shoulders carry the tower loads into the sides of the house.
  const stucco = (x, y, z) => [
    233 + 13 * Math.sin(x * 0.025 + z * 0.006),
    319 + (y - 240) * 0.42,
  ];
  // Sweep a rounded, closed return from the façade around each tower base.
  for(const [inner,outer,sign] of [[191,160,-1],[610,678,1]]){
    const path=new T.CatmullRomCurve3([
      [inner,163],[lerp(inner,outer,.66),155],[outer,132],
      [lerp(outer,inner,.30),65],[lerp(outer,inner,.69),-8],
      [outer,-85],[outer,-129],[lerp(inner,outer,.61),-153],[inner,-157]
    ].map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');
    const wall=(u,v)=>{
      const q=path.getPoint(u),y=459-174*v;
      return [q.x+sign*(2.6*sine(v)+2.1*(1-v)**3)*sine(u),y-2.4*sine(u)*v,q.z];
    };
    grid(wall,72,24,painted,(x,y,z)=>z>139?stucco(x,y,z):side(sign)(x,y,z));
    const sidePoint=(z,y,lift=0)=>{
      let lo=0,hi=1;
      for(let i=0;i<14;i++){
        const u=(lo+hi)*.5;
        if(path.getPoint(u).z>z)lo=u;else hi=u;
      }
      const u=(lo+hi)*.5,v=(459-y)/(174+2.4*sine(u));
      return [wall(u,v)[0]+sign*lift,y,z];
    };
    const windows=sign<0?[[85,307,37,42]]:[[74,309,38,41],[74,385,38,41]];
    for(const [z,y,w,h] of windows){
      grid((u,v)=>sidePoint(z+(u-.5)*(w-6),y+(v-.5)*(h-6),1.0),14,12,lit,side(sign));
      for(const f of [-.5,.5]){
        seam(t=>sidePoint(z+(t-.5)*(w+3),y+f*h+1.2*sine(t),2.8),2.9,enamel,12);
        seam(t=>sidePoint(z+f*w+.75*sine(t),y+(t-.5)*(h+2),2.8),2.7,enamel,12);
      }
      seam(t=>sidePoint(z+(t-.5)*w,y,2.7),1.6,enamel,8);
      seam(t=>sidePoint(z,y+(t-.5)*h,2.7),1.6,enamel,8);
    }
    grid((u,v)=>{const [x,y,z]=wall(u,1);return [lerp(x,inner,v),y+.5*v,z]},72,6,clay);
    seam(u=>wall(u,1),2.8,enamel);seam(u=>wall(u,.024),2.0,clay);
  }
  // Deep window rims have their own glazing, projected from each corresponding opening.
  function heart(cx, y, w, h) {
    const s = new T.Shape();
    s.moveTo(cx, -y);
    s.bezierCurveTo(
      cx - w * 0.66,
      -y + h * 0.6,
      cx - w * 0.56,
      -y + h * 1.27,
      cx,
      -y + h * 0.85,
    );
    s.bezierCurveTo(
      cx + w * 0.55,
      -y + h * 1.27,
      cx + w * 0.68,
      -y + h * 0.61,
      cx,
      -y,
    );
    return s;
  }
  for (const [cx, y, w, h] of [
    [324, 394, 53, 57],
    [551, 394, 53, 57],
    [482, 240, 54, 56],
  ]) {
    const s = heart(cx, y, w, h);
    slab(s, 163, 2.4, painted);
    const pane = heart(cx, y - 5, w * 0.76, h * 0.76);
    slab(pane, 165.8, 0.8, lit);
    // The inner rebate catches a thin glint around the amber pane from oblique views.
    const rebate = pane.getSpacedPoints(54).map(p=>[p.x,-p.y,167.3+frontOffset(p.x,-p.y)]);
    curve(rebate, .97, bronze);
    // A glazed cross is set proud of the recessed amber panes.
    const z=(x,Y)=>168+frontOffset(x,Y),mid=y-h*.62;
    seam(t=>{const x=cx+(t-.5)*w*.69;return [x,mid+.7*sine(t),z(x,mid)]},1.85,enamel,9);
    seam(t=>{const Y=lerp(y-h*.13,y-h*.84,t);return [cx,Y,z(cx,Y)]},1.75,enamel,9);

  }
  slab(
    shape([
      [258, 193],
      [310, 191],
      [310, 238],
      [257, 240],
    ]),
    163,
    3,
    lit,
  );
  const shades = [
    "#39707a",
    "#4b858f",
    "#477b85",
    "#467f86",
    "#53868d",
    "#548791",
  ].map((c) => new T.Color(c));
  function tiles(fn, width, length) {
    grid(fn, 18, 13, slate);
    const pos = [],
      uv = [],
      rgb = [],
      idx = [];
    const n = Math.max(4, Math.round(width / 13)),
      m = Math.max(3, Math.round(length / 10.6));
    for (let j = 0; j < m; j++)
      for (let i = -1; i < n; i++) {
        const k = pos.length / 3,
          c = shades[Math.abs(i * 13 + j * 31 + i * j) % 6],
          u = (i + 0.5 + 0.5 * (j % 2)) / n,
          v = (j + 0.54) / m;
        if (u + 0.5 / n <= 0) continue;
        const ring = [
          [0, 0],
          [-0.49, 0.53],
          [0.49, 0.53],
          [0.49, -0.18],
          [0.44, -0.4],
          [0.28, -0.54],
          [0, -0.61],
          [-0.28, -0.54],
          [-0.44, -0.4],
          [-0.49, -0.18],
        ];
        for (const [a, b] of ring) {
          const U = T.MathUtils.clamp(u + a / n, 0, 1),
            V = T.MathUtils.clamp(v + b / m, 0, 1),
            p = pt(...fn(U, V));
          const du = pt(...fn(U + 0.0001, V)).sub(p),
            dv = pt(...fn(U, V + 0.0001)).sub(p),
            N = du.cross(dv).normalize();
          if (N.y < 0) N.negate();
          p.addScaledVector(
            N,
            1.05 + 0.97 * (0.55 - b) + 0.48 * (1 - 4 * a * a),
          );
          pos.push(...p.toArray());
          uv.push(a + 0.5, b + 0.61);
          rgb.push(c.r, c.g, c.b);
        }
        for (let h = 1; h < 10; h++) idx.push(k, k + h, k + 1 + (h % 9));
        for (let h = 3; h <= 9; h++) {
          const base = k + h,
            e = pos.length / 3;
          pos.push(pos[base * 3], pos[base * 3 + 1] - 1.05, pos[base * 3 + 2]);
          uv.push(uv[base * 2], uv[base * 2 + 1]);
          rgb.push(c.r * 0.55, c.g * 0.55, c.b * 0.55);
          if (h > 3) idx.push(base - 1, base, e, base - 1, e, e - 1);
        }
      }
    const g = new T.BufferGeometry();
    for (const [name, arr, size] of [
      ["position", pos, 3],
      ["color", rgb, 3],
      ["uv", uv, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(arr, size));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(g, shingleFinish());
  }
  const e=[[188,287,162],[613,287,162],[613,287,-160],[188,287,-160]];
  const r=[[211,148,105],[590,148,105],[590,148,-109],[211,148,-109]];
  function canopy(i,u,v){
    const j=(i+1)%4,t=v+.112*sine(v),edge=e[i].map((a,k)=>lerp(a,e[j][k],u));
    const high=r[i].map((a,k)=>lerp(a,r[j][k],u));
    const x=lerp(edge[0],high[0],t),z=lerp(edge[2],high[2],t);
    const shoulder=Math.exp(-((x-212)**2)/1700)+Math.exp(-((x-590)**2)/1700);
    const rear=T.MathUtils.smoothstep(-z,8,106);
    const y=lerp(edge[1],high[1],v)+7.8*sine(v)-26*shoulder*rear*v-3.1*sine(u)*(1-v);
    return [x,y,z];
  }
  for(let i=0;i<4;i++){
    const width=Math.hypot(e[i][0]-e[(i+1)%4][0],e[i][2]-e[(i+1)%4][2]);
    tiles((u,v)=>canopy(i,u,v),width,154);
    seam(u=>canopy(i,u,0),3.8);seam(u=>canopy(i,u,1),3.2);
    seam(v=>canopy(i,0,v),3.4);
  }
  // A vaulted roof deck meets all four curved ridges and carries the two toy pedestals.
  const cap=(u,v)=>{
    const [x,,z]=[lerp(211,590,u),0,lerp(105,-109,v)];
    const rise=26*(Math.exp(-((x-212)**2)/1700)+Math.exp(-((x-590)**2)/1700))*T.MathUtils.smoothstep(-z,8,106);
    return [x,148-rise-3.5*sine(u)*sine(v),z];
  };
  tiles(cap,379,214);
  // The raised clerestory sits between the two projecting gables.
  grid((u, v) => [305 + 296 * u, 174 - 28 * v, 123], 24, 5, painted, front);
  rod([305, 145, 123], [601, 145, 123], 2.5);
  rod([305, 174, 123], [601, 174, 123], 2.5);
  for (const x of [338, 377, 416, 451, 523, 572])
    rod([x, 146, 123], [x, 172, 123], 1.4, bronze);
  // Round back dormers project beyond the folded slate roof.
  for (const x of [327, 514]) {
    const ring = new T.TorusGeometry(19.8, 3.3, 10, 42);
    ring.rotateX(-0.28);
    ring.translate(x - center, ground - 211, -147);
    add(ring, enamel);
    grid(
      (u, v) => {
        const a = TAU * u,
          dy = 18 * v * Math.sin(a);
        return [x + 18 * v * Math.cos(a), 211 + dy, -147 + dy * 0.27];
      },
      48,
      6,
      lit,
      back,
    );
  }
  for(const g of gables){
    const c=g.peak,y=g.tip;
    for(const sideIndex of [0,1]){
      const fn=(u,v)=>{
        const [xf,yf,zf]=gable(g,sideIndex,v);
        const xb=lerp(sideIndex?g.right:g.left,c,v),yb=lerp(211,148,v);
        return [lerp(xf,xb,u),lerp(yf,yb,u)+8*sine(u)*(1-.55*v),lerp(zf,lerp(68,55,v),u)];
      };
      tiles(fn,107,Math.hypot(g.peak-(sideIndex?g.right:g.left),288-y));
      if(sideIndex===0)seam(u=>fn(u,1),3.3);
    }
    const tipZ=gable(g,0,1)[2];
    // The flag is a double-sided piece of enamelled fabric, gold seam at the staff.
    rod([c, y, tipZ], [c, y - 35, tipZ], 1.25, bronze);
    grid(
      (u, v) => [
        c + 2 + u * 16,
        y - 31 + v * 13 + 2 * Math.sin(u * 4),
        tipZ + 3 * Math.sin(u * 5 + v),
      ],
      14,
      6,
      enamel,
    );
  }
  // Lathed drums and open galleries follow the changing left-hand silhouette.
  const sx = (y) => 199 - (y - 48) * 0.115;
  turn(
    0,
    -126,
    [
      [459, 36, 164],
      [448, 33, 164],
      [288, 24, 170],
      [269, 25, 174],
      [251, 26, 177],
    ],
    painted,
    stucco,
  );
  function drum(rows, m, projection) {
    return grid(
      (u, v) => {
        const [y, r] = rows[Math.round(v * (rows.length - 1))],
          a = u * TAU;
        return [
          sx(y) + r * Math.sin(a),
          y + 3 * (1 - Math.cos(a)) + 2.3 * Math.sin(a),
          -126 + r * Math.cos(a),
        ];
      },
      56,
      rows.length - 1,
      m,
      projection,
    );
  }
  const towerRadius = (y) => 48 - (y - 46) * 0.091;
  for (const [top, bottom, next] of [
    [49, 77, 101],
    [101, 135, 159],
    [159, 193, 219],
    [219, 249, 276],
  ]) {
    const rt = towerRadius(top),
      rb = towerRadius(bottom),
      rn = towerRadius(next);
    drum(
      [
        [top, rt],
        [top + 3, rt-.8],
        [lerp(top,bottom,.30),rt+1.0],
        [lerp(top,bottom,.66),lerp(rt,rb,.66)+1.45],
        [bottom - 3, rb - 0.6],
        [bottom, rb],
      ],
      painted,
      (x, y) => [x, Math.min(bottom - 1, Math.max(top + 2, y))],
    );
    drum(
      [
        [bottom - 2, rb],
        [bottom, rb + 1.4],
        [bottom + 2, rb],
      ],
      enamel,
    );
    drum(
      [
        [bottom + 2, rb * 0.65],
        [next - 1, rn * 0.66],
      ],
      shadow,
    );
    for (let i = 0; i < 15; i++) {
      const a = (i * TAU) / 15,
        lead = 3 * (1 - Math.cos(a)) + 2.3 * Math.sin(a);
      const x1 = sx(bottom) + (rb - 2) * Math.sin(a),
        x2 = sx(next) + (rn - 2) * Math.sin(a),
        z1 = -126 + (rb - 2) * Math.cos(a),
        z2 = -126 + (rn - 2) * Math.cos(a);
      grid((u,v)=>{
        const angle=u*TAU;
        const lip=2.0*Math.exp(-((v-.10)**2)/.006)+1.5*Math.exp(-((v-.86)**2)/.009);
        const radius=1.85+1.05*Math.sin(v*Math.PI)**2+lip;
        return [lerp(x1,x2,v)+radius*Math.sin(angle),lerp(bottom,next,v)+lead,lerp(z1,z2,v)+radius*Math.cos(angle)];
      },14,14,enamel);

    }
    drum(
      [
        [next+2.7,rn-.85],[next+1.4,rn+1.0],[next-.4,rn+2.15],[next-1.9,rn+1.55],[next-3.2,rn-.25],
      ],
      enamel,
    );
  }
  drum(
    [
      [52, 46],
      [49, 50],
      [45, 49],
      [43, 46],
      [43, 1],
    ],
    enamel,
  );
  rod([sx(53) - 35, 53, -120], [132, 55, -108], 2.6, bronze);
  relief("sun", -105);
  function boss(x,y,z,rx,ry,rz,m,projection){
    const geo=new T.SphereGeometry(1,44,22);
    geo.scale(rx,ry,rz);geo.translate(...pt(x,y,z).toArray());return add(geo,m,projection);
  }
  // Courses wrap each flared tower foot. Their recessed, staggered joints also
  // read from the side elevations, where the glazed shaft is seen against stone.
  for (const [cx,cz,base,neck] of [[164,-126,36,33],[678,-88,32,30.5]]) {
    const shades = [0xd4a391,0xdbad99,0xd9a895,0xe0b5a2].map(c=>surface(c));
    for (let row=0;row<4;row++) {
      const top=458-(row+1)*6.4, bottom=top+6.0, count=15;
      for (let i=0;i<count;i++) {
        grid((u,v)=>{
          const a=TAU*(i+row*.5+.018+.964*u)/count;
          const y=lerp(bottom,top,v);
          const radius=lerp(base+1.5,neck+.9,(458-y)/25.6)+.55*sine(u)*sine(v);
          return [cx+radius*Math.sin(a),y,cz+radius*Math.cos(a)];
        },6,3,shades[(3*i+row)%4]);
      }
    }
    turn(cx,cz,[[434,neck+.7],[432,neck+1.75],[430.5,neck+.5]],clay);
  }
  // The sun and clock each have a round back and a raised face when viewed from the path.
  boss(130,56,-102,15.5,15.1,8.0,bronze);
  boss(130,56,-98,14.0,14.2,4.8,painted,front);

  // Clock tower merges with a flared plinth; its crown is pierced through both faces.
  turn(
    678,
    -88,
    [
      [459, 32],
      [453, 31],
      [296, 23],
      [282, 24],
      [268, 20],
      [199, 18],
      [188, 20],
      [161, 18],
    ],
    painted,
    stucco,
  );
  turn(
    678,
    -88,
    [
      [197, 20],
      [188, 20],
      [160, 20],
    ],
    painted,
    front,
  );
  for (const [y, w] of [
    [276, 25],
    [197, 23],
  ])
    turn(
      678,
      -88,
      [
        [y + 3, w],
        [y, w + 1.9],
        [y - 3, w],
      ],
      enamel,
    );
  rod([678, 176, -88], [678, 134, -81], 7, enamel);
  const dialStart=parts.children.length,dialX=677,dialY=136;
  boss(dialX,dialY,-82,34,32,12,enamel);
  relief("clock", -77);
  boss(dialX,dialY,-69,26.3,24.7,4.1,painted,front);
  seam(u=>{const a=u*TAU;return [dialX+27.4*Math.sin(a),dialY+25.9*Math.cos(a),-68.3]},1.55,enamel,48);
  for(const part of parts.children.slice(dialStart)){
    const g=part.geometry,p=g.attributes.position;
    for(let j=0;j<p.count;j++)p.setZ(j,p.getZ(j)-.33*(p.getX(j)+center-dialX));
    g.computeVertexNormals();
  }
  // Mirror the enamel face into the rear bezel; the clock reads from either gallery.
  const reverseDial=(X,Y)=>[2*dialX-X,Y];
  boss(dialX,dialY,-96,26.3,24.7,4.1,painted,reverseDial);
  seam(u=>{const a=u*TAU;return [dialX+27.4*Math.sin(a),dialY+25.9*Math.cos(a),-97.4]},1.55,enamel,48);
  // A second dial faces the side path, on the other side of the corner housing.
  const flank=carvedGeometry("clock",center,ground,-77),pivot=pt(dialX,dialY,-77);
  flank.translate(-pivot.x,-pivot.y,-pivot.z);
  flank.scale(.88,.93,.70);flank.rotateY(Math.PI*.43);
  flank.translate(pivot.x+13,pivot.y,pivot.z-8);
  add(flank,painted);
  function spire(x, z, top, base, rad) {
    const fn = (u, v) => {
      const a = u * TAU,
        r = rad * (Math.max(0, 1-v)**1.40 + .083*Math.exp(-v*18)) + 1.4;
      return [
        x + r * Math.sin(a),
        base - (base - top) * v,
        z + r * Math.cos(a),
      ];
    };
    tiles(fn, TAU * rad, base - top);
    turn(x,z,[[base+2,rad*.99],[base+1,rad*1.06],[base-1.4,rad*1.08],[base-3.2,rad*1.01]],enamel);
    boss(x,top-3,z,2.15,3.05,2.15,bronze);
    rod([x, top + 2, z], [x, top - 6, z], 1.8, bronze, 0.7);
  }
  for (const [x, z] of [
    [631, -65],
    [177, -6],
  ]) {
    const turretStart=parts.children.length;
    turn(
      x,
      z,
      [
        [459, 20],
        [452, 20],
        [291, 16],
        [278, 17],
        [272, 18],
        [250, 18],
        [238, 17],
        [224, 15],
        [219, 15],
      ],
      painted,
      stucco,
    );
    for (let k = 0; k < 8; k++) {
      const a = (k * TAU) / 8;
      rod(
        [x + 18 * Math.sin(a), 273, z + 18 * Math.cos(a)],
        [x + 17 * Math.sin(a), 237, z + 17 * Math.cos(a)],
        1.9,
        enamel,
      );
    }
    for (const y of [279, 252, 228])
      turn(
        x,
        z,
        [
          [y + 2, 21],
          [y, 22],
          [y - 2, 20],
        ],
        enamel,
      );
    turn(
      x,
      z,
      [
        [238, 19],
        [232, 19.5],
        [231, 19],
      ],
      painted,
      front,
    );
    spire(x, z, 185, 233, 21);
    if(x<400){
      // The roof of the west oriel reaches above the side eave in the side elevation.
      // Widen the lower shaft and stretch the neck, keeping the base on its footing.
      for(const mesh of parts.children.slice(turretStart)){
        const geo=mesh.geometry,points=geo.attributes.position;
        for(let j=0;j<points.count;j++){
          const drawingY=ground-points.getY(j);
          const lift=drawingY>233 ? 58*T.MathUtils.smoothstep(459-drawingY,0,226)
            : 58+44*T.MathUtils.smoothstep(233-drawingY,0,48);
          points.setY(j,points.getY(j)+lift);
          const inward=T.MathUtils.smoothstep(350-drawingY,0,117);
          points.setX(j,x-center+31*inward+(points.getX(j)-x+center)*(1.31-.60*inward));
          points.setZ(j,z+(points.getZ(j)-z)*1.39);
        }
        geo.computeVertexNormals();
      }
    }
  }
  function pod(x, z, isLeft) {

    turn(
      x,
      z,
      [
        [426, 18],
        [424, 23],
        [418, 29],
        [380, 33],
        [367, 32],
      ],
      painted,
      stucco,
    );
    // The porter's cottages have glazed casements all the way around the curved
    // wall. Only the door panel faces forward; the side view has two tiny lights.
    const pane=surface(0x94734c);pane.emissive.setHex(0xd98d41);pane.emissiveIntensity=.32;
    pane.userData={architecturalGlass:true,dayEmission:.20,nightEmission:1.35};
    for(let j=0;j<6;j++){
      const a=j*TAU/6,ca=Math.cos(a),sa=Math.sin(a);
      const local=(u,y,extra=0)=>{
        const r=33-.108*Math.max(0,y-380)+extra;
        return [x+sa*r+ca*u,y,z+ca*r-sa*u];
      };
      if(j===0){
        const border=[[-7,418],[-7,411],[-6,405],[0,402],[6,405],[7,411],[7,418]];
        curve(border.map(([u,h])=>local(u,h,1.1)),1.25,enamel);
        grid((u,v)=>local((u-.5)*12,417-v*(11+3*sine(u)),.9),12,6,enamel);
        // A casement and a rose enamel heart flank the door of each hanging cottage.
        grid((u,v)=>local(-13+(u-.5)*11,389-v*(10+1.5*sine(u)),.0),10,5,pane);
        curve([[-19,389],[-19,381],[-17,378],[-11,377],[-7,379],[-7,388],[-19,389]].map(([u,h])=>local(u,h,1.3)),1.55,enamel);
        rod(local(-13,378,1.35),local(-13,388,1.35),.9,enamel);
        const medallion=heart(0,0,11,12);
        const outline=medallion.getSpacedPoints(25).map(q=>local(13+q.x,389-q.y,.50));
        curve(outline,1.42,clay);
        grid((u,v)=>{const q=medallion.getPointAt(u);return local(13+q.x*v,383+(-q.y+6)*v,.69);},8,28,surface(0xc68181));
      }else{
        grid((u,v)=>local((u-.5)*12,382-v*(10+2.3*sine(u)),.5),12,5,pane);
        curve([[-6.4,382],[-6.4,375],[-4.1,371],[0,370.2],[4.1,371],[6.4,375],[6.4,382]].map(([u,h])=>local(u,h,1.5)),1.3,enamel);
        rod(local(-6.4,382,1.5),local(6.4,382,1.5),1.3,enamel);
        rod(local(0,381,1.4),local(0,371,1.4),.86,enamel);
      }
    }
    turn(x,z,[[427,14],[426,20],[424,23],[422.4,25.3],[420.9,25.3],[419.8,24.6]],bronze);
    turn(x,z,[[421,24.8],[420.2,26.5],[418.8,27.2],[417.4,27.9]],enamel);
    spire(x, z, 307, 367, 34);
    turn(
      x,
      z,
      [
        [368, 32],
        [365, 36],
        [362, 33],
      ],
      enamel,
    );
    const rear = z < 0,
      anchor = rear ? (isLeft ? 166 : 678) : isLeft ? 190 : 611,
      beamZ = rear ? (isLeft ? -126 : -88) : 154;
    rod([anchor, 277, beamZ], [anchor, 273, z], 3.2);
    curve(
      [
        [anchor, 297, beamZ],
        [anchor, 283, (beamZ + z) / 2],
        [anchor, 273, z],
      ],
      2.1,
      bronze,
    );
    const tip = isLeft ? -1 : 1;
    rod([x - 4 * tip, 274, z], [x + 4 * tip, 274, z], 3.8, bronze, 4.1);
    for (const f of [0.22, 0.78]) {
      const bx = T.MathUtils.lerp(anchor, x, f);
      rod([bx, 274, z - 3.3], [bx, 274, z + 3.3], 4.1, bronze);
    }
    curve(
      [
        [anchor, 302, beamZ],
        [anchor + tip * 4, 293, (beamZ + z) * 0.5],
        [anchor + (x - anchor) * 0.44, 279, z],
        [x, 274, z],
      ],
      2.6,
      enamel,
    );
    rod([anchor, 273, z], [x, 274, z], 3.1);
    curve(
      [
        [anchor, 297, beamZ],
        [anchor + (x - anchor) * 0.4, 280, (beamZ + z) * 0.5],
        [x, 274, z],
      ],
      1.9,
      bronze,
    );
    for (let i = 0; i < 3; i++) {
      const a = ((i + 0.15) * TAU) / 3,
        A = pt(x, 278, z),
        B = pt(x + 32 * Math.sin(a), 361, z + 32 * Math.cos(a)),
        q = new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          A.clone().sub(B).normalize(),
        );
      for (let j = 0; j < 23; j++) {
        const geom = new T.TorusGeometry(1.6, 0.37, 5, 10);
        geom.scale(0.77, 1.21, 1);
        geom.rotateY(j % 2 ? 1.15 : 0.08);
        geom.applyQuaternion(q);
        geom.translate(
          ...A.clone()
            .lerp(B, j / 22)
            .toArray(),
        );
        add(geom, bronze);
      }
    }
  }
  const cottageDepths=[226,-232];
  for (const z of cottageDepths) {
    pod(104, z, true);
    pod(724, z, false);
  }
  for(const [x,end,sign] of [[104,161,-1],[724,654,1]]){
    // The gallery wraps outboard of the circular foundations on its way to the side door.
    const bridge=(t,side,rail=0)=>[
      lerp(x,end,t)+sign*25*sine(t)+side*8.8,
      416-18*t+2.8*sine(t)-rail,
      lerp(cottageDepths[1]+17,-70,t)
    ];
    grid((u,v)=>bridge(u,2*v-1),36,3,clay);
    for(const side of [-1,1]){
      seam(t=>bridge(t,side,-1.5),2.1,clay,20);
      seam(t=>bridge(t,side,13.5),1.85,enamel,20);
      for(let j=0;j<=9;j++){
        const t=j/9,cap=bridge(t,side,13.9);
        rod(bridge(t,side,0),cap,1.45,enamel);
        if(j%2===0)boss(...cap,2,2.4,2,bronze);
      }
    }
  }
  // Balcony boards and balusters break the rear silhouette in three dimensions.
  const rearY = (x) => 395 - 26 * Math.exp(-((x - 400) ** 2) / 4200);
  for (const [a, b] of [
    [198, 363],
    [438, 604],
  ]) {
    grid(
      (u, v) => {
        const x = a + (b - a) * u;
        return [x, rearY(x), -158 - 23 * v];
      },
      32,
      2,
      clay,
    );
    const rail = Array.from({ length: 18 }, (_, i) => {
      const x = a + ((b - a) * i) / 17;
      return [x, rearY(x) - 18, -181];
    });
    curve(rail, 2.4);
    curve(
      rail.map(([x, y, z]) => [x, y + 18, z]),
      2.6,
    );
    for (let i = 0; i <= 14; i++) {
      const x = a + ((b - a) * i) / 14,
        y = rearY(x);
      rod([x, y, -181], [x, y - 18, -181], 1.3);
    }
  }
  relief("blue", 67, friendBack.blue);
  relief("pink", 80, friendBack.pink);
  relief("crown", 169);
  // The portal is built from individual tapered voussoirs so the mortar joints
  // remain visible from the path when either leaf swings into the porch.
  const archPoint = (angle, rx, ry) => [
    482 + rx * Math.cos(angle),
    434 - ry * Math.sin(angle),
  ];
  for (const [inner, outer, low, high, count, projectionDepth] of [
    [28.5, 45, 33, 45, 13, 4.8],
    [46, 52, 45.8, 50.5, 17, 6.5],
  ]) {
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI) / count + 0.011,
        b = ((i + 1) * Math.PI) / count - 0.011,
        m = (a + b) * 0.5;
      slab(
        shape([
          archPoint(a, inner, low),
          archPoint(m, inner, low),
          archPoint(b, inner, low),
          archPoint(b, outer, high),
          archPoint(m, outer, high),
          archPoint(a, outer, high),
        ]),
        163,
        projectionDepth,
        painted,
      );
    }
    for (const sign of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const y = 434 + i * 8.3,
          r = outer + i * 0.44;
        slab(
          shape([
            [482 + sign * inner, y],
            [482 + sign * r, y],
            [482 + sign * (r + 0.44), y + 7.8],
            [482 + sign * inner, y + 7.8],
          ]),
          163,
          projectionDepth,
          painted,
        );
      }
  }
  // Three shallow limestone threshold stones follow the curve of the open portal.
  for (let n=0;n<3;n++) {
    const nose=172+7*n,half=34+2.6*n,y=456.4+.8*n;
    const stone = surface([0xc7a18c,0xd7b39d,0xddbaa4][n]);
    grid((u,v)=>[(482+(u-.5)*2*half), y, nose-9+v*(9+2.7*sine(u))],24,3,stone);
    grid((u,v)=>[482+(u-.5)*2*half,y+v*1.15,nose+2.7*sine(u)],24,2,stone);
  }
  // Leave the back of the porch open for the transition into the salon.
  for (const x of [453, 511])
    grid((u, v) => [x, 459 - 60 * v, 117 + 43 * u], 4, 4, shadow);
  // Material batches keep a park full of hand-built little parts affordable.
  parts.updateMatrixWorld(true);
  const buckets = new Map();
  for (const o of parts.children) {
    const g = staticPart(o.geometry);
    if(o.material.bumpMap===grain)stoneUV(g);
    if (!g.attributes.uv)
      g.setAttribute(
        "uv",
        new T.Float32BufferAttribute(
          new Float32Array(g.attributes.position.count * 2),
          2,
        ),
      );
    const key = o.material.uuid;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(g);
  }
  for (const [key, geoms] of buckets) {
    const o = parts.children.find((p) => p.material.uuid === key),
      mesh = new T.Mesh(mergeStaticGeometry(geoms), o.material);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    geoms.forEach((g) => g.dispose());
  }
  parts.children.forEach((o) => o.geometry.dispose());
  const hinges = [];
  for (const sign of [-1, 1]) {
    const hinge = 482 + 28 * sign,
      outline = new T.Shape();
    outline.moveTo(482, -459);
    outline.lineTo(hinge, -459);
    outline.lineTo(hinge, -429);
    for (let k = 0; k <= 24; k++) {
      const a = (k * Math.PI) / 48;
      outline.lineTo(482 + sign * 28 * Math.cos(a), -429 + 28 * Math.sin(a));
    }
    outline.closePath();
    const g = new T.ExtrudeGeometry(outline, { depth: 3, bevelEnabled: false });
    g.translate(-center, ground, 0);
    const h = new T.Group();
    stoneUV(g);
    const o = add(g, painted, front, h);
    o.position.x = -(hinge - center);
    const knob = new T.Mesh(new T.SphereGeometry(3.05, 18, 10), bronze);
    knob.position.set(482 + sign * 6 - hinge, 25, 5.2);
    h.add(knob);
    h.position.set(hinge - center, 0, 157);
    root.add(h);
    hinges.push(h);
  }
  const model = new T.Group();
  root.scale.setScalar(1 / S);
  model.add(root);
  model.userData.cameraObstacles = [
    ...[104, 724].flatMap((x) => cottageDepths.map((z) => [x, z, 40])),
    [164, -126, 46],
    [678, -88, 34],
  ].map(([x, z, r]) => [(x - center) / S, z / S, r / S]);
  let target = 0,
    phase = 0;
  const pose = () => {
    hinges.forEach(
      (h, i) =>
        (h.rotation.y = (i ? -1 : 1) * 1.57 * phase * phase * (3 - 2 * phase)),
    );
    model.userData.doorOpenAmount = phase;
  };
  model.userData.setDoor = (on, immediate = false) => {
    target = on ? 1 : 0;
    if (immediate) {
      phase = target;
      pose();
    }
  };
  model.userData.update = (dt) => {
    if (phase !== target) {
      phase +=
        Math.sign(target - phase) *
        Math.min(Math.abs(target - phase), dt / 0.85);
      pose();
    }
  };
  pose();
  return model;
}
