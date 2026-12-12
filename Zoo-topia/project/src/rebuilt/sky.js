import {dawnLight,fogbowLight} from "./fog-optics.js";
import * as T from "three";
import {meteorField,meteorLight} from "./meteor-field.js";
import {makeDayClock} from "./day-clock.js";
const palettes = {
  day: {
    night: 0,
    top: "#80ace0",
    horizon: "#f7ecdb",
    cloud: "#fff9ec",
    ground: "#dce3d4",
    sky: "#d8edff",
    fill: "#aca28e",
    sun: "#fff0cb",
    sunPos: [-34, 61, 28],
    direct: 2.85,
    ambient: 1.42,
    fog: "#c0d3d8",
    exposure: 1.05,
  },
  spring: {
    night:0, top:"#94b9e0", horizon:"#f5e1da", cloud:"#fff3ef", ground:"#ccdfc4",
    sky:"#e3f0ff",fill:"#b2aa94",sun:"#ffebc4",sunPos:[-36,42,28],direct:2.42,ambient:1.53,
    fog:"#d4dfe0",density:.0062,exposure:1.04,
  },
  dawn: {
    night: 0, top: "#aebedb", horizon: "#ffe1c6", cloud: "#fff1df",
    ground: "#d9d8c3", sky: "#ecedff", fill: "#b2b0a7", sun: "#ffdfad",
    sunPos: dawnLight, direct: 1.95, ambient: 1.52, fog: "#e2d8cf", density: .014, exposure: 1.06,
  },
  rain: {
    night:0,top:"#778b9f",horizon:"#c9d5d8",cloud:"#99acb9",ground:"#a5b7a0",sky:"#dee9ed",fill:"#a1a89b",sun:"#e9e4d7",
    sunPos:[-21,36,22],direct:.97,ambient:1.68,fog:"#bdcccd",density:.013,exposure:1.01,
  },
  rainbow: {
    night: 0, top: "#69a5c9", horizon:"#d6e7df", cloud:"#edf2ef",
    ground:"#c0d8b3", sky:"#dbf2f2", fill:"#b0bb93", sun:"#ffdf9f",
    sunPos:[49,14,17], direct:2.25, ambient:1.36, fog:"#b8d6cc", density:.0058, exposure:1.03,
  },
  aurora: {
    night:.97,top:"#101c41",horizon:"#43677b",cloud:"#476271",ground:"#283d43",
    sky:"#b3d2e5",fill:"#789397",sun:"#c4f0ed",sunPos:[-33,49,24],direct:1.14,ambient:1.13,
    fog:"#3e6372",density:.0062,exposure:1.02,
  },
  fireflies: {
    night: 0.94, top:"#142942", horizon:"#4c707c", cloud:"#607786",
    ground:"#293e37", sky:"#bddbd0", fill:"#849889", sun:"#cedeed",
    sunPos:[-27,45,18], direct:1.12, ambient:1.18, fog:"#47666c", density:.007, exposure:1.04,
  },
  autumn: {
    night: 0, top: "#83adc2", horizon: "#ffdfad", cloud: "#fff0d7",
    ground: "#ccb489", sky: "#fff0d9", fill: "#c3a283", sun: "#ffdda7",
    sunPos: [-37,32,34], direct: 2.58, ambient: 1.4, fog: "#e3c6a5", density: .008, exposure: 1.04,
  },
  snow: {
    night: 0, top: "#94a8c3", horizon: "#e2edf0", cloud: "#f4f6ff",
    ground: "#d5e2ec", sky: "#e2eeff", fill: "#d1dcec", sun: "#f4f4ff",
    sunPos: [-26,46,20], direct: 1.63, ambient: 1.55, fog: "#d9e5f0", density: .0115, exposure: 1.04,
  },
  dusk: {
    night: 0.35,
    top: "#857daf",
    horizon: "#ffc394",
    cloud: "#edc2ab",
    ground: "#b68f73",
    sky: "#cbd3eb",
    fill: "#b8a692",
    sun: "#ffd29e",
    sunPos: [-53, 24, -18],
    direct: 2.92,
    ambient: 1.35,
    fog: "#c5a399",
    exposure: 1.03,
  },
  meteors: {
    night:1,top:"#101f3d",horizon:"#425372",cloud:"#364664",ground:"#243344",
    sky:"#bbd0ee",fill:"#9694ac",sun:"#d3deff",sunPos:[-48,29,-26],
    direct:1.08,ambient:1.25,fog:"#50617c",density:.0047,exposure:1.04,
  },
  night: {
    night: 1,
    top: "#10213e",
    horizon: "#475576",
    cloud: "#444967",
    ground: "#263341",
    sky: "#c4d6f5",
    fill: "#838093",
    sun: "#cbd9fc",
    sunPos: [-32, 48, 16],
    direct: 1.17,
    ambient: 1.12,
    fog: "#4b5870",
    exposure: 1.02,
  },
};
const c = (s) => new T.Color(s);
const skyShader = {
  vertexShader: `varying vec3 direction;void main(){direction=mat3(modelMatrix)*position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*direction,1.);gl_Position=p.xyww;}`,
  fragmentShader: `varying vec3 direction;uniform vec3 topColor,horizon,cloud,ground,sunDir;uniform float night,photoMix,sundown,rainbow,aurora,skyTime,clockMode,overcast;uniform sampler2D panorama;uniform float meteorOn,fogbow;uniform vec4 meteorHead[3],meteorTail[3];
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5453);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
 float clouds(vec2 p){return .53*noise(p)+.27*noise(p*2.03+3.1)+.13*noise(p*4.1)+.07*noise(p*8.2);}
 void main(){vec3 d=normalize(direction);float h=max(d.y,0.);vec3 col=mix(horizon,topColor,pow(h,.5));col=mix(ground,col,smoothstep(-.15,.04,d.y));
 vec2 samplePoint=d.xz/(.22+h)*1.7;float n=clouds(samplePoint+vec2(.4,2.8));float bank=smoothstep(.50,.75,n)*smoothstep(-.02,.17,d.y);col=mix(col,cloud,bank*(1.-night*.42));
 float disc=dot(d,sunDir)*(1.-overcast);col+=mix(vec3(1.6,1.15,.55),vec3(.68,.77,1.),night)*pow(max(0.,disc),130.)*(1.-bank*.62);
 col+=mix(vec3(4.,2.9,1.65),vec3(1.55,1.72,1.97),night)*smoothstep(.99968,.99988,disc)*(1.-bank*.68);
 vec2 stars=vec2(atan(d.z,d.x)*100.,asin(clamp(d.y,-1.,1.))*100.);vec2 cell=floor(stars);float seed=fract(sin(dot(cell,vec2(31.171,17.794)))*43758.545);vec2 shift=vec2(seed,fract(seed*47.83))*.56+.22;float star=(1.-smoothstep(.015,.105,length(fract(stars)-shift)))*step(.928,seed);col+=vec3(.8,.88,1.)*star*night*night*smoothstep(-.01,.22,d.y)*(1.-bank*.8);
 vec2 eq=vec2(fract(atan(d.z,d.x)/6.283185+.903),.5+asin(clamp(d.y,-1.,1.))/3.141593);
 bool sunset=clockMode<.5&&night>.15&&night<.9;
 if(sunset) eq.y=clamp(eq.y+.053,0.,1.);
 vec3 skyPhoto=texture2D(panorama,eq).rgb;
 if(clockMode>.5){float luma=dot(skyPhoto,vec3(.25,.62,.13));skyPhoto=mix(skyPhoto,mix(horizon,topColor,h)*(.24+.63*luma),night);skyPhoto=mix(skyPhoto,horizon,(1.-h)*.28);}
 else if(night>.9){float luma=dot(skyPhoto,vec3(.25,.62,.13));skyPhoto=vec3(.012,.024,.058)+luma*vec3(.19,.28,.49);}else if(night>.15){skyPhoto=mix(skyPhoto*vec3(1.5,1.10,.94),horizon,.27*(1.-h));}
 col=mix(col,skyPhoto,photoMix*smoothstep(-.14,.025,d.y)*(.91-.18*night));
 if(sunset){
   // Warm grazing light at the western horizon; denser clouds retain their mauve shadows.
   float west=smoothstep(-.8,.6,dot(normalize(d.xz),normalize(sunDir.xz)));
   float l=dot(skyPhoto,vec3(.2126,.7152,.0722));
   float cloudShadow=1.-smoothstep(.24,.88,l);
   col*=mix(vec3(.80,.69,.87),vec3(1.26,.94,.74),west);
   col*=mix(vec3(1.),vec3(.90,.72,.79),cloudShadow);
   col+=vec3(.35,.112,.025)*west*exp(-5.*h);
 }
 if(rainbow>.5 && d.y>0.){
   // The primary bow is centered opposite the sun. Feather the bands into the cloud bank.
   float theta=acos(clamp(dot(d,-normalize(sunDir)),-1.,1.));
   float u=(theta-.675)/.063;
   vec3 spectrum=clamp(vec3(1.5-abs(3.4*u-3.1),1.34-abs(3.6*u-2.),1.45-abs(3.2*u-.55)),0.,1.);
   spectrum+=vec3(.45,0.,.45)*exp(-55.*u*u);
   float band=smoothstep(-.12,.10,u)*(1.-smoothstep(.85,1.15,u))*smoothstep(0.,.08,d.y);
   col=mix(col,col*.60+spectrum*.88,band*.77);
 }
 if(fogbow>.001 && d.y>-.01){${fogbowLight}}
 ${meteorLight}
 if(aurora>.5 && h>.025){
   float lon=atan(d.x,-d.z), t=skyTime*.038;
   for(int j=0;j<3;j++){
     float k=float(j),offset=k*.87;
     float base=.18+.12*k+.093*sin(2.*lon+offset+t)+.045*sin(5.*lon-t*.7+offset);
     float gap=h-base,level=max(gap,0.);
     float pleats=.61+.22*sin(29.*lon+1.8*sin(5.*lon+t)+offset)+.12*cos(61.*lon-t+offset);
     float envelope=.58+.40*sin(lon*2.-t+offset);
     float curtain=smoothstep(-.025,.018,gap)*exp(-level*(12.-k))*pleats*envelope;
     vec3 glow=mix(vec3(.045,.75,.36),vec3(.30,.14,.66),clamp(level*6.+.17*k,0.,1.));
     col+=curtain*glow;
   }
 }
 if(sundown>=0.){
   float angle=dot(d,normalize(sunDir));
   col=mix(col,col*vec3(.76,.50,.55),sundown);
   col+=vec3(1.7,.58,.12)*pow(max(angle,0.),115.)+vec3(5.,2.8,.88)*smoothstep(.99978,.99988,angle);
 }
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
};
function environment(v) {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 256;
  const g = cv.getContext("2d"),
    grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, v.top);
  grad.addColorStop(0.49, v.horizon);
  grad.addColorStop(0.55, v.ground);
  grad.addColorStop(1, v.ground);
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 8; i++) {
    const bloom = g.createRadialGradient(76, 86, 1, 76, 86, 14 + i * 3);
    bloom.addColorStop(0, v.sun);
    bloom.addColorStop(1, "transparent");
    g.globalAlpha = 0.17;
    g.fillStyle = bloom;
    g.fillRect(0, 30, 160, 122);
  }
  const tex = new T.CanvasTexture(cv);
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export function newSky({
  scene,
  sun,
  skyLight,
  renderer,
  models,
  terrain,
  settlement,
  weather,
}) {
  const meteors=meteorField();
  const uniforms = {
    fogbow:{value:0},meteorOn:{value:0},meteorHead:{value:meteors.heads},meteorTail:{value:meteors.tails},
    topColor: { value: c("#ffffff") },
    horizon: { value: c("#ffffff") },
    cloud: { value: c("#ffffff") },
    ground: { value: c("#ffffff") },
    sunDir: { value: new T.Vector3() },
    overcast:{value:0},night: { value: 0 },
    panorama: { value: null },
    photoMix: { value: 0 },clockMode:{value:0},sundown:{value:-1},rainbow:{value:0},aurora:{value:0},skyTime:{value:0},
  };
  const mat = new T.ShaderMaterial({
    ...skyShader,
    uniforms,
    side: T.BackSide,
    depthWrite: false,
    fog: false,
  });
  const sky = new T.Mesh(new T.SphereGeometry(1, 40, 24), mat);
  sky.scale.setScalar(330);
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  scene.add(sky);
  const environments = new Map();
  function reflectionFor(key){
    if(!environments.has(key))environments.set(key,environment(palettes[key]));
    return environments.get(key);
  }
  const pools = Array.from({ length: 3 }, () => {
    const p = new T.PointLight(0xffbd72, 0, 12, 2);
    scene.add(p);
    return p;
  });
  const panoramas=new Map(),pendingPanoramas=new Set(),failedPanoramas=new Set();
  const loader = new T.TextureLoader();
  // Seasonal skies are rendered by the shader. Read a photograph only for a
  // photographic sky, and keep a late response from replacing a newer choice.
  function applyPanorama(retry){
    const id=dayClock.on?"day":key;
    const texture=panoramas.get(id)??null;
    uniforms.panorama.value=texture;
    uniforms.photoMix.value=texture?(dayClock.on?.32:1):0;
    if(texture||!["day","dusk","night"].includes(id)||pendingPanoramas.has(id))return;
    if(failedPanoramas.has(id)&&!retry)return;
    pendingPanoramas.add(id);
    loader.load("/rebuilt/sky/"+id+".webp",tex=>{
      tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.RepeatWrapping;
      panoramas.set(id,tex);pendingPanoramas.delete(id);failedPanoramas.delete(id);
      if((dayClock.on?"day":key)===id)applyPanorama(false);
    },undefined,()=>{pendingPanoramas.delete(id);failedPanoramas.add(id);});
  }
  let key = "dusk",
    zone = "out",
    stars = false;
  try {
    const saved = localStorage.getItem("zoo.time.v2");
    if (Object.hasOwn(palettes,saved)) key = saved;
  } catch {}
  const dayClock=makeDayClock(palettes),glass=new Set(),litModels=[...models,terrain,settlement];
  let revision=0,lightNight=-1;
  const activePalette=()=>dayClock.on?dayClock.sample():palettes[key];
  function apply(full=true) {
    const v = activePalette(),
      n = v.night,
      indoor = zone !== "out";
    revision++;if(dayClock.on)key=v.key;
    for (const [name, source] of Object.entries({
      topColor: "top",
      horizon: "horizon",
      ground: "ground",
      cloud: "cloud",
    }))
      uniforms[name].value.set(v[source]);
    applyPanorama(full);
    uniforms.clockMode.value=dayClock.on?1:0;
    uniforms.overcast.value=key==="rain"?1:0;
    uniforms.fogbow.value=key==="dawn"?1:0;
    uniforms.meteorOn.value=key==="meteors"?1:0;
    uniforms.aurora.value=key==="aurora"?1:0;
    uniforms.rainbow.value = key === "rainbow" ? 1 : 0;
    uniforms.sundown.value=-1;uniforms.night.value = n;
    uniforms.sunDir.value.fromArray(v.sunPos).normalize();
    if(full){
      terrain.userData.setSeason(dayClock.on?"day":key);
      weather.select(dayClock.on?"day":key);
      scene.environment = reflectionFor(dayClock.on?"dusk":key);
    }
    if(dayClock.on)weather.clockMist(v.mist);
    scene.environmentIntensity = indoor ? 0.34 : 0.53 - 0.16 * n;
    if(indoor)scene.fog=null;
    else{
      scene.fog??=new T.FogExp2();scene.fog.color.set(v.fog);
      scene.fog.density=v.density??(key==="night"?.0087:.0042);
    }
    renderer.toneMappingExposure = v.exposure;
    skyLight.color.set(indoor ? "#ffefd9" : v.sky);
    skyLight.groundColor.set(indoor ? "#b09581" : v.fill);
    skyLight.intensity = indoor
      ? (zone === "house" ? 1.15 : stars ? .92 : 1.54) - n * 0.3
      : v.ambient;
    sun.color.set(zone==="house" ? (key==="night" && !dayClock.on ? "#d6d7e6" : "#ffebdc") : v.sun);
    sun.position.fromArray(v.sunPos);
    sun.intensity = indoor
      ? (zone === "museum" && stars ? 0.86 : 1.27) - n * 0.42
      : v.direct;
    sun.castShadow = true;
    if (indoor)
      sun.position.set(
        zone === "museum" ? -9 : -19,
        zone === "museum" ? 26 : 13,
        zone === "museum" ? 8 : -7,
      );
    if(full){
      const span=indoor?13:37;
      Object.assign(sun.shadow.camera,{left:-span,right:span,top:indoor?13:40,bottom:indoor?-13:-35});
      sun.shadow.camera.updateProjectionMatrix();
      for(const model of litModels)model?.traverse(o=>{
        if(o.isMesh && o.material?.userData.architecturalGlass)glass.add(o.material);
      });
    }
    if(full||Math.abs(n-lightNight)>.001){
      lightNight=n;for(const model of litModels)model?.userData.setLightLevel?.(n);
      for(const material of glass)material.emissiveIntensity=T.MathUtils.lerp(material.userData.dayEmission??.22,material.userData.nightEmission??2.8,n);
    }
  }
  const lampSites = {
    out: [...terrain.userData.lampPositions ?? [], [2.6,2.7,9.05], [-21,7.5,-1],
      [18,3,4], [21,4,-9], [1,8,-20], [4,2.9,20], [-13,2.2,14], [14,2.4,9]],
    house: [[-5,2.8,-5.9],[5,2.1,-4],[1.3,2.1,2]],
    museum: [[-3.5,3.2,-1.5],[4.7,2.2,-1.2],[0,4.6,-6]],
  };
  // Cache the rows; the fixtures only move relative to the player outdoors.
  const outdoorLamps=lampSites.out.map(p=>({p,d:0}));
  let lampZone, lampNight, lampX, lampZ;
  function frame(point,time=0) {
    if(key==="aurora")uniforms.skyTime.value=time;
    if(key==="meteors")meteors.update(time);
    const n=uniforms.night.value, outdoor=zone==="out";
    const intensity=outdoor?n*n*41:zone==="museum"?5.5+n*9.5:9+n*17;
    const rank=outdoor && intensity>0;
    if(lampZone===zone && lampNight===n && (!rank || (lampX===point.x && lampZ===point.z)))return;
    lampZone=zone;lampNight=n;lampX=point.x;lampZ=point.z;
    if(rank){
      for(const row of outdoorLamps)row.d=(row.p[0]-point.x)**2+(row.p[2]-point.z)**2;
      outdoorLamps.sort((a,b)=>a.d-b.d);
    }
    pools.forEach((lamp,i)=>{
      if(intensity>0)lamp.position.fromArray(outdoor?outdoorLamps[i].p:lampSites[zone][i]);
      lamp.intensity=intensity;
      lamp.distance=outdoor?8.4:8;
    });
  }
  apply();
  addEventListener("pagehide",()=>{if(dayClock.on)dayClock.save();});
  return {
    backdrop(stage) {
      const dome=sky.clone(),hemi=new T.HemisphereLight(),day=new T.DirectionalLight();
      dome.visible=true;
      stage.add(dome,hemi,day);
      let previous=-1;
      return t=>{
        if(key==="aurora")uniforms.skyTime.value=t;
        if(key==="meteors")meteors.update(t);
        if(previous===revision)return;
        previous=revision;
        const v=activePalette();
        hemi.color.set(v.sky);hemi.groundColor.set(v.fill);hemi.intensity=v.ambient;
        day.color.set(v.sun);day.intensity=v.direct;day.position.fromArray(v.sunPos);
        stage.fog??=new T.FogExp2();stage.fog.color.set(v.fog);stage.fog.density=v.density??.006;
        stage.environment=reflectionFor(dayClock.on?"dusk":key);stage.environmentIntensity=.41;
      };
    },
    get key() {
      return key;
    },
    get sunDirection(){return uniforms.sunDir.value;},
    get night() {
      return uniforms.night.value;
    },
    clock:()=>dayClock.read(),
    snapshot:()=>dayClock.read()??key,
    selectClock(minute,running,persist=true){dayClock.set(minute,running);if(persist)dayClock.save();apply();},
    advance(dt){if(dayClock.tick(dt)){apply(false);return true;}return false;},
    select(k, persist=true) {
      if (!Object.hasOwn(palettes,k)) return;
      if(dayClock.on)dayClock.save();dayClock.stop();if(persist)dayClock.save();
      key = k;
      try {
        if(persist)localStorage.setItem("zoo.time.v2", k);
      } catch {}
      apply();
    },
    setZone(z, lit = false) {
      zone = z;
      stars = lit;
      apply();
    },
    studio(on){
      sky.visible=!on;
      scene.background.set(on?0xc9beb0:0xf4d6b8);
      // Cut the upper stair landing at the same wall head as the dollhouse room.
      renderer.clippingPlanes=on ? [
        new T.Plane(new T.Vector3(0,-1,0),4.075)
      ] : [];
    },
    descend(t){
      sun.position.set(-53,10.4-12*t,-18);
      uniforms.sunDir.value.copy(sun.position).normalize();uniforms.sundown.value=t;
      sun.intensity=palettes.dusk.direct*(1-.74*t);
    },
    frame,
  };
}
