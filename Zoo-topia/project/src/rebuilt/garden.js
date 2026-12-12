import * as T from 'three';
import { point,put,vec,seeded,tau } from './sculpt.js';
import { soilY,lawnY,riverZ,groundY,riverMargin,brookX,channelWidth,brookWidth,WATER_Y,gardenTexture,indexed } from './garden-terrain.js';
import { gardenBatches,plantLibrary,plantGarden } from './garden-flora.js';
import { buildGardenCraft } from './garden-masonry.js';
export { groundY,riverZ,WATER_Y } from './garden-terrain.js';

function floorOfValley(root) {
 const pos=[],idx=[],uv=[],col=[],n=242,c=new T.Color();
 const axis=i=>{const v=i-n*.5,d=Math.abs(v);return Math.sign(v)*(.625*d+.0124*Math.max(0,d-60)**2);};
 const bare=new T.Color(0xb5b79a),cool=new T.Color(0xe0ecd1),shade=new T.Color(0x879c78);
 for(let row=0;row<=n;row++)for(let j=0;j<=n;j++){
  const x=axis(j),z=axis(row),y=soilY(x,z);
  pos.push(x,y,z);uv.push((x+.22*Math.sin(z*.2))/3.8,(z+.17*Math.sin(x*.23))/3.8);
  const variation=.42+.22*Math.sin(.33*x+.18*z)+.16*Math.cos(z*.47-x*.29)+.10*Math.sin(z*1.05+x*.68);
  c.copy(bare).lerp(cool,variation).lerp(shade,T.MathUtils.smoothstep(Math.hypot(x,z),38,75)*.62);
  col.push(c.r,c.g,c.b);if(row<n&&j<n){const k=row*(n+1)+j;idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);}
 }
 const mat=new T.MeshLambertMaterial({map:gardenTexture('meadow-floor'),vertexColors:true});
 put(root,indexed(pos,idx,uv,col),mat).castShadow=false;
 return mat;
}
function mountains(root){
 const tints=[[0x586b52,0x94a385],[0x6e777c,0xadb0a8],[0x828792,0xbcb3b4]];
 const ranges=[];
 for(let chain=0;chain<3;chain++){
  const pos=[],idx=[],uv=[],cols=[],N=560,D=32;
  const base=new T.Color(tints[chain][0]),peak=new T.Color(tints[chain][1]),c=new T.Color();
  for(let j=0;j<=D;j++)for(let i=0;i<=N;i++){
   const a=i*tau/N,s=Math.sin(a),co=Math.cos(a),t=j/D;
   const rip=.52+.16*Math.sin(a*7+chain*1.7)+.10*Math.cos(a*13.0-chain*.7)+.077*Math.sin(23*a+chain*.8)+.045*Math.sin(a*39+chain*2.0);
   const crest=.52+.14*Math.sin(7*a+chain*1.3)+.045*Math.cos(13*a);
   const slope=Math.max(0,1-Math.abs(t-crest)/(t<crest?crest:1-crest));
   const ribs=Math.abs(Math.sin(a*14.0+3*Math.sin(a*3.0)+t*4.6+chain))*.32+Math.abs(Math.cos(a*37.0-t*6.0))*.09;
   const ravine=Math.abs(Math.sin(a*53+t*8+1.7*Math.sin(a*15)))+.47*Math.abs(Math.sin(a*97-t*13));
   const y=-2.7+(.56-ravine)*slope*[.48,1.1,1.55][chain]+Math.pow(slope,.94)*(rip+ribs)*[6.8,10.2,14.2][chain];
   const distance=[77,101,139][chain]+(t-.43)*[20,34,39][chain]+Math.sin(6*a+chain)*3;
   pos.push(s*distance,y,co*distance);uv.push(i/N*41,j/D*3.6);
   c.copy(base).lerp(peak,Math.min(1,slope*.63+ribs*.60+.22*Math.cos(a*31+t*9)-.17*ravine));cols.push(c.r,c.g,c.b);
   if(i<N&&j<D){const k=j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1);}
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:gardenTexture('crag')});
  const mountain=put(root,indexed(pos,idx,uv,cols),mat);mountain.name='远山第'+(chain+1)+'重';mountain.castShadow=false;ranges.push(mat);
 }
 return n=>ranges.forEach(m=>{m.color.setRGB(1-.37*n,1-.29*n,1-.17*n);});
}
function waterways(root,batch){
 const water=new T.MeshPhysicalMaterial({color:0x478ca0,roughness:.23,metalness:.10,clearcoat:.45,clearcoatRoughness:.2,vertexColors:true,side:T.DoubleSide});
 const phase={value:0};water.onBeforeCompile=s=>{
  s.uniforms.flow=phase;s.vertexShader='varying vec2 creekUV;uniform float flow;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    creekUV=position.xz;transformed.y+=.013*sin(position.x*1.75+position.z*1.4-flow*.92);
  `);s.fragmentShader='varying vec2 creekUV;uniform float flow;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=normalize(normal+vec3(.1*sin(creekUV.x*4.+creekUV.y*1.9-flow),.055*cos(creekUV.y*7.-creekUV.x*2.1+flow*.71),0.));
  `).replace('#include <color_fragment>',`
    #include <color_fragment>
    float ripple=sin(creekUV.x*9.0+creekUV.y*2.8-flow)+.46*cos(creekUV.y*7.8+flow*.73);
    diffuseColor.rgb*=.93+.11*smoothstep(.6,1.4,ripple);
  `).replace("#include <opaque_fragment>","#include <opaque_fragment>\n gl_FragColor.a=.4375;");
 };
 function channel(count,from,to,swapped){
  const pos=[],uv=[],cols=[],idx=[],deep=new T.Color(0x84b0a9),edge=new T.Color(0xe7d7ad),color=new T.Color();
  for(let i=0;i<=count;i++){
   const s=T.MathUtils.lerp(from,to,i/count),c=swapped?brookX(s):riverZ(s),w=(swapped?brookWidth(s):channelWidth(s))+.79;
   for(let j=0;j<7;j++){
    const f=j/3-1,d=c+f*w;pos.push(swapped?d:s,WATER_Y+(swapped?.003:0),swapped?s:d);uv.push(s,f);color.copy(deep).lerp(edge,Math.abs(f)**2.7);cols.push(color.r,color.g,color.b);
    if(i<count&&j<6){const k=i*7+j;idx.push(k,k+1,k+7,k+1,k+8,k+7);}
   }
  }put(root,indexed(pos,idx,uv,cols),water).castShadow=false;
 }
 channel(300,-83,83,false);channel(110,-24.7,20.1,true);
 const padMat=new T.MeshStandardMaterial({color:0xbac58c,roughness:.55,side:T.DoubleSide});
 const pad=batch.type(new T.CircleGeometry(1,17,.08,tau-.23).rotateX(-Math.PI/2),padMat);
 const r=seeded(87433);
 for(let n=0;n<73;n++){
  const x=-36+r()*73,z=riverZ(x)+(r()>.5?1:-1)*(.62+r()*.31)*channelWidth(x),s=.095+r()*.10;
  batch.at(pad,x,WATER_Y+.019+r()*.007,z,s,1,s,0xaccc91,r()*tau);
 }
 return {update:t=>{phase.value=t},setLightLevel:n=>water.color.set(0x478ca0).lerp(new T.Color(0x293f54),n*.75)};
}
export function makeLandscape(){
 const root=point('兔芽河谷'),batch=gardenBatches(root);
 const groundMaterial=floorOfValley(root);const tintRange=mountains(root),flow=waterways(root,batch);
 const snowCover={value:0};
 const palette=plantLibrary(batch,snowCover);root.userData.trees=plantGarden(batch,palette);
 // Mix with the sampled albedo so a snow cover keeps the underlying relief.
 groundMaterial.onBeforeCompile=shader=>{
  shader.uniforms.snowCover=snowCover;
  shader.fragmentShader='uniform float snowCover;\n'+shader.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.88,.94),snowCover*(.72+.22*diffuseColor.g));');
 };
 const foliage=[palette.puff.mat,palette.willow.mat,palette.spray.mat];
 const summer=foliage.map(mat=>mat.color.clone());
 const fall=[0xff9848,0xffbe61,0xff8245];
 root.userData.setSeason=key=>{
  snowCover.value=key==="snow"?1:0;
  foliage.forEach((mat,i)=>key==="autumn"?mat.color.setHex(fall[i]):mat.color.copy(summer[i]));
 };
 const lamp=buildGardenCraft(root,batch,palette,snowCover);batch.flush();
 root.userData.updateDetail=batch.detail.update;
 root.userData.update=flow.update;root.userData.setLightLevel=n=>{const level=T.MathUtils.clamp(n,0,1);lamp(level);tintRange(level);flow.setLightLevel(level);};
 root.userData.setLightLevel(0);return root;
}
