import * as T from "three";
import { bakeAssembly, box, oval, plaque, point, revolve, rod, stroke, surface, vec } from "./sculpt.js";
import { brass, cedar, enamel, glassCircuit, honey, ivory, lantern, walnut } from "./fairground.js";

export const starSlideName = "星糖盘旋滑梯";
export const slideBells = [.29, .54, .76];
const steps = 46;
const top = 9.65;
const radius = 1.64;
const arc = Math.PI * 3;
const colors = [0xffb68d, 0xf7cd87, 0xf9a9bb, 0xc9b4e8, 0x9ed9da, 0xa6dec1, 0xf4d187].map(c => new T.Color(c));
const jade = surface(0x468d88, .49);
const raspberry = surface(0xaa5b72, .48);
const lilac = surface(0xb2a0d0, .55);
const mint = surface(0x72cabb, .36);
const cream = surface(0xffedc8, .43);
const rubber = surface(0x91cbae, .88);

function stairs(t, r = radius, y = top * t) {
  const angle = -Math.PI / 2 + arc * t;
  return vec(Math.cos(angle) * r, y, Math.sin(angle) * r);
}

function starShape(size) {
  const s = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? size * .47 : size;
    s[i ? "lineTo" : "moveTo"](r * Math.cos(a), r * Math.sin(a));
  }
  s.closePath();
  return s;
}

function makeTower(g, treads, lights, ground) {
  for (let i = 0; i < steps; i++) {
    const a = i / steps, b = (i + 1) / steps;
    const shape = new T.Shape();
    const corners = [stairs(a, .81), stairs(a, 2.47), stairs(b, 2.47), stairs(b, .81)];
    corners.forEach((p, j) => shape[j ? "lineTo" : "moveTo"](p.x, -p.z));
    shape.closePath();
    const h = (i + 1) * top / steps;
    plaque(treads, i % 4 ? cedar : ivory, shape, .115, [0, h - .115, 0], [1,1,1], [-Math.PI / 2,0,0], .006);
    if(i>2 && i%2===0){
      const middle=(a+b)/2;
      rod(g,walnut,stairs(middle,.36,h-.34),stairs(middle,1.12,h-.12),.062,.045);
    }
    const edge = corners.slice(0, 2).map(p => [p.x, h + .024, p.z]);
    rod(g, honey, ...edge, .021);
    if (i % 3 === 0) {
      for (const r of [.86, 2.39]) {
        if(r>2 && i>=steps-2)continue;
        const p = stairs(a, r, h);
        rod(g, jade, p, p.clone().add(vec(0,.86,0)), .046);
        oval(g, brass, p.clone().add(vec(0,.86,0)).toArray(), [.067,.067,.067], undefined, 10);
      }
    }
    if (i % 6 === 0) lights.add(g, stairs(a, 2.39, h + .41), .045);
  }
  for (const r of [.86, 2.39]) {
    const count = r>2 ? 118 : 127;
    const rail = Array.from({length:count}, (_,i) => stairs(i/126, r, .95 + top*i/126));
    stroke(g, jade, rail, .055, 138, 8);
    stroke(g, brass, rail.map(p=>p.clone().add(vec(0,-.46,0))), .026, 138, 7);
  }
  revolve(g, jade, [[.58,ground(0,0)],[.59,.27],[.41,.43],[.41,top+.32]], 14);
  rod(g, brass, [0,.35,0], [0,top+.32,0], .24, .26, 14);

  box(g, walnut, [-.77,top-.11,2.26], [2.14,.22,1.30]);
  for(let i=0;i<9;i++) {
    box(g, i%2?cedar:honey, [-1.72+i*.235,top+.012,2.26], [.229,.03,1.30]);
  }
  for (const [x,z] of [[-1.82,1.63],[-1.82,2.87],[.93,2.86]]) {
    rod(g, jade, [x,top-.19,z],[x,top+2.55,z],.074);
    lantern(g, lights, [x,top+1.96,z],.21);
  }
  rod(g,jade,[-1.82,top+.77,1.63],[-1.82,top+.77,2.87],.056);
  rod(g,jade,[-1.82,top+.77,2.87],[-.84,top+.77,2.87],.056);
  // A striped canopy with a star finial leaves the launch opening clear.
  const crown = point("星星塔顶", [-.56,top+2.14,2.29]);
  g.add(crown);
  const n = 12;
  for(let i=0;i<n;i++) {
    const a=i/n*Math.PI*2, b=(i+1)/n*Math.PI*2;
    const vertices = [0,1.23,0,1.64*Math.cos(a),0,.9*Math.sin(a),1.64*Math.cos(b),0,.9*Math.sin(b)];
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    geo.setIndex([0,2,1]); geo.computeVertexNormals();
    const tile=new T.Mesh(geo,(i%2?lilac:raspberry).clone());
    tile.material.side=T.DoubleSide;tile.castShadow=true;tile.receiveShadow=true;crown.add(tile);
    const rim=vec(vertices[3],.045,vertices[5]);
    rod(crown, ivory, rim, vec(0,1.24,0), .028);
    oval(crown, honey, rim.toArray(), [.083,.077,.077], undefined, 10);
    lights.add(crown,rim,.057);
  }
  for(const rot of [0,Math.PI/2])plaque(crown,honey,starShape(.55),.07,[0,1.58,0],[1,1,1],[0,rot,0],.019);
  lights.add(crown,[0,1.58,0],.11);
}

function makeCourse(g, lights, ground) {
  const end = ground(-5.84, 4.65) + .10;
  const knots = [
    [0,top,2.89], [0,top-.06,3.64], [.64,8.84,4.64], [2.50,7.77,4.22],
    [4.35,6.62,2.46], [4.85,5.56,-.22], [3.78,4.54,-2.79], [1.18,3.57,-4.69],
    [-1.54,2.70,-4.85], [-3.92,1.79,-3.50], [-4.94,1.07,-1.24],
    [-5.45,Math.max(end+.33,.53),1.12], [-5.73,end+.12,2.98], [-5.84,end,4.65],
  ];
  const curve = new T.CatmullRomCurve3(knots.map(p=>vec(...p)));
  curve.arcLengthDivisions = 480;
  const length = curve.getLength();
  function frame(t) {
    const along=curve.getTangentAt(t), right=vec(-along.z,0,along.x).normalize();
    const before=curve.getTangentAt(Math.max(0,t-.021)), after=curve.getTangentAt(Math.min(1,t+.021));
    const bank=T.MathUtils.clamp((before.x*after.z-before.z*after.x)*1.48,-.41,.41)
      * T.MathUtils.smoothstep(t,.035,.1) * (1-T.MathUtils.smoothstep(t,.86,.98));
    const across=right.applyAxisAngle(along,bank);
    const up=along.clone().cross(across).normalize().negate();
    return { center:curve.getPointAt(t), along, across, up };
  }
  function crossSection(f, s, drop=0) {
    return f.center.clone().addScaledVector(f.across,s*.79).addScaledVector(f.up,.49*Math.abs(s)**4-drop);
  }
  const slices=245, width=14;
  for(const drop of [0,.113]) {
    const positions=[], tints=[], indices=[];
    for(let i=0;i<=slices;i++) {
      const t=i/slices, f=frame(t), phase=t*(colors.length-1);
      const first=Math.min(colors.length-2,Math.floor(phase));
      const paint=colors[first].clone().lerp(colors[first+1],phase-first);
      if(drop)paint.multiplyScalar(.69);
      for(let j=0;j<=width;j++) {
        const s=2*j/width-1, p=crossSection(f,s,drop);
        positions.push(...p.toArray());
        const tint=paint.clone().multiplyScalar(.84+.16*Math.cos(s*Math.PI/2));
        tints.push(tint.r,tint.g,tint.b);
        if(i&&j) {
          const a=i*(width+1)+j,b=a-width-1;
          indices.push(b-1,b,a,b-1,a,a-1);
        }
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute("color",new T.Float32BufferAttribute(tints,3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const chute=new T.Mesh(geometry,new T.MeshStandardMaterial({
      vertexColors:true,side:T.DoubleSide,roughness:.31,metalness:.11,
    }));
    chute.name=drop?"滑槽底壳":"彩虹滑槽";
    chute.castShadow=chute.receiveShadow=true;
    chute.material.emissive.setHex(0x160e05);
    chute.material.emissiveIntensity=.12;
    g.add(chute);
  }
  for(const s of [-1,1]) {
    const rim=Array.from({length:123},(_,i)=>crossSection(frame(i/122),s));
    stroke(g, brass, rim, .074, 240, 8);
    stroke(g, cream, rim.map(p=>p.clone().add(vec(0,.034,0))), .027, 240, 7);
    for(let i=3;i<rim.length-3;i+=5)lights.add(g,rim[i].clone().add(vec(0,.048,0)),.047);
  }
  // Each pier meets the underside of the shell, with feet on the local terrain.
  for(const t of [.09,.18,.32,.45,.59,.70,.81]) {
    const f=frame(t), p=f.center;
    const left=p.clone().addScaledVector(f.across,-.58), right=p.clone().addScaledVector(f.across,.58);
    for(const foot of [left,right]) {
      const y=ground(foot.x,foot.z);
      revolve(g, ivory, [[.28,y],[.28,y+.14],[.22,y+.21]], 12,[foot.x,0,foot.z]);
      rod(g,jade,[foot.x,y+.18,foot.z],foot.clone().add(vec(0,-.24,0)),.085,.073,10);
    }
    rod(g,jade,left.clone().add(vec(0,-.27,0)),right.clone().add(vec(0,-.27,0)),.075);
    if(p.y>2.4)rod(g,enamel,[left.x,p.y-1.35,left.z],right.clone().add(vec(0,-.31,0)),.035);
  }
  const bells=slideBells.map((t,i)=>{
    const f=frame(t), c=f.center, a=f.across.clone().setY(0).normalize();
    const positions=Array.from({length:25},(_,j)=>{
      const theta=Math.PI*j/24;
      return c.clone().addScaledVector(a,1.20*Math.cos(theta)).add(vec(0,.36+2.12*Math.sin(theta),0));
    });
    stroke(g,[raspberry,lilac,mint][i],positions,.106,30,9);
    for (const side of [-1,1]) {
      const p=c.clone().addScaledVector(a,1.20*side);
      rod(g,brass,p.clone().add(vec(0,-.32,0)),p.clone().add(vec(0,.39,0)),.081);
      rod(g,jade,p.clone().add(vec(0,-.28,0)),c.clone().addScaledVector(a,.42*side).add(vec(0,-.24,0)),.044);
    }
    const charm=point("星铃 "+(i+1), c.clone().add(vec(0,2.17,0)).toArray());
    g.add(charm);
    charm.rotation.y=Math.atan2(f.along.x,f.along.z);
    plaque(charm,honey,starShape(.28),.07,[0,0,-.035],[1,1,1],[0,0,0],.016);
    oval(charm,lights.glass,[0,0,.045],[.076,.076,.029],undefined,10);
    lights.add(charm,[0,0,.095],.075);
    return {charm,t};
  });
  return {curve,length,frame,bells};
}

export function makeStarSlide(ground) {
  const root=point(starSlideName), lights=glassCircuit(root);
  const treads = point("旋转楼梯踏板");
  root.add(treads);
  makeTower(root,treads,lights,ground);
  const course=makeCourse(root,lights,ground);
  const gateX=-1.35, gateZ=-3.62;
  for(const x of [gateX-.91,gateX+.91]) {
    const y=ground(x,gateZ);
    rod(root,jade,[x,y,gateZ],[x,y+2.06,gateZ],.068);
    lantern(root,lights,[x,y+1.42,gateZ],.23);
    oval(root,brass,[x,y+2.06,gateZ],[.11,.11,.11],undefined,10);
  }
  const panel=point("滑梯入口招牌",[gateX,ground(gateX,gateZ)+1.99,gateZ]);
  root.add(panel);
  box(panel, jade, [0,0,0], [1.86,.39,.14]);
  box(panel, cream, [0,0,-.08], [1.72,.29,.035]);
  for(const x of [-.48,0,.48])plaque(panel,raspberry,starShape(x?.095:.126),.027,[x,0,-.115]);
  for(let i=0;i<7;i++){
    const z=-3.46+i*.25, x=-1.44+i*.05, y=ground(x,z);
    box(root,rubber,[x,y+.014,z],[1.13,.045,.24]);
  }
  for(let i=0;i<9;i++){
    const z=4.54+i*.223,x=-5.84-.044*i,y=ground(x,z);
    box(root,i%3===0?mint:rubber,[x,y+.018,z],[1.84,.05,.224]);
  }
  for (const [x,z] of [[-2.71,-3.8],[.18,-3.8],[-6.98,5.1],[-4.80,5.6]]) {
    const y=ground(x,z);
    revolve(root, raspberry, [[.23,y],[.29,y+.15],[.32,y+.38]], 18,[x,0,z]);
    for(let i=0;i<7;i++) {
      const a=i*2.4, h=.41+(i%3)*.066, dx=.19*Math.cos(a), dz=.19*Math.sin(a);
      rod(root,jade,[x,y+.31,z],[x+dx,y+h+.17,z+dz],.017);
      for(let j=0;j<5;j++) {
        const q=j*2*Math.PI/5;
        oval(root,[cream,lilac,raspberry][i%3],
          [x+dx+.059*Math.cos(q),y+h+.17,z+dz+.059*Math.sin(q)],[.057,.028,.057],undefined,8);
      }
    }
  }
  const moving=course.bells.map(b=>b.charm);
  bakeAssembly(treads);
  bakeAssembly(root,[...moving,treads]);
  lights.spill(root,[0,top+1.49,2.38],11,7);
  lights.spill(root,[-1.35,1.66,-3.62],8,5);
  lights.finish(moving);
  return {...course,root,treads};
}

export function slideClimbPoint(progress) {
  const t=T.MathUtils.clamp(progress/.935,0,1);
  if(progress>.935)return vec(0,top,T.MathUtils.lerp(radius,2.89,(progress-.935)/.065));
  return stairs(t,radius,Math.min(steps,Math.floor(t*steps)+1)*top/steps);
}
