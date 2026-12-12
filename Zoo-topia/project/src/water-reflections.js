// Only fragments written by a water material enter this trace. Reuse the
// displayed color/depth buffer so a moving ferry, bridge and autumn trees all
// reflect in the same frame without a second scene render.
export const reflectionUniforms=`
 uniform mat4 waterProjection,waterView,waterWorld;
 uniform float waterOn,waterLevel,waterTime;
 uniform int waterSteps;
 float waterDepth(vec2 uv){
   float z=texture2D(depthImage,uv).x*2.-1.;
   return (inverseProjection[2].z*z+inverseProjection[3].z)/(inverseProjection[2].w*z+inverseProjection[3].w);
 }
 vec2 waterCoord(vec3 p){vec4 clip=waterProjection*vec4(p,1.);return clip.xy/clip.w*.5+.5;}
 bool outsideView(vec2 uv){return any(lessThan(uv,vec2(.002)))||any(greaterThan(uv,vec2(.998)));}
 bool waterPixel(float a){return abs(a-.4375)<.006;}
 vec3 reflectSurface(vec3 base,vec3 p){
   vec3 world=(waterWorld*vec4(p,1.)).xyz;
   if(abs(world.y-waterLevel)>.29 || -p.z>94.)return base;
   vec2 w=world.xz;
   float wave=sin(dot(w,vec2(3.05,1.28))-waterTime*1.05)+.45*sin(w.y*5.2+waterTime*.9);
   vec3 n=normalize(mat3(waterView)*vec3(.019*wave,1.,.021*cos(w.x*2.4-w.y*3.9+waterTime*.86)));
   vec3 incoming=normalize(p),ray=reflect(incoming,n);
   float facing=dot(n,-incoming);
   if(facing<.02 || facing>.94)return base;
   float prev=.045;
   for(int j=0;j<13;j++){
     if(j>=waterSteps)break;
     float f=float(j+1)/float(waterSteps),travel=.09+46.*f*f*f;
     vec3 sampleAt=p+ray*travel;
     if(sampleAt.z>-.10)break;
     vec2 uv=waterCoord(sampleAt);if(outsideView(uv))break;
     float gap=waterDepth(uv)-sampleAt.z;
     if(gap>=0.){
       float low=prev,high=travel;
       for(int k=0;k<5;k++){
         float mid=(low+high)*.5;
         vec3 q=p+ray*mid;
         if(waterDepth(waterCoord(q))>=q.z)high=mid;else low=mid;
       }
       vec3 hit=p+ray*high;vec2 at=waterCoord(hit);
       vec3 surface=positionAt(at);vec4 reflected=texture2D(sceneColor,at);
       float error=abs(surface.z-hit.z);
       float tolerance=.085+high*.017;
       if(!waterPixel(reflected.a) && (waterWorld*vec4(surface,1.)).y>waterLevel+.025 && error<tolerance){
         vec2 edge=min(at,1.-at);
         float confidence=smoothstep(.01,.065,min(edge.x,edge.y))*(1.-smoothstep(.29,1.,error/tolerance));
         float fres=.22+.39*pow(1.-facing,2.);
         return mix(base,reflected.rgb*vec3(.94,.98,1.),fres*confidence*(1.-smoothstep(29.,46.,high)));
       }
     }
     prev=travel;
   }
   return base;
 }`;
