import {stairCenter,stairStart,stairTurn,landingHeight} from "./salon-navigation.js";
import {makeSalonLoft} from "./salon-loft.js";
import {walkSurface,transferWalkSurfaces} from "./walk-surfaces.js";
import {
  T,
  TAU,
  pt,
  paint,
  glazing,
  palette as P,
  add,
  part,
  block,
  oval,
  turned,
  band,
  wire,
  stick,
  plate,
  path2,
  arch,
  heart,
  trim,
  grid,
  bake,
} from "./landmark-craft.js";
import { makeSalonFurniture } from "./salon-furniture.js";

import { parquet } from "./salon-floor.js";
const plaster = () => paint("#d6a196", "sitting-plaster", 3),
  border = () => paint("#c6977c", "petal-stone", 2);
function holeInWall(width, height, cutouts) {
  const shape = path2([
    [-width / 2, 0],
    [width / 2, 0],
    [width / 2, height],
    [-width / 2, height],
  ]);
  for (const [s, x, y] of cutouts) {
    const path = new T.Path();
    s.getPoints(42).forEach((q, i) =>
      i ? path.lineTo(q.x + x, q.y + y) : path.moveTo(q.x + x, q.y + y),
    );
    path.closePath();
    shape.holes.push(path);
  }
  return shape;
}
function ovalPath(w, h) {
  const s = new T.Shape();
  s.absellipse(0, h / 2, w / 2, h / 2, 0, TAU);
  return s;
}
function wallLight(g, x, y, z) {
  const sub = part(g, x, y, z),
    glass = glazing("#ffcf85", 1.85);
  oval(sub, P.brassDark, 0, 0, 0, 0.13, 0.245, 0.055);
  wire(
    sub,
    P.brass,
    [
      [0, -0.14, 0.03],
      [0, -0.04, 0.23],
      [0, 0.12, 0.29],
    ],
    0.041,
  );
  turned(
    sub,
    P.brassDark,
    0,
    0.09,
    0.28,
    [
      [0.045, 0],
      [0.1, 0.04],
      [0.088, 0.09],
      [0.057, 0.12],
    ],
    14,
  );
  turned(
    sub,
    glass,
    0,
    0.195,
    0.28,
    [
      [0.145, 0],
      [0.18, 0.035],
      [0.13, 0.19],
      [0.084, 0.28],
    ],
    14,
  );
  for (let j = 0; j < 8; j++) {
    const a = (j * TAU) / 8;
    stick(
      sub,
      P.brass,
      [0.17 * Math.sin(a), 0.23, 0.28 + 0.17 * Math.cos(a)],
      [0.083 * Math.sin(a), 0.472, 0.28 + 0.083 * Math.cos(a)],
      0.009,
      0.008,
      5,
    );
  }
  band(sub, P.brass, 0, 0.223, 0.28, 0.172, 0.014);
  oval(sub, P.brass, 0, 0.504, 0.28, 0.032, 0.048, 0.032);
}
function casing(g, s, x, y, z, r) {
  trim(g, P.walnut, s, x, y, z - 0.04, r * 1.35);
  trim(g, border(), s, x, y, z + 0.018, r);
  trim(g, P.aqua, s, x, y, z + 0.081, r * 0.34);
}
function bayWindow(g, x, y, z, w, h, curtains = false) {
  const frame = part(g, x, y, z),
    s = ovalPath(w, h);
  // A recessed exterior view sits behind a physically modeled casement.
  oval(
    frame,
    paint("#d5c8ae", "garden-through-glass"),
    0,
    h * 0.5,
    -0.295,
    w * 0.495,
    h * 0.493,
    0.035,
  );
  const glint = glazing("#ffe4aa", 1.48);
  glint.transparent = true;
  glint.opacity = 0.15;
  plate(frame, glint, s, 0.012, 0, 0, -0.17, 0);
  casing(frame, s, 0, 0, 0, 0.108);
  for (const sign of [-1, 1])
    wire(
      frame,
      P.jade,
      [
        [0, h * 0.17, -0.035],
        [sign * w * 0.092, h * 0.42, 0.018],
        [sign * w * 0.163, h * 0.63, 0.023],
        [sign * w * 0.24, h * 0.79, -0.009],
      ],
      0.043,
    );
  wire(
    frame,
    P.jade,
    [
      [0, 0.077, 0],
      [0, h * 0.54, 0.01],
      [0, h - 0.066, 0],
    ],
    0.051,
  );
  wire(
    frame,
    P.jade,
    [
      [-w * 0.48, h * 0.49, 0.008],
      [0, h * 0.43, 0.011],
      [w * 0.48, h * 0.49, 0.008],
    ],
    0.048,
  );
  block(frame, P.aqua, 0, -0.122, 0.1, w + 0.46, 0.17, 0.71, 0.065);
  if (curtains) {
    const velvet = paint("#d59990", "sitting-plaster", 2);
    // The two scalloped valances meet above the casement, with gathers at their ends.
    for (const side of [-1,1]) {
      const hem = u => h + .22 - .28*Math.sin(Math.PI*u)**.72;
      grid(frame, velvet, 12, 32, (u,v) => [
        side * w*.62*u,
        h+.26 + v*(hem(u)-h-.26),
        .22 + .055*Math.cos(u*11*Math.PI)*v + .07*Math.sin(Math.PI*u)
      ]);
      wire(frame, P.brassDark, Array.from({length:25}, (_,i) => {
        const u=i/24;
        return [side*w*.62*u,hem(u),.23+.055*Math.cos(u*11*Math.PI)+.07*Math.sin(Math.PI*u)];
      }),.013);
    }
    for (const sign of [-1, 1]) {
      grid(frame, velvet, 22, 16, (u, v) => {
        const edge = 0.32 + 0.24 * Math.cos(v * TAU + 0.18),
          width =
            0.29 +
            0.28 * v ** 1.2 -
            0.25 * Math.exp(-((v - 0.68) ** 2) / 0.012);
        return [
          sign * (w / 2 + 0.05 + (u - 0.62) * width + edge * 0.17),
          h + 0.26 - v * (h + 0.32) + 0.054 * Math.cos(u * 7 * Math.PI) * v,
          0.105 +
            0.1 * Math.cos(u * 7 * Math.PI) +
            0.18 * Math.sin(v * Math.PI),
        ];
      });
      wire(
        frame,
        P.brass,
        [
          [sign * (w * 0.51 - 0.1), h * 0.37, 0.1],
          [sign * (w * 0.51 + 0.03), h * 0.31, 0.26],
          [sign * (w * 0.51 + 0.23), h * 0.34, 0.15],
        ],
        0.029,
      );
      turned(
        frame,
        P.brass,
        sign * (w * 0.51 + 0.22),
        h * 0.33 - 0.17,
        0.18,
        [
          [0.052, 0],
          [0.068, -0.1],
          [0.004, -0.18],
        ],
        10,
      );
    }
    stick(
      frame,
      P.walnut,
      [-w * 0.62, h + 0.27, 0.06],
      [w * 0.62, h + 0.27, 0.06],
      0.049,
    );
  }
}
function archBlocks(g, shapeWidth, shapeHeight, x, y, z) {
  const r = shapeWidth / 2,
    cy = shapeHeight - r;
  for (const s of [-1, 1])
    for (let j = 0; j < 5; j++)
      block(
        g,
        border(),
        x + s * (r + 0.115),
        y + (cy * (j + 0.5)) / 5,
        z,
        0.2,
        cy / 5 - 0.01,
        0.27,
        0.021,
      );
  for (let j = 0; j < 14; j++) {
    const angle = ((j + 0.5) * Math.PI) / 14;
    const o = block(
      g,
      j === 7 ? P.ivory : border(),
      x + (r + 0.099) * Math.cos(angle),
      y + cy + (r + 0.099) * Math.sin(angle),
      z,
      0.225,
      ((r + 0.1) * Math.PI) / 14 - 0.008,
      0.3,
      0.024,
    );
    o.rotation.z = angle;
  }
}
function staircase(g,ceiling) {
  const center = pt(stairCenter[0], 0, stairCenter[1]),
    steps = 15,
    hardwood = paint("#a57d53", "sitting-plaster", 2);
  const landingPlaster = paint("#d5a88b", "sitting-plaster", 2);
  const back=part(g,7.06,0,-10);
  const wall=plaster(), windowCut=ovalPath(1.65,1.48);
  plate(back,wall,holeInWall(6.32,5.72,[[windowCut,1.23,3.31]]),.15,0,0,-.1,.012);
  bayWindow(back,1.23,3.31,0,1.65,1.48,true);
  for(const x of [-3.18,3.18]){
    if(x<0)block(back,wall,x,2.85,1.58,.17,5.7,3.23);
    else {
      block(back,wall,x,1.30,1.58,.17,2.6,3.23);
      block(back,wall,x,5.39,1.58,.17,.62,3.23);
      block(back,wall,x,3.86,2.53,.17,2.52,1.31);
    }
    block(back,P.jade,x,5.47,1.58,.23,.14,3.28);
  }
  block(back,wall,1.4,2.85,3.11,3.5,5.7,.18);
  block(back,wall,-1.86,4.87,3.11,2.98,1.68,.18);
  block(ceiling,P.ivory,7.06,5.75,-8.48,6.5,.22,3.42);
  for(const y of [2.74,5.45])block(back,P.jade,0,y,.045,6.24,.095,.14,.02);
  const tread = (a, r, h) => [
    center.x + Math.cos(a) * r,
    h,
    center.z + Math.sin(a) * r,
  ];
  const lower = stairStart;
  for (let i = 0; i < steps; i++) {
    const a = lower + i * stairTurn,
      b = a + 0.15,
      h = 0.12 + 0.177 * i;
    const sh = new T.Shape();
    sh.moveTo(0.5 * Math.cos(a), -0.5 * Math.sin(a));
    sh.absarc(0, 0, 0.5, -a, -b, true);
    sh.lineTo(1.97 * Math.cos(b), -1.97 * Math.sin(b));
    sh.absarc(0, 0, 1.97, -b, -a, false);
    sh.closePath();
    const step = plate(
      g,
      hardwood,
      sh,
      0.135,
      center.x,
      h - 0.135,
      center.z,
      0.012,
    );
    step.rotation.x = -Math.PI / 2;
    walkSurface(g,step);
    const lip = [
      tread(a, 0.5, h + 0.014),
      tread(a, 1.22, h + 0.014),
      tread(a, 1.975, h + 0.014),
    ];
    wire(g, P.jade, lip, 0.035);
    if (i % 2 === 0) {
      const p = tread(a, 0.57, h);
      turned(
        g,
        P.walnut,
        p[0],
        h,
        p[2],
        [
          [0.055, 0],
          [0.057, 0.12],
          [0.032, 0.21],
          [0.05, 0.36],
          [0.037, 0.59],
          [0.06, 0.69],
        ],
        12,
      );
    }
  }
  const rail = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    rail.push(tread(lower + t * 2.15, 0.57, 0.86 + t * 2.62));
  }
  wire(g, P.brass, rail, 0.067);
  const p = tread(lower, 0.57, 0);
  turned(
    g,
    P.aqua,
    p[0],
    0,
    p[2],
    [
      [0.14, 0],
      [0.14, 0.13],
      [0.1, 0.24],
      [0.08, 0.64],
      [0.115, 0.76],
      [0.078, 0.88],
    ],
    18,
  );
  oval(g, P.brass, p[0], 0.96, p[2], 0.102, 0.125, 0.102);
  // The boxed stringer follows the spiral and closes the gap under every tread.
  for (const radius of [0.51, 1.95]) {
    grid(g, hardwood, 2, 44, (u,v) =>
      tread(lower + u * 2.19, radius, Math.max(0, .11 + 2.65*u - .28*v)));
  }
  const end=lower+14*stairTurn+.15;
  const inner=tread(end,.50,landingHeight),outer=tread(end,1.97,landingHeight);
  const landing=new T.Shape();
  const outline=[[inner[0],inner[2]],[outer[0],outer[2]],[outer[0],-9.93],[10.15,-9.93],[10.15,-7.73],[inner[0],-7.73]];
  outline.forEach(([x,z],i)=>i?landing.lineTo(x,-z):landing.moveTo(x,-z));landing.closePath();
  const slab=plate(g,hardwood,landing,.18,0,landingHeight-.18,0,.008);
  slab.rotation.x=-Math.PI/2;walkSurface(g,slab);
  for(let x=6.62;x<10.1;x+=.36) block(g,P.walnut,x,landingHeight+.006,-8.83,.012,.011,2.17);
  for(let x=6.58;x<10.14;x+=.43)block(g,P.jade,x,landingHeight+.36,-7.74,.055,.72,.055,.012);
  block(g,P.brass,8.32,landingHeight+.74,-7.74,3.68,.085,.089,.02);
  wallLight(back,-2.42,2.32,.15);

}
function hearth(g, x, flames) {
  const f = part(g, x, 0, 0.04);
  const fire = part(flames, 8.02, 0, x, -Math.PI / 2);
  block(f, border(), 0, 0.12, 0.16, 2.19, 0.23, 0.91, 0.083);
  plate(f, paint("#49382e"), arch(1.43, 1.54), 0.16, 0, 0.19, -0.1, 0.012);
  archBlocks(f, 1.53, 1.56, 0, 0.2, 0.18);
  const hood=new T.Shape();
  hood.moveTo(-1.04,1.68);hood.bezierCurveTo(-.87,1.77,-.48,1.92,-.34,2.16);
  hood.quadraticCurveTo(0,2.34,.34,2.16);hood.bezierCurveTo(.51,1.92,.87,1.77,1.04,1.68);hood.closePath();
  plate(f,P.aqua,hood,.27,0,0,.07,.053);
  wire(f,P.jade,[[-1.04,1.68,.42],[-.62,1.87,.43],[0,2.21,.43],[.62,1.87,.43],[1.04,1.68,.42]],.043);
  for(const side of [-1,1]){
    oval(f,border(),side*.12,2.39,.22,.077,.223,.07).rotation.z=-side*.33;
    oval(f,P.rose,side*.12,2.39,.279,.038,.153,.029).rotation.z=-side*.33;
  }
  trim(f,P.brass,heart(.24,.22),0,1.86,.385,.026);
  for (let k = 0; k < 6; k++) {
    const xx = (k - 2.5) * 0.16,
      a = k * 0.75;
    stick(
      f,
      paint("#5c4738"),
      [xx - 0.12, 0.33, 0.21],
      [xx + 0.17, 0.32, 0.5],
      0.085,
    );
    for (const core of [false, true]) {
      const flameMaterial = paint(core ? "#ffe09b" : "#f5a04a");
      if (!flameMaterial.userData.ember) {
        flameMaterial.emissive.set(core ? "#ffb132" : "#ff711e");
        flameMaterial.emissiveIntensity = core ? 1.15 : 0.83;
        flameMaterial.userData.ember = true;
      }
      const height = (0.45 + 0.11 * Math.cos(a)) * (core ? 0.61 : 1),
        r = core ? 0.066 : 0.094;
      grid(fire, flameMaterial, 10, 12, (u, v) => {
        const angle = TAU * u,
          rad = r * (0.32 + 0.83 * Math.sin(Math.PI * v) ** 0.83) * (1 - v);
        const bend = Math.sin(v * 3.2 + a) * v * 0.074;
        return [
          xx + Math.cos(angle) * rad + bend,
          0.31 + v * height + (core ? 0.012 : 0),
          0.31 + (core ? 0.064 : 0) + Math.sin(angle) * rad * 0.7,
        ];
      });
    }
  }
  for (let j = -2; j < 3; j++)
    stick(
      f,
      P.brassDark,
      [j * 0.22, 0.37, 0.51],
      [j * 0.22, 0.65, 0.53],
      0.022,
    );
  stick(f, P.brassDark, [-0.6, 0.49, 0.52], [0.6, 0.49, 0.52], 0.027);
}
export function makeCastleRoom() {
  const g = new T.Group(),
    floor = part(g);
  parquet(floor);
  const nearWalls = new T.Group(),
    ceiling = new T.Group(),
    flames = new T.Group();
  const north = part(g, 0, 0, -6.85),
    east = part(g, 8.02, 0, 0, -Math.PI / 2),
    west = part(nearWalls, -8.02, 0, -2.625, Math.PI / 2),
    front = part(nearWalls, -5.401, 0, 4.247, Math.PI * 0.753),
    south = part(nearWalls, 1.405, 0, 6.9, Math.PI),
    eastWall = part(east, -1.2, 0, 0);
  // The stair and window ends of the back wall turn into the wings with a plaster cove.
  for(const side of [-1,1]){
    const arc=(u,y,inset=0)=>{const a=u*Math.PI/2,r=1.06-inset;
      return [side*(6.96+r*Math.sin(a)),y,-5.77-r*Math.cos(a)];};
    grid(g,plaster(),4,32,(u,v)=>arc(u,v*4.05));
    for(const [h,r,m] of [[.14,.12,P.deep],[.28,.042,P.aqua],[3.76,.045,P.brassDark],[3.90,.14,P.deep]]){
      wire(g,m,Array.from({length:23},(_,k)=>arc(k/22,h,.08)),r);
    }
  }
  const doorCenter = 0.66;
  const cutStair = arch(2.62, 3.35),
    exit = arch(2.09, 3.0),
    win = ovalPath(1.79, 1.98),
    lightwell = ovalPath(1.23, 1.47);
  for (const [wall, w, cuts] of [
    [
      north,
      16.1,
      [
        [cutStair, 5.43, 0.003],
        [win, -5.68, 1.15],
      ],
    ],
    [eastWall, 11.38, [[lightwell, 4.21, 1.47]]],
    [west, 8.45, [[lightwell, 1.57, 1.47]]],
    [front, 7.47, [[exit, doorCenter, 0.01]]],
    [south, 8.45, []],
  ]) {
    plate(wall, plaster(), holeInWall(w, 4.05, cuts), 0.17, 0, 0, -0.2, 0.017);
    for (const [y, h, d, m] of [
      [0.1, 0.2, 0.2, P.deep],
      [0.235, 0.065, 0.13, border()],
      [3.86, 0.21, 0.29, P.deep],
      [3.7, 0.06, 0.24, P.brassDark],
    ]) {
      if (y < 0.3 && (wall === north || wall === front)) {
        const c = wall === north ? 5.43 : doorCenter,
          r = wall === north ? 1.36 : 1.095;
        for (const [a, b] of [
          [-w / 2, c - r],
          [c + r, w / 2],
        ])
          block(wall, m, (a + b) / 2, y, 0.018, b - a, h, d, 0.02);
      } else block(wall, m, 0, y, 0.018, w, h, d, 0.02);
    }
    for (const k of [-1, 1]) {
      const xx = k * (w / 2 - 0.11);
      block(wall, border(), xx, 1.99, -0.01, 0.22, 3.95, 0.19, 0.035);
      block(wall, P.aqua, xx, 3.68, 0.07, 0.37, 0.27, 0.29, 0.043);
    }
  }
  casing(north, cutStair, 5.43, 0.012, 0.1, 0.118);
  archBlocks(north, 2.69, 3.4, 5.43, 0.004, 0.15);
  for (const s of [-1, 1]) {
    const ear = oval(
      north,
      P.ivory,
      5.43 + s * 0.105,
      3.63,
      0.122,
      0.076,
      0.189,
      0.068,
    );
    ear.rotation.z = -s * 0.44;
  }
  staircase(g,ceiling);
  wallLight(north, 5.62, 2.63, -1.94);
  bayWindow(north, -5.68, 1.15, 0.0, 1.79, 1.98, true);
  bayWindow(east, 3.01, 1.47, 0, 1.23, 1.47);
  hearth(east, -2.28, flames);
  bayWindow(west, 1.57, 1.47, 0, 1.23, 1.47);
  const entry = part(
    g,
    front.position.x,
    0,
    front.position.z,
    front.rotation.y,
  );
  archBlocks(entry, 2.12, 3.06, doorCenter, 0.005, 0.09);
  plate(entry, P.deep, exit, 0.12, doorCenter, 0.025, -0.14);
  const exterior = part(entry,doorCenter,.025,-.165,Math.PI);
  const insideFace=part(entry,doorCenter,.025,.02);
  for(const face of [insideFace,exterior]){
    const window=heart(1.43,1.15);
    plate(face,glazing("#ffdd91",.88),window,.027,0,1.52,.03);
    trim(face,P.aqua,window,0,1.52,.083,.083);
    stick(face,P.deep,[0,1.53,.118],[0,2.57,.118],.041);
    stick(face,P.deep,[-.55,2.14,.118],[.55,2.14,.118],.04);
    for(const sign of [-1,1])oval(face,P.brass,sign*.18,1.10,.073,.075,.079,.062);
    for(const x of [-.73,-.48,.48,.73])stick(face,P.deep,[x,.14,.021],[x,1.42,.021],.012);
  }
  const stoop=turned(exterior,paint("#946947","sitting-plaster",2),0,-.2,.40,[[1.12,0],[1.20,.05],[1.19,.16],[1.14,.20]],50);
  stoop.scale.z=.85;
  archBlocks(exterior,2.10,2.99,0,0,.06);
  trim(exterior,P.jade,arch(2.02,2.94),0,0,.19,.056);
  oval(exterior,paint("#9b7470","sitting-plaster",2),0,.044,.67,.88,.035,.54);
  wire(exterior,P.jade,Array.from({length:48},(_,i)=>[.75*Math.sin(i*TAU/48),.078,.67+.43*Math.cos(i*TAU/48)]),.022,true);
  stick(exterior, P.brassDark, [0, 0.03, 0.005], [0, 2.93, 0.005], 0.015);
  stick(
    entry,
    P.brassDark,
    [doorCenter, 0.07, 0.015],
    [doorCenter, 2.93, 0.015],
    0.017,
  );
  oval(
    entry,
    paint("#a16f6e", "sitting-plaster", 3),
    doorCenter,
    0.035,
    0.81,
    0.96,
    0.031,
    0.65,
  );
  const matEdge = Array.from({ length: 33 }, (_, i) => [
    doorCenter + 0.82 * Math.cos((i * TAU) / 32),
    0.055,
    0.81 + 0.52 * Math.sin((i * TAU) / 32),
  ]);
  wire(entry, P.brassDark, matEdge, 0.014, true);
  // The shallow bay seat is directly below the circular window on the north wall.
  block(north, P.aqua, -5.68, 0.31, 0.34, 2.62, 0.52, 0.94, 0.112);
  block(north, border(), -5.68, 0.608, 0.34, 2.78, 0.14, 1.12, 0.069);
  for (const sign of [-1, 1]) {
    const cushion = block(
      north,
      paint(sign < 0 ? "#c69487" : "#d6ad93", "sitting-plaster", 2),
      -5.68 + sign * 0.66,
      0.751,
      0.33,
      1.15,
      0.24,
      0.81,
      0.115,
    );
    cushion.rotation.y = sign * 0.065;
    oval(
      north,
      paint("#bc9084"),
      -5.68 + sign * 1.14,
      0.9,
      0.25,
      0.195,
      0.19,
      0.38,
    ).rotation.x = 0.13;
  }
  const cutfront = new T.Group(),
    diag = part(
      cutfront,
      front.position.x,
      0,
      front.position.z,
      front.rotation.y,
    );
  for (const side of [-1, 1]) {
    const u = side < 0 ? -3.735 : 3.735;
    const p = new T.Shape();
    p.moveTo(doorCenter + side * 1.1, 0);
    p.lineTo(u, 0);
    p.lineTo(u, 0.7);
    p.bezierCurveTo(
      doorCenter + side * 1.8,
      0.84,
      doorCenter + side * 1.6,
      2.74,
      doorCenter + side * 1.09,
      2.92,
    );
    p.lineTo(doorCenter + side * 1.08, 0);
    p.closePath();
    plate(diag, plaster(), p, 0.19, 0, 0, -0.19, 0.022);
    wire(
      diag,
      P.jade,
      [
        [u, 0.72, -0.09],
        [doorCenter + side * 1.84, 1.5, -0.09],
        [doorCenter + side * 1.51, 2.43, -0.09],
        [doorCenter + side * 1.09, 2.92, -0.09],
      ],
      0.091,
    );
  }
  block(cutfront, plaster(), 1.405, 0.315, 6.9, 8.45, 0.63, 0.22, 0.06);
  block(cutfront, P.jade, 1.405, 0.66, 6.9, 8.45, 0.106, 0.265, 0.043);
  const corner = (a, r, h) => [
    5.62 + Math.cos(a) * r,
    h,
    4.5 + Math.sin(a) * r,
  ];
  for (const [group, height] of [
    [nearWalls, 3.88],
    [cutfront, 0.65],
  ]) {
    grid(group, plaster(), 3, 24, (u, v) =>
      corner((u * Math.PI) / 2, 2.4, v * height),
    );
    for (const [h, b, m] of [
      [height, 0.111, P.jade],
      [0.1, 0.089, P.deep],
    ]) {
      const pts = Array.from({ length: 21 }, (_, i) =>
        corner((i * Math.PI) / 40, 2.4, h),
      );
      wire(group, m, pts, b);
    }
  }
  block(cutfront, plaster(), -8.02, 0.315, -2.625, 0.22, 0.63, 8.45, 0.056);
  block(cutfront, P.jade, -8.02, 0.66, -2.625, 0.265, 0.105, 8.45, 0.04);
  for (const [wall, positions] of [
    [north, [-3.98, 0.13, 3.54, 7.15]],
    [east, [-4.01, 0.1, 4.01]],
    [west, [-3.42, 0.02, 3.22]],
    [front, [-2.77, 2.72]],
    [south, [-3.4, 0.75, 3.7]],
  ])
    for (const x of positions) wallLight(wall, x, 2.45, 0.08);
  block(ceiling, paint("#e8ceb1"), 0, 4.18, 0, 16.32, 0.24, 14.02);
  for (const xx of [-6.27, -3.15, 0, 3.15, 6.27])
    block(ceiling, P.aqua, xx, 4.015, 0, 0.105, 0.12, 13.96, 0.035);
  const loft = makeSalonLoft(g, ceiling);
  const result = bake(g);
  transferWalkSurfaces(g,result);
  const tall = bake(nearWalls),
    lid = bake(ceiling),
    low = bake(cutfront),
    ignition = bake(flames),
    furniture = makeSalonFurniture();
  low.visible = false;
  const light = new T.PointLight(0xff9a4a, 3.0, 5.2, 2);
  light.position.set(7.32, 0.77, -2.28);
  ignition.add(light);
  result.add(furniture, tall, lid, low, ignition, loft.animated);
  result.userData.loft = loft;
  furniture.updateWorldMatrix(true,true);
  furniture.traverse((o) => {
    if (o.isMesh && o.material.userData.salonTV) {
      result.userData.tvScreen = o.material;
      result.userData.tvBounds=new T.Box3().setFromObject(o);
    }
  });
  result.userData.setFireplace = (on) => {
    ignition.visible = !!on;
    result.userData.fireplaceOn = !!on;
  };
  result.userData.setFireplace(true);
  result.userData.showRoof = visible => {lid.visible=visible;};
  result.userData.setCutaway = (on) => {
    tall.visible = lid.visible = !on;
    low.visible = !!on;
  };
  return result;
}
