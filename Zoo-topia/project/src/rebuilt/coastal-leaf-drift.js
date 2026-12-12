import * as T from "three";
import { seeded } from "./sculpt.js";
import { islands, shorePoint } from "./coastal-terrain.js";

// One draw carries leaves from actual shoreline canopies into the current.
// The water phase samples the same long waves as the coastal surface.
export const seaWaves =
  "float seaLevel(vec2 p,float t){return sin(p.y*.31+t*.84+p.x*.095)*.075+sin(p.x*.42-t*.93+p.y*.08)*.041;}";

export function coastalLeafDrift(sources, map, clock) {
  const rng = seeded(8521),
    starts = [],
    ends = [],
    travel = [],
    colors = [];
  const tone = new T.Color();
  for (const tree of sources) {
    const land = islands[tree.index],
      angle = Math.atan2(
        (tree.z - land.z) / land.rz,
        (tree.x - land.x) / land.rx,
      );
    const [shoreX, shoreZ] = shorePoint(land, 1.12, angle);
    if (Math.hypot(tree.x - shoreX, tree.z - shoreZ) > 10) continue;
    for (let j = 0; j < 11; j++) {
      starts.push(
        tree.x + (rng() - 0.5) * 1.15,
        tree.y + rng() * 0.46,
        tree.z + (rng() - 0.5) * 1.15,
      );
      ends.push(shoreX + (rng() - 0.5) * 1.7, shoreZ + (rng() - 0.5) * 1.7);
      travel.push(
        rng(),
        0.72 + rng() * 0.66,
        0.14 + rng() * 0.14,
        angle + (rng() - 0.5) * 0.66,
      );
      tone.setHex(
        [0xba492b, 0xd57a31, 0xe0aa47, 0xa94632][Math.floor(rng() * 4)],
      );
      colors.push(tone.r, tone.g, tone.b);
    }
  }
  const geometry = new T.InstancedBufferGeometry(),
    quad = new T.PlaneGeometry(1, 1);
  geometry.setIndex(quad.index);
  for (const [k, attr] of Object.entries(quad.attributes))
    geometry.setAttribute(k, attr);
  for (const [name, data, n] of [
    ["branchAt", starts, 3],
    ["shoreAt", ends, 2],
    ["drift", travel, 4],
    ["color", colors, 3],
  ])
    geometry.setAttribute(
      name,
      new T.InstancedBufferAttribute(new Float32Array(data), n),
    );
  geometry.instanceCount = starts.length / 3;
  const material = new T.MeshBasicMaterial({
    map,
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.39,
    fog: true,
  });
  material.onBeforeCompile = (s) => {
    s.uniforms.driftClock = clock;
    s.vertexShader =
      "attribute vec3 branchAt;attribute vec2 shoreAt;attribute vec4 drift;uniform float driftClock;\n" +
      seaWaves +
      "\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      float p=fract(drift.x+driftClock*.032*drift.y);
      float landing=smoothstep(0.,.31,p),afloat=max(0.,(p-.31)/.69),a=drift.w;
      vec2 current=vec2(cos(a),sin(a)),side=vec2(-current.y,current.x);
      vec2 seaPos=mix(branchAt.xz,shoreAt,landing)+current*afloat*15.+side*(sin(afloat*5.+a)*afloat*2.8);
      float swing=sin(p*38.+a*9.)*sin(landing*3.14159);
      seaPos+=side*swing*.74;
      float floorY=seaLevel(seaPos,driftClock)+.066;
      float h=mix(branchAt.y,floorY,landing);
      float roll=(1.-landing)*(1.1+2.9*sin(p*53.+a))+landing*.10*sin(driftClock*1.4+a);
      float spin=a+p*(4.+6.*drift.y)+(1.-landing)*sin(p*29.);
      float size=drift.z*smoothstep(0.,.022,p)*(1.-smoothstep(.91,1.,p));
      vec2 q=position.xy*size;
      vec2 off=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*vec2(q.x,q.y*cos(roll));
      vec3 transformed=vec3(seaPos.x+off.x,h+q.y*sin(roll),seaPos.y+off.y);
    `,
      );
  };
  const mesh = new T.Mesh(geometry, material);
  mesh.name = "枫梢到海面的漂叶";
  mesh.frustumCulled = false;
  return mesh;
}
