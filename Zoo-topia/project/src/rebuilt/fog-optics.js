import * as T from "three";
import { mistTexture } from "./morning-mist.js";
export const dawnLight = [51, 15, 20];
export const bowRadius = 0.695;
export const fogbowLight = `
  float bowAngle=acos(clamp(dot(d,-sunDir),-1.,1.));
  float bowOffset=(bowAngle-.695)/.051;
  float whiteBow=exp(-bowOffset*bowOffset);
  vec3 bandOffset=(vec3(bowAngle)-vec3(.737,.652,.572))/vec3(.018,.022,.023);
  vec3 bands=exp(-bandOffset*bandOffset);
  float redEdge=bands.x,blueEdge=bands.y,companion=.105*bands.z;
  float fogLight=.74+.26*bank;
  float opposite=smoothstep(.12,.78,dot(normalize(d.xz),-normalize(sunDir.xz)));
  col=mix(col,col*.51+vec3(.11,.135,.16),opposite*(1.-smoothstep(.27,.87,d.y))*.81*smoothstep(-.01,.08,d.y));
  col+=(whiteBow*vec3(.57,.60,.62)+redEdge*vec3(.13,.049,.031)+blueEdge*vec3(.025,.064,.12)+companion)*fogLight*smoothstep(-.008,.043,d.y);
`;
export function fogLens(sun, glory = false) {
  const anti = sun.clone().normalize().negate(),
    angle = Math.atan2(anti.x, anti.z),
    hill = Math.asin(anti.y) + bowRadius;
  let yaw = glory ? angle : angle + 1.16,
    pitch = glory ? Math.asin(anti.y) : hill - 0.05;
  function guide() {
    yaw = angle;
    pitch = glory ? Math.asin(anti.y) : hill - 0.19;
  }
  function pan(dx, dy) {
    yaw -= dx * 0.0055;
    pitch = T.MathUtils.clamp(pitch + dy * 0.0038, -0.91, 1.0);
  }
  function aim(pos, target) {
    target
      .set(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch),
      )
      .multiplyScalar(9)
      .add(pos);
  }
  const point = new T.Vector3();
  function framed(camera) {
    const y = glory ? Math.asin(anti.y) : hill;
    point
      .set(
        Math.sin(angle) * Math.cos(y),
        Math.sin(y),
        Math.cos(angle) * Math.cos(y),
      )
      .multiplyScalar(50)
      .add(camera.position)
      .project(camera);
    return (
      point.z > 0 &&
      point.z < 1 &&
      Math.abs(point.x) < 0.67 &&
      Math.abs(point.y) < 0.66
    );
  }
  return { guide, pan, aim, framed };
}
export function cloudMirror(anchor) {
  const u = {
    clock: { value: 0 },
    bank: { value: mistTexture() },
    sun: { value: new T.Vector3(...dawnLight).normalize() },
    basket: { value: new T.Vector3() },
    opacity: { value: 0 },
  };
  const m = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 st;varying vec3 place;void main(){
      st=uv;vec4 p=modelMatrix*vec4(position,1.);place=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `uniform sampler2D bank;uniform vec3 sun,basket;uniform float clock,opacity;
    varying vec2 st;varying vec3 place;
    float segment(vec2 p,vec2 a,vec2 b){vec2 ab=b-a;return length(p-a-ab*clamp(dot(p-a,ab)/max(.001,dot(ab,ab)),0.,1.));}
    float gauss(float x,float w){return exp(-x*x/(w*w));}
    void main(){
      vec2 shift=vec2(clock*.0029,-clock*.0013);
      float n=texture2D(bank,st*3.1+shift).r*.64+texture2D(bank,st*6.9-shift*1.2).r*.36;
      vec2 q=st*2.-1.;float edge=1.-smoothstep(.39,.99,dot(q,q)+(n-.48)*.66);
      float a=opacity*edge*smoothstep(.13,.69,n);
      if(a<.008)discard;
      vec3 ray=normalize(place-cameraPosition),axis=normalize(sun);
      float theta=acos(clamp(dot(ray,-axis),-1.,1.));
      vec3 glory=vec3(gauss(theta-.074,.011),gauss(theta-.063,.009),gauss(theta-.054,.009))+
        .39*vec3(gauss(theta-.133,.013),gauss(theta-.120,.013),gauss(theta-.110,.012));
      vec2 horizontal=normalize(axis.xz),crossDir=vec2(-horizontal.y,horizontal.x),lightSlope=axis.xz/axis.y;
      vec2 basketAt=basket.xz-(basket.y+.42-place.y)*lightSlope;
      vec2 envelope=basket.xz-(basket.y+4.72-place.y)*lightSlope,d=place.xz-envelope;
      float hull=length(vec2(dot(d,crossDir)/2.16,dot(d,horizontal)/sqrt(4.66+6.76*dot(lightSlope,lightSlope))));
      float basketShape=length(vec2(dot(place.xz-basketAt,crossDir)/.65,dot(place.xz-basketAt,horizontal)/1.55));
      float rope=min(segment(place.xz,basketAt-.37*crossDir,envelope+.93*crossDir),segment(place.xz,basketAt+.37*crossDir,envelope-.93*crossDir));
      float shadow=max(max(1.-smoothstep(.77,1.13,hull),1.-smoothstep(.66,1.24,basketShape)),.46*(1.-smoothstep(.07,.22,rope)));
      vec3 col=mix(vec3(.58,.60,.65),vec3(.98,.89,.75),smoothstep(.15,.79,n));
      col*=1.-.48*shadow;col+=glory*(.49+.29*n);
      gl_FragColor=vec4(col,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const plane = new T.Mesh(
    new T.PlaneGeometry(122, 86).rotateX(-Math.PI / 2),
    m,
  );
  plane.name = "吊篮下的晨雾";
  plane.position.set(anchor[0] - 56, 7.7, anchor[1] - 22);
  plane.renderOrder = 2;
  plane.visible = false;
  return {
    mesh: plane,
    update(t, vehicle, height, sun) {
      u.clock.value = t;
      u.basket.value.copy(vehicle);
      u.sun.value.copy(sun);
      u.opacity.value = T.MathUtils.smoothstep(height, 9, 18) * 0.91;
      plane.visible = u.opacity.value > 0.002;
    },
  };
}
