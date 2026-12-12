import * as T from "three";
import { seeded } from "./sculpt.js";
let density;
export function mistTexture() {
  if (density) return density;
  const side = 128,
    bytes = new Uint8Array(side * side),
    random = seeded(8383);
  const layers = [4, 8, 16, 32].map((n) => ({
    n,
    grid: Float32Array.from({ length: n * n }, () => random()),
  }));
  const ease = (v) => v * v * (3 - 2 * v);
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      let sum = 0,
        weight = 0.57;
      for (const { n, grid } of layers) {
        const u = (x * n) / side,
          v = (y * n) / side,
          i = Math.floor(u),
          j = Math.floor(v),
          a = ease(u - i),
          b = ease(v - j);
        const left =
            grid[i + j * n] * (1 - b) + grid[i + ((j + 1) % n) * n] * b,
          right =
            grid[((i + 1) % n) + j * n] * (1 - b) +
            grid[((i + 1) % n) + ((j + 1) % n) * n] * b;
        sum += weight * (left * (1 - a) + right * a);
        weight *= 0.52;
      }
      bytes[x + y * side] = Math.min(255, Math.round(sum * 255));
    }
  density = new T.DataTexture(bytes, side, side, T.RedFormat);
  density.wrapS = density.wrapT = T.RepeatWrapping;
  density.minFilter = T.LinearMipmapLinearFilter;
  density.magFilter = T.LinearFilter;
  density.generateMipmaps = true;
  density.needsUpdate = true;
  return density;
}
// Each ribbon has its own world position, width, height and wind phase. All
// ribbons sample the same seamless density field and share one draw call.
export function morningMist(banks, coast = false) {
  const base = new T.PlaneGeometry(1, 1),
    geometry = new T.InstancedBufferGeometry();
  geometry.setIndex(base.index);
  geometry.setAttribute("position", base.getAttribute("position"));
  geometry.setAttribute("uv", base.getAttribute("uv"));
  const at = [],
    shapes = [];
  for (const [i, [x, y, z, w, h]] of banks.entries()) {
    at.push(x, y, z);
    shapes.push(w, h, i * 2.39996, 0.8 + 0.2 * Math.cos(i));
  }
  geometry.setAttribute(
    "bankCenter",
    new T.InstancedBufferAttribute(new Float32Array(at), 3),
  );
  geometry.setAttribute(
    "bankShape",
    new T.InstancedBufferAttribute(new Float32Array(shapes), 4),
  );
  geometry.instanceCount = banks.length;
  const uniforms = {
    clock: { value: 0 },
    amount: { value: 0 },
    cloud: { value: mistTexture() },
    shade: { value: new T.Color(coast ? 0xe1d3c2 : 0xddd7c9) },
    sunlit: { value: new T.Color(coast ? 0xffe5c6 : 0xffe1bf) },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec3 bankCenter;attribute vec4 bankShape;uniform float clock;
 varying vec2 st;varying float seed,clarity,weight;
 void main(){
   seed=bankShape.z;weight=bankShape.w;st=uv;
   vec3 c=bankCenter;c.x+=sin(clock*.047+seed)*1.65;c.z+=cos(clock*.039+seed)*.61;
   vec4 p=modelViewMatrix*vec4(c,1.);
   clarity=smoothstep(1.6,8.5,-p.z);
   p.xy+=position.xy*bankShape.xy;
   gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `uniform sampler2D cloud;uniform float clock,amount;uniform vec3 shade,sunlit;
 varying vec2 st;varying float seed,clarity,weight;
 void main(){
   vec2 q=st*2.-1.;vec2 flow=vec2(clock*.009+seed*.13,seed*.26-clock*.0014);
   float body=texture2D(cloud,vec2(st.x*.95,st.y*.39)+flow).r;
   float curl=texture2D(cloud,vec2(st.x*1.75,st.y*.63)-flow*.56).r;
   float center=q.y+(body-.49)*.73+sin(q.x*5.+seed)*.075;
   float envelope=1.-smoothstep(.14,1.,q.x*q.x+center*center);
   float opacity=(.10+.29*smoothstep(.25,.81,body*.71+curl*.29))*envelope*clarity*weight*amount;
   if(opacity<.004)discard;
   gl_FragColor=vec4(mix(shade,sunlit,smoothstep(.18,.84,body+.14*q.y)),opacity);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = coast ? "清晨海雾" : "清晨溪雾";
  mesh.frustumCulled = false;
  mesh.visible = false;
  return {
    mesh,
    setStrength(value) {
      mesh.visible = value > 0.005;
      uniforms.amount.value = value;
    },
    update(t) {
      uniforms.clock.value = t;
    },
  };
}
