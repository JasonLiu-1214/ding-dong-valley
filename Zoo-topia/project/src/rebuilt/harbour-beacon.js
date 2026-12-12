import * as T from "three";
import {lighthouseGround} from "./coastal-terrain.js";
import { weatherDot } from "./falling-weather.js";
import {
  harbourSignal,
  lanternGlass,
  lanternPhase,
  lampStrength,
} from "./beacon-signal.js";

export const lanternPosition = [-67, lighthouseGround+6.12, 10];
export function makeHarbourBeacon(scene) {
  const root = new T.Group();
  root.position.set(...lanternPosition);
  scene.add(root);
  const core = new T.Mesh(
    new T.SphereGeometry(0.28, 18, 14),
    new T.MeshBasicMaterial(),
  );
  core.scale.y = 1.25;
  root.add(core);
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: weatherDot(),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  root.add(halo);
  const beamPaint = new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color() }, intensity: { value: 0.1 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 coords;void main(){
    coords=uv;vec3 start=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
    vec3 dir=normalize(mat3(modelMatrix)*vec3(1.,0.,0.));
    vec3 crossView=cross(dir,normalize(cameraPosition-start));vec3 across=crossView/max(.001,length(crossView));
    vec3 p=start+dir*(uv.x*27.)+across*((uv.y*2.-1.)*(.10+uv.x*1.85));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
    fragmentShader: `varying vec2 coords;uniform vec3 tint;uniform float intensity;void main(){
    float side=coords.y*2.-1.;float blur=(1.-side*side)*exp(-2.6*side*side);
    float fade=(1.-smoothstep(.32,1.,coords.x))/(1.+coords.x*3.7);
    gl_FragColor=vec4(tint,intensity*blur*fade);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
  });
  const beam = new T.Mesh(new T.PlaneGeometry(1, 1), beamPaint);
  beam.frustumCulled = false;
  root.add(beam);
  let current = -1,
    level = 0;
  function update(t, sky, design = harbourSignal()) {
    const phase = lanternPhase(t);
    level = lampStrength(design.mask, phase);
    if (current !== design.glass) {
      current = design.glass;
      for (const m of [core.material, halo.material])
        m.color.setHex(lanternGlass[current].color);
      beamPaint.uniforms.tint.value.setHex(lanternGlass[current].color);
    }
    const dim = [
      "night",
      "aurora",
      "meteors",
      "fireflies",
      "dusk",
      "rain",
      "dawn",
    ].includes(sky);
    halo.material.opacity = (0.12 + level * 0.8) * (dim ? 1 : 0.72);
    halo.scale.setScalar(1.1 + level * (dim ? 4.7 : 3.1));
    beam.rotation.y = (phase * Math.PI) / 3;
    beamPaint.uniforms.intensity.value = (dim ? 0.25 : 0.13) * level;
    core.material.color
      .setHex(lanternGlass[current].color)
      .multiplyScalar(0.26 + level * 1.6);
    root.userData.signalMask = design.mask;
    root.userData.signalGlass = current;
    root.userData.strength = level;
  }
  root.name = "海湾灯塔信号";
  return { update };
}
