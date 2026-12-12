import * as T from 'three';
import { point,put,rod,box,oval,stroke,revolve,toroid,plaque,weld,surface,tau,vec } from './sculpt.js';
import { walks,roadMargin,soilY,lawnY,groundY,riverZ,bridges,deckY,gardenTexture,indexed } from './garden-terrain.js';

function archBlock(g,mat,x,d,outer,inner,a0,a1,span,baseY){
 const outline=new T.Shape(),sample=(a,r)=>new T.Vector2(Math.cos(a)*span*r,baseY+Math.sin(a)*r*.95);
 const corners=[];for(let j=0;j<=5;j++)corners.push(sample(T.MathUtils.lerp(a0,a1,j/5),outer));
 for(let j=5;j>=0;j--)corners.push(sample(T.MathUtils.lerp(a0,a1,j/5),inner));
 corners.forEach((p,i)=>i?outline.lineTo(p.x,p.y):outline.moveTo(p.x,p.y));outline.closePath();
 const geom=new T.ExtrudeGeometry(outline,{depth:d,bevelEnabled:true,bevelThickness:.009,bevelSize:.008,bevelSegments:1});geom.rotateY(-Math.PI/2);put(g,geom,mat,[x,0,0]);
}
function bridge(host,loc,m) {
 const g=point('石砌花栏拱桥',[loc.x,0,loc.z]);g.rotation.y=loc.angle;host.add(g);
 const rails=point('石桥花栏');g.add(rails);
 const half=loc.length/2,w=loc.width;
 const pos=[],idx=[],uv=[];for(let i=0;i<=30;i++){const z=half*(i/15-1),y=deckY(loc,z);for(const x of [-w/2,w/2]){pos.push(x,y,z);uv.push(x/2.9,z/2.9);}
  if(i<30){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}}
 put(g,indexed(pos,idx,uv),m.paving);
 for(const sign of [-1,1]){
  const x=sign*(w*.5-.07),spring=-.86,clearance=deckY(loc,0)-spring-.39;
  const boundary=new T.Shape();boundary.moveTo(-half,spring);
  for(let j=0;j<=34;j++){const zz=-half+j*half/17;boundary.lineTo(zz,spring+clearance*Math.sqrt(Math.max(0,1-(zz/(half*.90))**2)));}
  for(let j=34;j>=0;j--){const zz=-half+j*half/17;boundary.lineTo(zz,deckY(loc,zz)-.02);}boundary.closePath();
  const skin=new T.ExtrudeGeometry(boundary,{depth:.22,bevelEnabled:false});skin.rotateY(-Math.PI/2);put(g,skin,m.ashlar,[x+.09,0,0]);
  const inner=clearance/.95,asp=half*.90/inner;
  for(let j=0;j<21;j++)archBlock(g,j%4?m.limestone:m.trim,x+sign*.128,.12,inner+.17,inner+.015,j*Math.PI/21+.004,(j+1)*Math.PI/21-.004,asp,spring);
  // A bronze leaf cartouche sets the key stone apart from the flanking voussoirs.
  const medal=oval(g,m.patina,[x+sign*.184,deckY(loc,0)-.21,0],[.027,.16,.19],[0,0,0],12);
  for(const leafSign of [-1,1]){
   const leaf=oval(g,m.paleGold,[x+sign*.21,deckY(loc,0)-.18,leafSign*.055],[.019,.08,.035],[leafSign*.42,0,0],12);
  }
  const steps=8;for(let j=0;j<=steps;j++){
   const z=half*.97*(2*j/steps-1),y=deckY(loc,z);
   revolve(rails,m.limestone,[[.13,0],[.16,.035],[.15,.10],[.093,.13],[.084,.19],[.095,.26],[.066,.34],[.061,.49],[.083,.56],[.087,.59],[.13,.63],[.115,.69]],6,[x,y,z]);
   oval(rails,m.trim,[x,y+.74,z],[.117,.076,.117],[0,0,0],10);
   if(j===0||j===steps)oval(rails,m.brass,[x,y+.85,z],[.071,.108,.071],[0,0,0],12);
   if(j<steps){
    const nz=half*.97*(2*(j+1)/steps-1),ny=deckY(loc,nz);
    for(const h of [.28,.65])rod(rails,m.patina,[x,y+h,z],[x,ny+h,nz],h>.4?.031:.021);
    const mid=(z+nz)/2,my=(y+ny)/2,sz=(nz-z)*.41;
    for(const s of [-1,1])stroke(rails,m.brass,[[x,my+.29,mid],[x,my+.45,mid+s*sz*.69],[x,my+.58,mid+s*sz*.87],[x,my+.60,mid+s*sz*.52],[x,my+.52,mid+s*sz*.5]],.014,12,5);
    const tilt=Math.atan2(ny-y,nz-z);box(rails,m.limestone,[x,(ny+y)/2+.037,mid],[.28,.095,nz-z-.008],[-tilt,0,0]);
   }
  }
 }weld(rails);rails.children.forEach(node=>{node.userData.rideOccluder=true;});weld(g);
}
function overlook(host,m){
 const g=point('彩虹望远台',[30,groundY(30,-29),-29]);host.add(g);
 revolve(g,m.ashlar,[[4.75,-.16],[4.67,.08],[4.57,.12],[0,.12]],72,[0,0,0],[1,.88]);
 const pavement=new T.CircleGeometry(4.54,64);pavement.rotateX(-Math.PI/2);put(g,pavement,m.paving,[0,.128,0],[1,1,.88]);
 let prev=null;for(let i=2;i<=33;i++){
  const a=i*tau/36,x=Math.sin(a)*4.31,z=Math.cos(a)*3.78;
  revolve(g,m.limestone,[[.12,.13],[.14,.19],[.081,.24],[.071,.72],[.1,.74]],8,[x,0,z]);oval(g,m.brass,[x,.81,z],[.088,.10,.087],[0,0,0],10);
  if(prev)for(const h of [.44,.66])rod(g,m.patina,[x,h,z],[prev[0],h,prev[1]],.025);prev=[x,z];
 }
 const colors=[0xd6868f,0xe99977,0xf3cb7b,0xb5c994,0x8bbdb6,0x96a6c3,0xbea1bf];
 colors.forEach((c,i)=>put(g,new T.TorusGeometry(3.42-i*.122,.080,10,55,Math.PI),surface(c,.50,.09),[0,.92,-.34]));
 for(const sx of [-1,1]){box(g,m.limestone,[sx*3.10,.42,-.33],[.84,.65,.78]);revolve(g,m.trim,[[.54,.77],[.5,.85],[.43,.9]],12,[sx*3.10,0,-.34]);}
 const sh=new T.Shape();for(let j=0;j<10;j++){const a=Math.PI/2+j*Math.PI/5,r=j%2?.227:.52;if(j)sh.lineTo(Math.cos(a)*r,Math.sin(a)*r);else sh.moveTo(Math.cos(a)*r,Math.sin(a)*r);}sh.closePath();
 // Keep this identifiable for the lookout photograph.
 const star=plaque(g,m.paleGold,sh,.17,[0,4.41,-.27],[1,1,1],[0,0,-.06],.043);star.name='山顶星';
 g.remove(star);weld(g);g.add(star);
}
function fountain(host,m){
 const g=point('花园里的三叶石泉',[0,groundY(0,-12.15),-12.15]);host.add(g);
 revolve(g,m.limestone,[[.01,.02],[1.22,.02],[1.35,.13],[1.36,.26],[1.30,.33],[1.20,.32],[1.15,.215],[.01,.20]],52);
 put(g,new T.CircleGeometry(1.22,46).rotateX(-Math.PI/2),m.glaze,[0,.234,0]);
 revolve(g,m.patina,[[.40,.20],[.44,.25],[.31,.37],[.22,.44],[.14,.67],[.22,.74],[.57,.79],[.64,.89],[.61,.94],[.49,.87],[.01,.82]],32);
 for(let j=0;j<6;j++){const a=j*tau/6,c=Math.cos(a),s=Math.sin(a);
  stroke(g,m.glaze,[[c*.51,.89,s*.51],[c*.65,.93,s*.65],[c*.81,.72,s*.81],[c*.93,.25,s*.93]],.019,11,4);
 }
 revolve(g,m.paleGold,[[.095,.84],[.104,.91],[.057,.996],[.079,1.05],[.01,1.13]],16);weld(g);
}
function lamplightSurfaces(root){
 const texCanvas=document.createElement('canvas');texCanvas.width=texCanvas.height=128;
 const ctx=texCanvas.getContext('2d'),falloff=ctx.createRadialGradient(64,64,0,64,64,64);
 falloff.addColorStop(0,'rgba(255,197,115,.89)');falloff.addColorStop(.18,'rgba(255,190,105,.76)');
 falloff.addColorStop(.48,'rgba(243,160,75,.36)');falloff.addColorStop(.76,'rgba(232,130,55,.085)');falloff.addColorStop(1,'rgba(222,110,42,0)');
 ctx.fillStyle=falloff;ctx.fillRect(0,0,128,128);const map=new T.CanvasTexture(texCanvas);map.colorSpace=T.SRGBColorSpace;
 const pool=new T.MeshBasicMaterial({map,color:0xffe6be,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide,toneMapped:false});
 const halo=new T.PointsMaterial({map,color:0xffe0a5,size:1.15,sizeAttenuation:true,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 const pools=point('路面暖光'),glows=point('灯罩柔光');root.add(pools,glows);
 const spots=[];
 function add(x,z,y){
  const pos=[],uv=[],idx=[],N=13,rx=2.86,rz=3.28;const aim=Math.atan2(x,z)*.22+.27,c=Math.cos(aim),s=Math.sin(aim);
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
   const u=i/N,v=j/N,lx=(u-.5)*2*rx,lz=(v-.5)*2*rz,wx=x+lx*c+lz*s,wz=z-lx*s+lz*c;
   const height=groundY(wx,wz);pos.push(wx,height+.108,wz);uv.push(u,v);
   if(j<N&&i<N){const a=j*(N+1)+i;idx.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2);}
  }
  const patch=put(pools,indexed(pos,idx,uv),pool);patch.renderOrder=1;patch.castShadow=patch.receiveShadow=false;
  spots.push(x,y+1.985,z);
 }
 return {add,finish(){
   weld(pools);const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(spots,3));const points=new T.Points(geom,halo);points.renderOrder=2;glows.add(points);
 },set(level){pools.visible=glows.visible=level>.055;pool.opacity=.42*level**1.27;halo.opacity=.50*level**1.16;}};
}
export function buildGardenCraft(root,batch,flora,snowCover){
 const m={paving:new T.MeshStandardMaterial({map:gardenTexture('promenade'),color:0xffe5ca,roughness:.92,side:T.DoubleSide}),ashlar:new T.MeshStandardMaterial({map:gardenTexture('stone'),color:0xcabfa6,roughness:.92,side:T.DoubleSide}),limestone:new T.MeshStandardMaterial({color:0xd5bd96,map:gardenTexture('stone'),roughness:.89}),trim:surface(0xc0a887,.8),brass:surface(0xb69559,.4,.36),paleGold:surface(0xe5b65c,.36,.41),patina:surface(0x64887b,.53,.22),glaze:surface(0x83bbad,.28,.14)};
 // Lift the porous sandstone midtones while retaining dark mortar between pavers.
 m.paving.onBeforeCompile = shader => {
   shader.uniforms.snowCover=snowCover;
   shader.fragmentShader = 'uniform float snowCover;\n'+shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
     diffuseColor.rgb = pow(diffuseColor.rgb, vec3(.80)) * vec3(1.08,1.04,1.01);
     if(snowCover>.0){
       float mineral=dot(diffuseColor.rgb,vec3(.28,.55,.17));
       float drift=.22+.57*smoothstep(.045,.35,mineral)+.08*sin(vMapUv.x*13.+vMapUv.y*5.);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.84,.88),clamp(drift,0.,.89));
     }`);
 };
 const curb=batch.type(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({map:gardenTexture('stone'),color:0xe0c49e})),wood=batch.type(new T.BoxGeometry(1,1,1),surface(0xa98663,.82)),bronze=batch.type(new T.CylinderGeometry(.78,1,1,8),m.patina),finial=batch.type(new T.SphereGeometry(1,12,7),m.brass);
 const shade=new T.MeshStandardMaterial({color:0xfbe3b3,emissive:0xffc477,emissiveIntensity:0,roughness:.37});
 const lampLens=batch.type(new T.SphereGeometry(1,10,8),shade);
 const glow=lamplightSurfaces(root);
 for(const walk of walks){
  const p=walk.pts,pos=[],uv=[],idx=[];let dist=0;
  for(let i=0;i<p.length;i++){
   const v=p[Math.min(i+1,p.length-1)].clone().sub(p[Math.max(0,i-1)]).normalize(),cx=p[i].x,cz=p[i].z;if(i)dist+=p[i].distanceTo(p[i-1]);
   for(let k=0;k<5;k++){const offset=(k/4-.5)*walk.w,x=cx-v.z*offset,z=cz+v.x*offset;pos.push(x,soilY(x,z)+.063,z);uv.push(offset/2.6,dist/2.6);
    if(i+1<p.length&&k<4){const a=i*5+k;idx.push(a,a+1,a+5,a+1,a+6,a+5);}}
   if(i>0&&i<p.length-1&&i%2===0)for(const sign of [-1,1]){
    const off=(walk.w*.5+.08)*sign,x=cx-v.z*off,z=cz+v.x*off;
    if(roadMargin(x-v.z*sign*.20,z+v.x*sign*.20)<.01||soilY(x,z)<-.1)continue;
    batch.at(curb,x,soilY(x,z)+.068,z,.14,.11,.86,0xffffed,Math.atan2(v.x,v.z));
   }
  }put(root,indexed(pos,idx,uv),m.paving);
 }
 for(const b of bridges)bridge(root,b,m);
 overlook(root,m);fountain(root,m);
 for(let i=0;i<20;i++){const z=-16.38-i*.24,y=groundY(0,z)+.069,w=4.45+.58*Math.cos(i/20*Math.PI);batch.at(curb,0,y-.045,z,w,.14,.275,0xf6e3ca);}
 root.userData.lampPositions=[];
 const hood=batch.type(new T.ConeGeometry(1,1,6),m.patina);
 function lantern(x,z){
  const y=groundY(x,z);glow.add(x,z,y);root.userData.lampPositions.push([x,y+1.98,z]);
  batch.at(finial,x,y+.095,z,.20,.12,.20,0xcdba93);batch.at(bronze,x,y+.96,z,.046,1.77,.046);
  batch.at(finial,x,y+1.76,z,.118,.076,.118);batch.at(lampLens,x,y+1.984,z,.148,.205,.149);
  batch.at(hood,x,y+2.245,z,.223,.19,.223,0xe6d1aa);
  for(const h of [.18,.29,1.58,1.69])batch.at(finial,x,y+h,z,h<.3?.105:.073,.035,h<.3?.105:.073);
  for(let k=0;k<4;k++){const a=k*tau/4+.785;batch.at(bronze,x+.107*Math.cos(a),y+1.985,z+.107*Math.sin(a),.014,.351,.014);}
  batch.at(finial,x,y+2.205,z,.207,.071,.207,0xb4bd9d);batch.at(finial,x,y+2.315,z,.053,.099,.053);
 }
 [[1,16.9],[5.8,17],[2.3,25.4],[6.9,24.8],[-10.2,7.6],[9.85,5.2],[-10.1,-5.3],[7.8,-8.7],[17.9,10.1],[24.8,-17],[-19,9],[-3.4,-18.4],[3.4,-18.4]].forEach(p=>lantern(...p));glow.finish();
 for(const [x,z,a] of [[-8.8,11.3,2.9],[8.3,11,-2.7],[-7.4,-12.3,1.4],[7.0,-10.4,-.9],[15.8,8.9,2.4],[-17,4,1.6],[8.6,16.2,-2.8]]){
  const y=groundY(x,z),tr=(dx,dz)=>[x+dx*Math.cos(a)+dz*Math.sin(a),z-dx*Math.sin(a)+dz*Math.cos(a)];
  for(const dx of [-.57,.57])for(const dz of [-.17,.17]){const [px,pz]=tr(dx,dz);batch.at(bronze,px,y+(dz>0?.23:.45),pz,.046,dz>0?.45:.91,.045);}
  for(const dz of [-.14,0,.14]){const [px,pz]=tr(0,dz);batch.at(wood,px,y+.47,pz,1.58,.065,.115,0xffead1,a);}
  for(const yy of [.71,.88]){const [px,pz]=tr(0,-.18);batch.at(wood,px,y+yy,pz,1.58,.12,.075,0xf9e1bd,a);}
 }
 for(const x of [-15.75,-13.30]){
  const z=16.05,y=groundY(x,z)+.10;batch.at(curb,x,y-.05,z,2.12,.105,1.16,0x75654a);
  for(const dz of [-.64,.64])batch.at(wood,x,y+.068,z+dz,2.42,.16,.115,0xd7bb94);
  for(const dx of [-1.16,1.16])batch.at(wood,x+dx,y+.068,z,.11,.16,1.38,0xd7bb94);
  for(let j=0;j<7;j++)for(const dz of [-.26,.16])batch.at(flora.grass,x-.90+j*.30,y+.03,z+dz,.50,.61,.50,0xadc976,j);
 }
 return level=>{glow.set(level);shade.emissiveIntensity=.025+level*2.35;shade.color.set(level>.52?0xf9d99b:0xfbe3b3);};
}
