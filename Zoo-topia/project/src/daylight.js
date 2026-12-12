import * as T from "three";
import {reflectionUniforms} from "./water-reflections.js";

// A single depth-aware pass shades the joints between masonry, planting and metalwork.
// Reconstructing the surface normal from depth avoids a second draw of the whole park.
export function makeDaylight(renderer, camera) {
  const size = renderer.getDrawingBufferSize(new T.Vector2());
  const target = new T.WebGLRenderTarget(size.x, size.y, {
    type: T.HalfFloatType,
    samples: 2,
    depthBuffer: true,
  });
  target.depthTexture = new T.DepthTexture(size.x, size.y, T.UnsignedIntType);
  const material = new T.ShaderMaterial({
    uniforms: {
      sceneColor: { value: target.texture },
      depthImage: { value: target.depthTexture },
      dimensions: { value: size },
      inverseProjection: { value: camera.projectionMatrixInverse },
      strength: { value: 0.68 },
      aoSamples:{value:12},glowSamples:{value:16},
      lightBloom: { value: 0 },
      focusDistance: {value:0},
      waterOn:{value:0},waterLevel:{value:0},waterTime:{value:0},waterSteps:{value:13},
      waterProjection:{value:camera.projectionMatrix},waterView:{value:camera.matrixWorldInverse},waterWorld:{value:camera.matrixWorld},
    },
    vertexShader:
      "varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 coord;
  uniform sampler2D sceneColor,depthImage; uniform int aoSamples,glowSamples;
  uniform vec2 dimensions;uniform mat4 inverseProjection;uniform float strength,lightBloom,focusDistance;
  vec3 positionAt(vec2 uv){float depth=texture2D(depthImage,uv).x;vec4 view=inverseProjection*vec4(uv*2.-1.,depth*2.-1.,1.);return view.xyz/view.w;}
  ${reflectionUniforms}
  void main(){
   vec4 surfaceSample=texture2D(sceneColor,coord);vec3 color=surfaceSample.rgb;vec3 point=positionAt(coord);
   if(waterOn>.5 && waterPixel(surfaceSample.a))color=reflectSurface(color,point);
   if(focusDistance>0.){
    float depth=-point.z, band=max(.055,focusDistance*.15);
    float blur=clamp((abs(depth-focusDistance)-band)/max(.1,depth)*2.4,0.,1.);
    if(blur>.015){
     vec3 sum=color;float total=1.;
     for(int i=0;i<16;i++){if(i>=glowSamples)break;
      float f=float(i)+.5,a=f*2.39996;
      vec2 uv=clamp(coord+vec2(cos(a),sin(a))*sqrt(f/float(glowSamples))*blur*dimensions.y*.010/dimensions,vec2(.001),vec2(.999));
      float tap=-positionAt(uv).z;
      float weight=depth>focusDistance? smoothstep(focusDistance+band*.15,focusDistance+band,tap) : 1.-smoothstep(focusDistance-band,focusDistance,tap);
      sum+=texture2D(sceneColor,uv).rgb*weight;total+=weight;
     }
     color=sum/total;
    }
   }
   if(-point.z<120.){
    vec3 normal=normalize(cross(dFdx(point),dFdy(point)));
    float obscurance=0.;float radius=clamp(dimensions.y*.69/max(1.,-point.z),4.,54.);
    for(int i=0;i<12;i++){if(i>=aoSamples)break;
      float f=float(i)+.5;float a=f*2.39996;vec2 delta=vec2(cos(a),sin(a))*sqrt(f/float(aoSamples))*radius/dimensions;
      vec3 dir=positionAt(clamp(coord+delta,vec2(.001),vec2(.999)))-point;float len=max(.0001,length(dir));
      obscurance+=max(0.,dot(normal,dir)/len-.10)*(1.-smoothstep(.16,1.2,len));
    }
    color*=1.-min(.38,obscurance*strength*2.4/float(aoSamples));
   }
   if(lightBloom>.001){
    vec3 glow=vec3(0.);
    for(int i=0;i<16;i++){if(i>=glowSamples)break;
      float f=float(i)+.5;float angle=f*2.39996;vec2 delta=vec2(cos(angle),sin(angle))*sqrt(f/float(glowSamples))*dimensions.y*.010/dimensions;
      vec3 sampleColor=texture2D(sceneColor,clamp(coord+delta,vec2(0.),vec2(1.))).rgb;
      float peak=max(max(sampleColor.r,sampleColor.g),sampleColor.b);
      glow+=sampleColor*smoothstep(.94,2.15,peak)*(1.-f/(float(glowSamples)*1.25));
    }
    color+=glow*lightBloom*(16./13.)/float(glowSamples);
   }
   color*=vec3(1.015,1.004,.982);
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   gl_FragColor.rgb=clamp((gl_FragColor.rgb-.23)*mix(1.035,1.0,lightBloom)+.23,0.,1.);
   #include <colorspace_fragment>
  }`,
    depthTest: false,
    depthWrite: false,
  });
  const screen = new T.Scene(),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2), material),
    cam = new T.Camera();
  quad.frustumCulled = false;
  screen.add(quad);
  return {
    samples(tier){
      material.uniforms.waterSteps.value=[13,10,8][tier];
      material.uniforms.aoSamples.value=[12,9,6][tier];
      material.uniforms.glowSamples.value=[16,12,8][tier];
    },
    render(scene, night = 0, focusDistance=0, time=0) {
      const y=scene.userData.waterReflectionLevel;
      material.uniforms.waterOn.value=Number.isFinite(y)?1:0;material.uniforms.waterLevel.value=y??0;material.uniforms.waterTime.value=time;
      material.uniforms.focusDistance.value=focusDistance;
      material.uniforms.lightBloom.value = night * .64;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(screen, cam);
    },
    resize() {
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x, size.y);
    },
  };
}
