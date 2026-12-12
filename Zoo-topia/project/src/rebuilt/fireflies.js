import * as T from "three";
import { groundY } from "./garden-terrain.js";
import { seeded } from "./sculpt.js";

export function makeFireflies() {
  const random = seeded(9701);
  const positions = [],
    seeds = [];
  // Keep colonies beside the creek and along walkable paths, including the hill lookout.
  for (const [cx, cz, radius] of [
    [4, 16, 5],
    [-11, 14, 5],
    [-17, -5, 6],
    [10, 8, 6],
    [-8, 26, 6],
    [26, -26, 4],
    [28, -23.1, 2.45],
    [25, -20, 3.4],
    [1, 6, 4],
  ]) {
    for (let i = 0; i < 32; i++) {
      const theta = random() * 2 * Math.PI,
        r = radius * Math.sqrt(random());
      const x = cx + Math.cos(theta) * r,
        z = cz + Math.sin(theta) * r;
      positions.push(x, groundY(x, z) + 0.65 + random() * 1.65, z);
      seeds.push(random() * 6.28, random() * 6.28, 0.7 + random() * 0.6);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("seed", new T.Float32BufferAttribute(seeds, 3));
  const uniforms = { time: { value: 0 }, height: { value: 1 } };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms,
    vertexShader: `attribute vec3 seed; uniform float time,height; varying float pulse;
      void main(){
        float t=time*.57;
        vec3 p=position+vec3(.48*sin(t+seed.x),.32*sin(t*.71+seed.y),.55*cos(t*.82+seed.x));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(height*.14*seed.z/max(1.,-eye.z),2.,42.);
        pulse=.20+.80*pow(.5+.5*sin(time*1.35*seed.z+seed.y),2.);
      }`,
    fragmentShader: `varying float pulse;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        if(r>=1.)discard;
        float core=1.-smoothstep(.05,.29,r);
        float halo=pow(1.-r,2.);
        gl_FragColor=vec4(mix(vec3(.36,.78,.12),vec3(1.,.95,.48),core),pulse*(halo*.6+core));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new T.Points(geometry, material);
  const size = new T.Vector2();
  points.onBeforeRender = (renderer) => {
    uniforms.height.value = renderer.getDrawingBufferSize(size).y;
  };
  points.visible = false;
  return {
    points,
    setTime(t) {
      uniforms.time.value = t;
    },
  };
}
