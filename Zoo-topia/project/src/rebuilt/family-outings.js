import {makeCornerGuide} from "./circuit-cornering.js";
import {familyCircuit} from "./family-road.js";
import * as T from "three";
import { makeNinjaZX6R } from "./ninja-zx6r.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { makeHeroRabbit } from "../hero-rabbit.js";
import { groundY, riverZ, channelWidth, WATER_Y } from "./garden-terrain.js";

const TAU = Math.PI * 2,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const material = (color, metalness = 0.12) =>
  new T.MeshStandardMaterial({
    color,
    metalness,
    roughness: 0.49,
    side: T.DoubleSide,
  });
const brass = material(0xc09a59, 0.58),
  leather = material(0x734d3f),
  steel = material(0xc1c7bb, 0.66),
  tire = material(0x393635),
  jade = material(0x478985),
  rose = material(0xb36c68),
  wood = material(0xc18c5e),
  linen = material(0xe7cf9d);
function mesh(g, geo, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  g.add(o);
  return o;
}
function block(g, m, x, y, z, w, h, d, r = 0.04) {
  return mesh(g, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z);
}
function oval(g, m, x, y, z, w, h, d) {
  const o = mesh(g, new T.SphereGeometry(1, 20, 12), m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function stick(g, m, a, b, r) {
  const v = V(...a),
    d = V(...b).sub(v),
    o = mesh(g, new T.CylinderGeometry(r, r, d.length(), 12), m);
  o.position.copy(v.addScaledVector(d, 0.5));
  o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return o;
}
function wheel(g, z, r, w) {
  const o = new T.Group();
  o.position.set(0, r, z);
  g.add(o);
  mesh(o, new T.TorusGeometry(r - w, w, 12, 44), tire).rotation.y = Math.PI / 2;
  mesh(o, new T.TorusGeometry(r - 2 * w, 0.013, 8, 40), steel).rotation.y =
    Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    stick(
      o,
      steel,
      [((i % 2) - 0.5) * w, 0, 0],
      [0, (r - 2 * w) * Math.cos(a), (r - 2 * w) * Math.sin(a)],
      0.007,
    );
  }
  stick(o, brass, [-w - 0.035, 0, 0], [w + 0.035, 0, 0], 0.034);
  return o;
}
function parent(g, dad) {
  const rabbit = makeHeroRabbit({
    adult:true,
    character: dad ? "father" : "mother",
  });
  rabbit.scale.setScalar(dad ? 1.37 : 1.26);
  rabbit.position.set(0, dad ? 0.70 : 0.875, dad ? -0.22 : -0.155);
  rabbit.rotation.x=dad?.53:.30;
  g.add(rabbit);
  rabbit.userData.cycling = dad ? "motor" : "bicycle";
  rabbit.userData.update(0, 0, true);
  return rabbit;
}
function gripPoint(group,x,y,z,name="握点"){
 const point=new T.Object3D();point.name=name;point.position.set(x,y,z);group.add(point);return point;
}
export function makeMotorcycle() {
  const motor = makeNinjaZX6R();
  motor.rider = parent(motor.g, true);
  motor.rider.userData.grip([-1,1].map(s=>gripPoint(motor.assembly,s*.265,.899,.326)));
  motor.rider.userData.pedals([-1,1].map(s=>gripPoint(motor.g,s*.225,.655,-.275,"靴底脚踏")));
  motor.rider.userData.update(0,0,true);
  return motor;
}
function makeBicycle() {
  const g = new T.Group(),
    m = rose,
    r = 0.37,
    crankY = 0.425,
    crankZ = 0.105,
    f = 0.67,
    b = -0.67,
    gripZ = f - 0.41;
  const crank = new T.Group();
  crank.position.set(0, crankY, crankZ);
  g.add(crank);
  const wheels = [wheel(g, b, r, 0.031), wheel(g, f, r, 0.031)];
  const fork=new T.Group(),assembly=new T.Group();
  fork.position.set(0,1.01,f-.15);assembly.position.copy(fork.position).negate();
  g.add(fork);fork.add(assembly);assembly.add(wheels[1]);
  // Keep the rear frame junction below the rider’s thigh sweep.
  for (const s of [-1, 1]) {
    stick(g, m, [s * 0.09, r, b], [s * 0.055, 0.735, -0.14], 0.028);
    stick(g, m, [s * 0.09, r, b], [s * 0.07, crankY, crankZ], 0.027);
    stick(g, m, [s * 0.07, crankY, crankZ], [s * 0.07, 1.01, f - 0.15], 0.038);
    stick(assembly, steel, [s * 0.09, r, f], [s * 0.085, 1.06, f - 0.16], 0.028);
    stick(g, m, [s * 0.047, 0.735, -0.14], [s * 0.065, 1.01, f - 0.15], 0.028);
    stick(
      assembly,
      brass,
      [s * 0.1, 1.08, f - 0.17],
      [s * 0.29, 1.16, gripZ],
      0.02,
    );
    stick(
      assembly,
      tire,
      [s * 0.205, 1.16, gripZ],
      [s * 0.33, 1.16, gripZ],
      0.032,
    );
  }
  stick(g, m, [0, crankY, crankZ], [0, 0.825, -0.14], 0.036);
  stick(g, steel, [0, 0.81, -0.14], [0, 0.885, -0.14], 0.023);
  block(g, leather, 0, 0.925, -0.14, 0.31, 0.13, 0.32);
  mesh(
    crank,
    new T.TorusGeometry(0.107, 0.018, 8, 30),
    steel,
    0.09,
    0,
    0,
  ).rotation.y = Math.PI / 2;
  const platforms=[];
  for (const s of [-1, 1]) {
    stick(crank, steel, [s * 0.11, 0, 0], [s * 0.225, s * 0.115, 0], 0.017);
    const pedal=new T.Group();
    pedal.position.set(s*.24,s*.115,0);crank.add(pedal);
    block(pedal,tire,0,0,0,.11,.035,.07,.012);
    platforms.push(pedal);
  }
  const rider = parent(g, false);
  rider.userData.grip([-1,1].map(s=>gripPoint(assembly,s*.24,1.16,gripZ)));
  rider.userData.pedals(platforms.map(p=>gripPoint(p,0,.112,-.034,"脚踏着力点")));
  rider.userData.update(0,0,true);
  return { g, wheels, rider, crank, fork, assembly, platforms };
}
function makeTrailer() {
  const g = new T.Group(),
    wheels = [];
  for (const s of [-1, 1]) {
    const w = wheel(g, 0, 0.246, 0.046);
    w.position.x = s * 0.385;
    wheels.push(w);
  }
  block(g, jade, 0, 0.32, 0, 0.69, 0.13, 0.91);
  block(g, leather, 0, 0.417, -0.09, 0.54, 0.11, 0.54);
  block(g, rose, 0, 0.57, -0.399, 0.65, 0.48, 0.081);
  for (const s of [-1, 1]) {
    block(g, linen, s * 0.315, 0.51, 0, 0.063, 0.36, 0.88);
    stick(g, brass, [s * 0.31, 0.71, -0.42], [s * 0.31, 0.71, 0.42], 0.022);
    stick(g, steel, [s * 0.27, 0.32, 0.34], [0, 0.31, 1.06], 0.023);
  }
  return { g, wheels };
}
function makeRowboat() {
  const g = new T.Group(),
    p = [],
    ix = [],
    colors = [],
    n = 36,
    rows = 10;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= n; i++) {
      const v = j / rows,
        u = i / n,
        z = (u - 0.5) * 2.45,
        width = 0.53 * Math.sin(Math.PI * u) ** 0.69 + 0.012;
      const a = (v - 0.5) * Math.PI;
      p.push(
        Math.sin(a) * width,
        0.07 + 0.34 * (1 - Math.cos(a)) + 0.14 * Math.abs(2 * u - 1) ** 3,
        z,
      );
      const c = new T.Color(j % 3 === 0 ? 0x548e89 : 0x4a7977);
      colors.push(c.r, c.g, c.b);
      if (i < n && j < rows) {
        const k = j * (n + 1) + i;
        ix.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  mesh(
    g,
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  for (const s of [-1, 1]) {
    const pts = Array.from({ length: n + 1 }, (_, i) =>
      V(
        p[(s < 0 ? i : rows * (n + 1) + i) * 3],
        p[(s < 0 ? i : rows * (n + 1) + i) * 3 + 1],
        (i / n - 0.5) * 2.45,
      ),
    );
    mesh(
      g,
      new T.TubeGeometry(new T.CatmullRomCurve3(pts), 36, 0.029, 8),
      wood,
    );
  }
  for (const z of [-0.52, 0.1, 0.64])
    block(g, wood, 0, 0.345, z, 0.75 * (1 - 0.25 * Math.abs(z)), 0.075, 0.23);
  const oars = [-1, 1].map((s) => {
    const o = new T.Group();
    g.add(o);
    o.position.set(s * 0.48, 0.448, 0.14);
    stick(o, wood, [-s * 0.28, 0.19, -0.06], [s * 0.61, -0.2, 0.16], 0.024);
    oval(o, wood, s * 0.65, -0.21, 0.17, 0.22, 0.03, 0.095);
    return o;
  });
  return {g,oars,handles:oars.map((o,i)=>gripPoint(o,(i?-.28:.28),.19,-.06))};
}
// Sample the stem, stern and both gunwales against the curving bank.
const hullOutline = [
  [0, 1.22],
  [0.44, 0.57],
  [0.54, 0],
  [0.44, -0.57],
  [0, -1.22],
  [-0.44, -0.57],
  [-0.54, 0],
  [-0.44, 0.57],
];
function onWater(x, z, angle) {
  const sn = Math.sin(angle),
    cs = Math.cos(angle);
  return hullOutline.every(([across, along]) => {
    const px = x + across * cs + along * sn,
      pz = z - across * sn + along * cs;
    return (
      px > 5.6 &&
      px < 26.2 &&
      Math.abs(pz - riverZ(px)) < channelWidth(px) - 0.04
    );
  });
}
export function makeOutings(outdoors, canDrive) {
  const route = new T.CatmullRomCurve3(
    familyCircuit.map(([x, z]) => V(x, 0, z)),
    true,
    "centripetal",
  );
  const length = route.getLength(),
    motor = makeMotorcycle(),
    bike = makeBicycle(),
    trailer = makeTrailer(),
    boat = makeRowboat();
  outdoors.add(motor.g, bike.g, trailer.g, boat.g);
  const vehicles = {
    motor: [motor.g],
    bicycle: [bike.g, trailer.g],
    rowboat: [boat.g],
  };
  const parked = { motor: 0, bicycle: 0.18 },
    spots = {
      motor: [0, 0],
      bicycle: [0, 0],
      rowboat: [16, riverZ(16) - channelWidth(16) - 0.6],
    };
  let active = null,
    speed = 0,
    stroke = 0,
    drift = 0,
    docking = false,
    paused = false;
  const dock = V(16, WATER_Y, riverZ(16));
  const dockHeading = Math.atan2(
    0.2,
    riverZ(dock.x + 0.1) - riverZ(dock.x - 0.1),
  );
  boat.g.position.copy(dock);
  boat.g.rotation.y = dockHeading;
  // A short jetty marks the actual water entry.
  for (let i = 0; i < 6; i++)
    block(
      outdoors,
      wood,
      16,
      0.22,
      dock.z - channelWidth(16) - 0.9 + i * 0.236,
      1.23,
      0.1,
      0.23,
    );
  const manual = {motor:false,bicycle:false};
  let steering=0,slowRide=false;
  let cornerGuide;
  const corners=()=>cornerGuide??=makeCornerGuide(route,length,.77);
  function clearWheels(x,z,heading,half,width){
    const sn=Math.sin(heading),cs=Math.cos(heading);
    for(const along of [-half,0,half])for(const across of [-width,width]){
      if(!canDrive(x+along*sn+across*cs,z+along*cs-across*sn))return false;
    }
    return true;
  }
  function drive(id,dt,controls){
    const obj=id==="motor"?motor:bike,half=id==="motor"?.77:.67;
    if(controls.turn)manual[id]=true;
    if(!manual[id]){parked[id]=(parked[id]+1+speed*dt/length)%1;return;}
    // Full lock is useful when parking. At road speed, control the rate of
    // the turn so holding a direction cannot whip the front camera around.
    const barLimit=id==="motor"?Math.min(.62,Math.atan(1.28*2*half/Math.max(.01,Math.abs(speed)))):.62;
    steering=T.MathUtils.clamp(T.MathUtils.damp(steering,paused?0:-controls.turn*barLimit,8,dt),-barLimit,barLimit);
    const old=obj.g.position,h=obj.g.rotation.y,delta=speed*dt*Math.tan(steering)/(2*half);
    const heading=h+delta,x=old.x+Math.sin(h+.5*delta)*speed*dt,z=old.z+Math.cos(h+.5*delta)*speed*dt;
    const other=id==="motor"?bike:motor;
    const blocked=(px,pz)=>Math.hypot(px-other.g.position.x,pz-other.g.position.z)<.81;
    let clear=clearWheels(x,z,heading,half+.15,.30)&&!blocked(x,z);
    if(clear&&id==="bicycle"){
      const hx=x-.6*Math.sin(heading),hz=z-.6*Math.cos(heading);
      const angle=Math.atan2(hx-trailer.g.position.x,hz-trailer.g.position.z);
      const tx=hx-1.06*Math.sin(angle),tz=hz-1.06*Math.cos(angle);
      clear=clearWheels(tx,tz,angle,.45,.42)&&!blocked(tx,tz);
    }
    if(clear){obj.g.position.x=x;obj.g.position.z=z;obj.g.rotation.y=heading;}
    else speed=0;
  }
  function pose(id, dt) {
    const d = parked[id],
      obj = id === "motor" ? motor : bike,
      loc = manual[id]?obj.g.position.clone():route.getPointAt(d),
      dir = manual[id]?V(Math.sin(obj.g.rotation.y),0,Math.cos(obj.g.rotation.y)):route.getTangentAt(d);
    // Keep room to pass the other family vehicle when it is parked on the circuit.
    const lane = manual[id]?0:id === "motor" ? -0.53 : 0.39;
    loc.x += dir.z * lane;
    loc.z -= dir.x * lane;
    if(id==="motor"&&!manual.motor){
      const heading=corners().heading(d);
      dir.set(Math.sin(heading),0,Math.cos(heading));
      steering=corners().steering(d);
    }
    const halfWheelbase = id === "motor" ? 0.77 : 0.67;
    const front = groundY(
      loc.x + dir.x * halfWheelbase,
      loc.z + dir.z * halfWheelbase,
    );
    const rear = groundY(
      loc.x - dir.x * halfWheelbase,
      loc.z - dir.z * halfWheelbase,
    );
    const grade = -Math.atan2(front - rear, 2 * halfWheelbase);
    obj.g.position.set(
      loc.x,
      (front + rear) * 0.5 +
        (1 - Math.cos(grade)) * (id === "motor" ? 0.32 : 0.37),
      loc.z,
    );
    const steer=manual[id]||id==="motor"?steering:0;
    obj.g.rotation.set(grade, Math.atan2(dir.x, dir.z), -steer*speed*.066, "YXZ");
    obj.fork.rotation.y=steer;
    spots[id][0] = loc.x + dir.z * 1.03;
    spots[id][1] = loc.z - dir.x * 1.03;
    if (id === "bicycle") {
      const hitch = obj.g.localToWorld(V(0, 0.31, -0.6)),
        axle = trailer.g.position;
      const a =
        dt > 0
          ? Math.atan2(hitch.x - axle.x, hitch.z - axle.z)
          : obj.g.rotation.y;
      // Solve the pitched drawbar against the rear axle's ground height.
      const span = Math.hypot(1.06, 0.31),
        baseAngle = Math.atan2(0.31, 1.06);
      let reach = 1.06,
        grade = 0;
      for (let i = 0; i < 3; i++) {
        axle.x = hitch.x - reach * Math.sin(a);
        axle.z = hitch.z - reach * Math.cos(a);
        axle.y = groundY(axle.x, axle.z);
        const rise = T.MathUtils.clamp((hitch.y - axle.y) / span, -1, 1);
        grade = baseAngle - Math.asin(rise);
        reach = span * Math.sqrt(1 - rise * rise);
      }
      axle.set(
        hitch.x - reach * Math.sin(a),
        hitch.y - 0.31 * Math.cos(grade) + 1.06 * Math.sin(grade),
        hitch.z - reach * Math.cos(a),
      );
      trailer.g.rotation.set(grade, a, 0, "YXZ");
      bike.crank.rotation.x += dt * speed * 2.7;
      for(const platform of bike.platforms)platform.rotation.x=-bike.crank.rotation.x;
      for (const w of trailer.wheels) w.rotation.x += (dt * speed) / 0.246;
    }
    for (const w of obj.wheels)
      w.rotation.x += (dt * speed) / (id === "motor" ? 0.32 : 0.37);
  }
  pose("motor", 0);
  pose("bicycle", 0);
  const seatOffsets={rowboat:V(0,.38,.09),motor:V(0,.95,-.8),bicycle:V(0,.48,-.06)};
  function placeChild(id,avatar){
    const parent=id==="rowboat"?boat.g:id==="motor"?motor.g:trailer.g;
    avatar.position.copy(seatOffsets[id]);parent.localToWorld(avatar.position);
    avatar.rotation.y=parent.rotation.y;avatar.userData.passenger=id;
    avatar.userData.grip?.(id==="rowboat"?boat.handles:null);
  }
  function board(id,avatar) {
    const from=avatar?.position.clone();
    active = id;
    steering=0;
    speed = 0;
    docking = paused = false;
    if(avatar){placeChild(id,avatar);avatar.userData.stepAcross?.(from);}
  }
  function landBoat() {
    boat.g.position.copy(dock);
    boat.g.rotation.set(0, dockHeading, 0);
  }
  function exit() {
    if (active === "rowboat") landBoat();
    active = null;
    speed = 0;
    docking = false;
    paused = false;
  }
  function restoreMotor(frame,dt=0){
    manual.motor=true;speed=frame.speed;steering=frame.steer;
    motor.g.position.x=frame.x;motor.g.position.z=frame.z;motor.g.rotation.y=frame.heading;
    pose("motor",dt);
  }
  function step(dt, t, controls, avatar, onDock,replayFrame=null) {
    if (!active) return;
    const id = active;
    if (id === "rowboat") {
      const g = boat.g;
      if (docking) {
        const dx = dock.x - g.position.x,
          dz = dock.z - g.position.z;
        if (Math.abs(dx) < 0.1 && Math.abs(dz) < 0.14) {
          g.position.copy(dock);
          g.rotation.set(0, dockHeading, 0);
          onDock();
          return;
        }
        const x = g.position.x + T.MathUtils.clamp(dx, -1.8 * dt, 1.8 * dt);
        const z =
          riverZ(x) +
          (g.position.z - riverZ(g.position.x)) * Math.exp(-2.4 * dt);
        const vx = x - g.position.x,
          vz = z - g.position.z,
          heading = Math.atan2(vx, vz),
          turn = Math.atan2(
            Math.sin(heading - g.rotation.y),
            Math.cos(heading - g.rotation.y),
          );
        g.rotation.y += turn * (1 - Math.exp(-4 * dt));
        g.position.x = x;
        g.position.z = z;
        speed = Math.hypot(vx, vz) / Math.max(dt, 0.0001);
      } else {
        speed = T.MathUtils.damp(
          speed,
          controls.fw * 2.15,
          controls.fw ? 1.7 : 0.9,
          dt,
        );
        const heading = g.rotation.y - controls.turn * dt * 1.32;
        if (onWater(g.position.x, g.position.z, heading))
          g.rotation.y = heading;
        const a = g.rotation.y,
          x = g.position.x + Math.sin(a) * speed * dt,
          z = g.position.z + Math.cos(a) * speed * dt;
        if (onWater(x, z, a)) g.position.set(x, WATER_Y, z);
        else speed *= Math.exp(-6 * dt);
      }
      stroke += dt * (Math.abs(speed) * 2.9 + Math.abs(controls.turn) * 2.5);
      avatar.userData.rowingPhase = stroke;
      drift += dt;
      g.position.y = WATER_Y + 0.021 * Math.sin(drift * 2);
      g.rotation.z = 0.025 * Math.sin(drift * 2.2);
      boat.oars.forEach((o, i) => {
        const s = i ? 1 : -1;
        o.rotation.y = s * Math.sin(stroke) * 0.62;
        o.rotation.z = s * (0.16 + 0.19 * Math.cos(stroke));
      });
    } else if (id==="motor"&&replayFrame){
      restoreMotor(replayFrame,dt);motor.rider.userData.update(t,.25,true);
    } else {
      let targetSpeed = paused ? 0 : controls.fw<0 ? (id==="motor"&&slowRide?-.68:-1.12)
        : (id==="motor"?(slowRide?2.10:4.6):2.85)*(controls.fw>0?1.32:1);
      if(id==="motor"&&!manual.motor&&!controls.turn){
        // Start easing off the throttle before reaching the tightest part.
        const at=parked.motor,anticipate=at+speed*.52/length;
        const limit=corners().limit(anticipate,targetSpeed);
        targetSpeed=Math.sign(targetSpeed)*Math.min(Math.abs(targetSpeed),limit);
        speed=T.MathUtils.damp(speed,targetSpeed,2.1,dt);
        const local=corners().limit(at,speed);
        speed=T.MathUtils.clamp(speed,-local,local);
      }else speed=T.MathUtils.damp(speed,targetSpeed,2.1,dt);
      drive(id,dt,controls);
      pose(id, dt);
      (id === "motor" ? motor : bike).rider.userData.update(t, 0.25, true);
    }
    placeChild(id,avatar);
  }
  return {
    spots,
    get roadWheels(){return active==="motor"?motor.wheels:active==="bicycle"?bike.wheels:null;},
    captureMotor(){return {x:motor.g.position.x,z:motor.g.position.z,heading:motor.g.rotation.y,steer:steering,speed};},
    restoreMotor,
    holdMotor(on){if(active==="motor"){paused=on;if(on)speed=0;}},
    setSlowRide(on){slowRide=on;},
    resetMotorTour(){
      parked.motor=0;manual.motor=false;steering=0;pose("motor",0);
    },
    routePoint(fraction){
      const loc=route.getPointAt(fraction),dir=route.getTangentAt(fraction);
      return {x:loc.x-.53*dir.z,z:loc.z+.53*dir.x,dx:dir.x,dz:dir.z};
    },
    board,
    hit(id, ray) {
      return (
        vehicles[id] && ray.intersectObjects(vehicles[id], true).length > 0
      );
    },
    exit,
    step,
    get speed() {
      return speed;
    },
    get motorGrade() {
      return -motor.g.rotation.x;
    },
    get active() {
      return active;
    },
    get paused() {
      return paused;
    },
    get docking() {
      return docking;
    },
    toggle() {
      paused = !paused;
    },
    dock() {
      docking = true;
    },
    rest(id) {
      return spots[id];
    },
    state() {
      return {
        id: active,
        paused,
        docking,
        speed,
        boat: boat.g.position.toArray(),
        manual: !!manual[active],
        steering,
        slowRide,
        motorHeading:motor.g.rotation.y,
        boatHeading: boat.g.rotation.y,
        motor: motor.g.position.toArray(),
        hitchGap: bike.g
          .localToWorld(V(0, 0.31, -0.6))
          .distanceTo(trailer.g.localToWorld(V(0, 0.31, 1.06))),
        trailerHeading: trailer.g.rotation.y,
        bikeHeading: bike.g.rotation.y,
        crank: bike.crank.rotation.x,
        trailer: trailer.g.position.toArray(),
        bike: bike.g.position.toArray(),
      };
    },
  };
}
