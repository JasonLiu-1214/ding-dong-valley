import * as T from "three";
// Strip segments follow the two actual contact paths. A rolling distance keeps
// tread phase continuous across segment boundaries and through curves.
export function snowWheelprints(parent, clock) {
  const limit = 640,
    quad = new T.PlaneGeometry(1, 1),
    geo = new T.InstancedBufferGeometry();
  geo.setIndex(quad.index);
  geo.setAttribute("position", quad.getAttribute("position"));
  geo.setAttribute("uv", quad.getAttribute("uv"));
  const attr = (name) => {
    const a = new T.InstancedBufferAttribute(
      new Float32Array(limit * 4),
      4,
    ).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const ends = attr("ends"),
    height = attr("heightAndTime"),
    tread = attr("tread");
  geo.instanceCount = 0;
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { clock },
    vertexShader: `attribute vec4 ends,heightAndTime,tread;uniform float clock;varying vec2 stamp;varying float phase,age,rear;
 void main(){
   vec2 axis=ends.zw-ends.xy;float lengthXZ=max(.001,length(axis));vec2 across=vec2(-axis.y,axis.x)/lengthXZ;
   vec2 at=mix(ends.xy,ends.zw,uv.y)+across*(uv.x-.5)*heightAndTime.w;
   float y=mix(heightAndTime.x,heightAndTime.y,uv.y);
   stamp=uv;phase=tread.x+uv.y*lengthXZ;age=max(0.,clock-heightAndTime.z);rear=tread.y;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(at.x,y,at.y,1.);
 }`,
    fragmentShader: `varying vec2 stamp;varying float phase,age,rear;
 void main(){
   float x=2.*stamp.x-1.,edge=abs(x),rim=1.-smoothstep(.05,.19,abs(edge-.76));
   float stepPhase=phase*8.7+abs(x)*.75+.13*sign(x);
   float groove=1.-smoothstep(.09,.26,abs(fract(stepPhase)-.5));
   float ink=(.34+.20*rear+.18*groove)*(1.-smoothstep(.74,1.,edge))+.4*rim;
   float fade=(1.-smoothstep(10.,22.,age))*ink;
   if(fade<.015)discard;
   vec3 shade=mix(vec3(.19,.29,.37),vec3(.76,.84,.86),rim);
   gl_FragColor=vec4(shade,fade);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
  });
  material.forceSinglePass = true;
  const mesh = new T.Mesh(geo, material);
  mesh.name = "雪路轮印";
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.visible = false;
  parent.add(mesh);
  let count = 0,
    last = -Infinity;
  function segment(t, from, to, phase, width, isRear) {
    const i = count % limit;
    ends.setXYZW(i, from.x, from.z, to.x, to.z);
    const bias = isRear ? 0.012 : 0.006;
    height.setXYZW(i, from.y + bias, to.y + bias, t, width);
    tread.setXYZW(i, phase, Number(isRear), 0, 0);
    for (const a of [ends, height, tread]) {
      a.addUpdateRange(i * 4, 4);
      a.needsUpdate = true;
    }
    geo.instanceCount = Math.min(++count, limit);
    last = t;
    mesh.visible = true;
  }
  function clear() {
    count = 0;
    last = -Infinity;
    mesh.visible = false;
    geo.instanceCount = 0;
  }
  return {
    segment,
    clear,
    update(t) {
      if (mesh.visible && t - last > 22) mesh.visible = false;
    },
    read() {
      return { total: count, drawn: mesh.visible ? geo.instanceCount : 0 };
    },
  };
}
