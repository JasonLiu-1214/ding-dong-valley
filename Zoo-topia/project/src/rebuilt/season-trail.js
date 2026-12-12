import * as T from "three";
import {snowWheelprints} from "./snow-wheelprints.js";
import { bridges, bridgeCoords, groundY, roadMargin } from "./garden-terrain.js";

// Shallow pools at the garden paths. The same ellipse drives the surface and splashes.
const pools = [
  [4, 22.3, 0.95, 0.62],
  [2.65, 10.6, 1.08, 0.6],
  [-9.7, 10.7, 0.94, 0.65],
  [10.38, 16.63, 0.93, 0.62],
  [-13.48, 17.5, 0.9, 0.6],
  [6.92, 27.28, 1.1, 0.73],
  [-29.5, 8.2, 0.93, 0.7],
  [14.2, 9.35, 0.78, 0.56],
  [26.9, -19, 0.97, 0.68],
  [2.2, -18.1, 0.94, 0.54],
];
const capacity = 80;
function surface(x, z) {
  const y=groundY(x,z);
  for(const bridge of bridges){
    const [c,s]=bridgeCoords(bridge,x,z);
    if(Math.abs(c)<bridge.width*.5 && Math.abs(s)<bridge.length*.5)return y+.014;
  }
  return y + (roadMargin(x,z)<.15?.082:.045);
}
function makePools(clock) {
  const positions = [],
    indices = [],
    uvs = [];
  for (const [x, z, rx, rz] of pools) {
    const n = 24,
      start = positions.length / 3;
    positions.push(x, surface(x, z), z);
    uvs.push(0, 0);
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n,
        shape = 0.94 + 0.04 * Math.sin(a * 3 + 0.6) + 0.02 * Math.cos(a * 5);
      const u = Math.cos(a) * shape,
        v = Math.sin(a) * shape;
      const px = x + u * rx,
        pz = z + v * rz;
      positions.push(px, surface(px, pz), pz);
      uvs.push(u, v);
      indices.push(start, start + 1 + ((i + 1) % n), start + 1 + i);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms:{clock,raining:{value:0}},
    vertexShader: `varying vec2 local;void main(){local=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float clock,raining;varying vec2 local;void main(){float d=length(local);
      float rim=smoothstep(.73,.92,d);
      float bank=smoothstep(-.64,-.61,local.y+.14*sin(local.x*6.)+.045*sin(local.x*16.));
      vec3 c=mix(vec3(.16,.36,.32),vec3(.48,.69,.70),bank);
      c+=vec3(.19,.14,.09)*rim;
      if(raining>.5){
        vec2 tiled=local*3.6;vec2 cell=floor(tiled);float phase=fract(sin(dot(cell,vec2(47.1,93.7)))*2137.76);
        float life=fract(clock*(.7+phase*.3)+phase);vec2 delta=fract(tiled)-.5;
        float ring=1.-smoothstep(.025,.058,abs(length(delta)-life*.42));
        c+=vec3(.29,.36,.39)*ring*(1.-life);
      }
      gl_FragColor=vec4(c,(.28+.08*rim+.10*raining)*(1.-smoothstep(.78,.97,d)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const m = new T.Mesh(geo, mat);
  m.renderOrder = 2;
  return m;
}
export function makeSeasonTrail(parent, leafMap) {
  const time = { value: 0 },
    mode = { value: 0 };
  const quad = new T.PlaneGeometry(1, 1),
    geo = new T.InstancedBufferGeometry();
  geo.setIndex(quad.index);
  for (const name of ["position", "uv"])
    geo.setAttribute(name, quad.getAttribute(name));
  const centers = new T.InstancedBufferAttribute(
    new Float32Array(capacity * 4),
    4,
  ).setUsage(T.DynamicDrawUsage);
  const pose = new T.InstancedBufferAttribute(
    new Float32Array(capacity * 4),
    4,
  ).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("eventCenter", centers);
  geo.setAttribute("eventPose", pose);
  geo.instanceCount = 0;
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { clock: time, kind: mode, leaf: { value: leafMap } },
    vertexShader: `attribute vec4 eventCenter,eventPose;uniform float clock,kind;
      varying vec2 mark;varying float age,variation;
      void main(){
        mark=uv*2.-1.;age=max(0.,clock-eventCenter.w);variation=eventPose.w;
        vec2 q=position.xy;vec3 p=eventCenter.xyz;float angle=eventPose.x;
        if(kind<.5){q*=vec2(.235,.34);}
        else if(kind<1.5){float t=min(1.,age/.91);angle+=age*3.*variation;
          p.xz+=vec2(cos(eventPose.x),sin(eventPose.x))*t*(.24+.30*variation);
          p.y+=sin(t*3.14159)*(.28+.24*variation);q*=.21+.12*variation;}
        else{q*=eventPose.w*(.20+1.64*min(age/1.13,1.));}
        float c=cos(angle),s=sin(angle);vec2 off=vec2(q.x*c+q.y*s,-q.x*s+q.y*c);
        p.xz+=off;p.y+=dot(off,eventPose.yz);
        if(kind>.5&&kind<1.5)p.y+=q.y*sin(min(age,.91)*5.)*.67;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `varying vec2 mark;varying float age,variation;uniform float kind;uniform sampler2D leaf;
      void main(){vec4 ink;
        if(kind<.5){
          float toe=length((mark-vec2(0.,.23))/vec2(.76,.64));
          float heel=length((mark-vec2(0.,-.56))/vec2(.60,.30));
          float edge=min(toe,heel);float tread=.63+.37*smoothstep(-.1,.30,cos(mark.y*24.+abs(mark.x)*3.));
          float rim=1.-smoothstep(.035,.13,abs(edge-.95));
          ink=vec4(mix(vec3(.21,.33,.41),vec3(.72,.83,.85),rim*.55),(.69*tread+.15*rim)*(1.-smoothstep(.88,1.1,edge))*(1.-smoothstep(18.,34.,age)));
        }else if(kind<1.5){
          vec4 spr=texture2D(leaf,mark*.5+.5);
          ink=vec4(mix(vec3(.48,.094,.028),vec3(.96,.39,.045),variation)*spr.rgb,spr.a*(1.-smoothstep(.92,2.4,age)));
        }else{
          float radius=length(mark);
          float line=1.-smoothstep(.034,.11,abs(radius-.86));
          line+=.45*(1.-smoothstep(.035,.11,abs(radius-.56)));
          ink=vec4(.78,.90,.83,line*(1.-smoothstep(.12,1.13,age))*.8);
        }
        if(ink.a<.015)discard;gl_FragColor=ink;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  mat.forceSinglePass = true;
  const marks = new T.Mesh(geo, mat);
  marks.frustumCulled = false;
  marks.renderOrder = 3;
  parent.add(marks);
  let puddles = null,
    key = "",
    distance = 0,
    foot = 1,
    serial = 0,
    total = 0,
    last = -Infinity;
  let wheelSnow,vehicle=null,lastRide=-Infinity,wheelEvents=0;
  const contacts=[new T.Vector3(),new T.Vector3()],previous=[new T.Vector3(),new T.Vector3()],wheelDistance=[0,0];
  function endRide(){vehicle=null;lastRide=-Infinity;}
  function select(next) {
    if (next === key) return;
    key = next;endRide();wheelSnow?.clear();wheelEvents=0;
    distance = 0;
    serial = 0;
    total = 0;
    last = -Infinity;
    foot = 1;
    geo.instanceCount = 0;
    marks.visible = false;
    mode.value = key === "snow" ? 0 : key === "autumn" ? 1 : 2;
    const wet=key==="rainbow"||key==="rain";
    if (wet && !puddles) {
      puddles = makePools(time);
      parent.add(puddles);
    }
    if(puddles){puddles.visible=wet;puddles.material.uniforms.raining.value=key==="rain"?1:0;}
  }
  function emit(t, x, z, a, scale) {
    const i = serial++ % capacity;
    centers.setXYZW(
      i,
      x,
      surface(x, z) + (key === "rainbow" || key === "rain" ? 0.012 : 0.006),
      z,
      t,
    );
    const dx = (groundY(x + 0.09, z) - groundY(x - 0.09, z)) / 0.18,
      dz = (groundY(x, z + 0.09) - groundY(x, z - 0.09)) / 0.18;
    pose.setXYZW(i, a, dx, dz, scale);
    for (const attr of [centers, pose]) {
      attr.addUpdateRange(i * 4, 4);
      attr.needsUpdate = true;
    }
    geo.instanceCount = Math.min(capacity, serial);
    total++;
    last = t;
    marks.visible = true;
  }
  function step(t, x, z, heading) {
    foot *= -1;
    x += Math.cos(heading) * foot * 0.085;
    z -= Math.sin(heading) * foot * 0.085;
    if (key === "snow") emit(t, x, z, heading, 0.5);
    else if (key === "autumn")
      for (let j = 0; j < 3; j++)
        emit(t, x, z, heading + foot * 1.35 + j * 1.54, (serial * 0.61803) % 1);
    else if(key==="rainbow"||key==="rain")ripple(t,x,z,heading);
  }
  function ripple(t,x,z,heading){
      for (const [px, pz, rx, rz] of pools) {
        const radius = Math.hypot((x - px) / rx, (z - pz) / rz);
        if (radius < 0.9) {
          emit(
            t,
            x,
            z,
            heading,
            Math.min(0.72, (1 - radius) * Math.min(rx, rz) * 1.85),
          );
          return true;
        }
      }
    return false;
  }
  function ride(t,id,wheels){
    if(!["snow","autumn","rain","rainbow"].includes(key))return;
    const fresh=vehicle!==id||t-lastRide>.25;
    vehicle=id;lastRide=t;
    for(const [i,wheel] of wheels.entries()){
      const cur=wheel.getWorldPosition(contacts[i]),prev=previous[i];
      const dx=cur.x-prev.x,dz=cur.z-prev.z,d=Math.hypot(dx,dz);
      if(fresh||d>1.4){prev.set(cur.x,surface(cur.x,cur.z),cur.z);wheelDistance[i]=0;continue;}
      if(d<(key==="snow"?.19:.51))continue;
      cur.y=surface(cur.x,cur.z);
      if(key==="snow"){
        wheelSnow??=snowWheelprints(parent,time);
        wheelSnow.segment(t,prev,cur,wheelDistance[i],id==="motor"?(i===0?.19:.14):.09,i===0);
        wheelEvents++;
      }else if(key==="autumn"&&i===0){
        for(const side of [-1,1]){
          const angle=Math.atan2(dx,dz)+side*(1.0+(serial%5)*.08);
          emit(t,cur.x,cur.z,angle,(serial*.61803)%1);
        }
        wheelEvents++;
      }else if((key==="rain"||key==="rainbow")&&ripple(t,cur.x,cur.z,Math.atan2(dx,dz)))wheelEvents++;
      wheelDistance[i]=(wheelDistance[i]+d)%1000;prev.copy(cur);
    }
  }
  function walk(t, x, z, dx, dz, heading, landed) {
    if (!["snow", "autumn", "rainbow","rain"].includes(key)) return;
    const traveled = Math.hypot(dx, dz);
    if (landed) {
      step(t, x, z, heading);
      step(t, x, z, heading);
      distance = 0;
      return;
    }
    if (!traveled || traveled > 1.5) return;
    const stride = 0.54;
    let next = stride - distance;
    while (next <= traveled) {
      const f = next / traveled;
      step(t, x - dx + dx * f, z - dz + dz * f, Math.atan2(dx, dz));
      next += stride;
    }
    distance = (distance + traveled) % stride;
  }
  function update(t) {
    time.value = t;wheelSnow?.update(t);
    if (
      marks.visible &&
      t - last > (key === "snow" ? 34 : key === "autumn" ? 2.4 : 1.13)
    )
      marks.visible = false;
  }
  function read() {
    return {
      weather: key,
      wheels:{events:wheelEvents,vehicle,...(wheelSnow?.read()??{total:0,drawn:0})},
      total,
      visible: marks.visible,
      capacity,
      drawn: geo.instanceCount,
      pools: puddles?.visible ? pools.length : 0,
    };
  }
  return { select, walk, ride, endRide, update, read };
}
