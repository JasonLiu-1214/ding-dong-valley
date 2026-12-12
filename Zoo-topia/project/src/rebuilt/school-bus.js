import * as T from 'three';
import {point,vec,put,box,oval,rod,revolve,stroke,surface,seeded,bakeAssembly} from './sculpt.js';
import {lawnY,riverZ} from './garden-terrain.js';
import {coachGrade,coachRoute,coachHalfWidth,launchWorld,launchBasis} from './school-route.js';
import {buildCoach,coachSign} from './school-coach-body.js';

const honey=surface(0xc69956,.44,.25),paint=surface(0x497f74,.58,.14),deep=surface(0x365a54,.64),sandstone=surface(0xc3af8d,.89),plank=surface(0xae8862,.82),lightWood=surface(0xd0aa7b,.81),iron=surface(0x54675d,.53,.23);
const period=48;
function indexed(p,i,u,c){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));if(c)geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setIndex(i);geo.computeVertexNormals();return geo;
}
function laneTexture(){
 const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d'),px=g.createImageData(256,256),r=seeded(96493);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const i=(y*256+x)*4,n=(r()-.5)*18+3*Math.sin(x*.27+Math.sin(y*.12)*3)+2.5*Math.cos(y*.18);
  for(const [ch,base] of [[0,166],[1,148],[2,117]])px.data[i+ch]=base+n;px.data[i+3]=255;
 }g.putImageData(px,0,0);
 for(let j=0;j<2000;j++){const x=r()*256,y=r()*256;g.fillStyle=r()>.55?'rgba(218,208,176,.33)':'rgba(83,80,63,.23)';g.beginPath();g.ellipse(x,y,.25+r()*1.1,.20+r()*.66,r()*3.1,0,Math.PI*2);g.fill();}
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
}
function phases(t){
 const q=T.MathUtils.euclideanModulo(t,period)/period,ramp=.085;
 if(q<ramp)return q*q/(2*ramp*(1-ramp));
 if(q>1-ramp)return 1-(1-q)*(1-q)/(2*ramp*(1-ramp));
 return (q-ramp/2)/(1-ramp);
}
const grade=(x,z)=>coachGrade(x,z,lawnY,riverZ);
function coachSurface(){
 const group=point('溪林校车道'),p=[],idx=[],uv=[],colors=[],len=coachRoute.getLength(),N=470;
 const bank=surface(0xb0a080,.96);
 const samples=[];
 for(let i=0;i<=N;i++){
  const u=i/N,c=coachRoute.getPointAt(u),f=coachRoute.getTangentAt(u),side=vec(f.z,0,-f.x);
  const crossing=(c.x<-38.4||c.x< -32.1&&c.x> -35.8)&&Math.abs(c.z-riverZ(c.x))<3.84;
  samples.push({c,f,side,crossing});
  for(let j=0;j<7;j++){
   const off=coachHalfWidth*(j/3-1),x=c.x+side.x*off,z=c.z+side.z*off,y=grade(x,z);
   p.push(x,y+.010,z);uv.push(off/1.9,u*len/1.9);
   const t=[.79,.94,1.02,.97,1.02,.94,.79][j];colors.push(t,t,t);
   if(i<N&&j<6){const k=i*7+j;idx.push(k,k+1,k+7,k+1,k+8,k+7);}
  }
 }
 const gravel=put(group,indexed(p,idx,uv,colors),new T.MeshStandardMaterial({map:laneTexture(),vertexColors:true,roughness:.96,side:T.DoubleSide}));gravel.receiveShadow=true;gravel.castShadow=false;
 for(const sign of [-1,1]){
  const pos=[],u=[],id=[];
  for(let i=0;i<samples.length;i++){
   const {c,side}=samples[i];
   for(let j=0;j<2;j++){
    const off=sign*(coachHalfWidth+j*.23),x=c.x+side.x*off,z=c.z+side.z*off;
    pos.push(x,grade(x,z)+.003-.079*j,z);u.push(j,i*.17);
    if(i<N&&j===0){const k=i*2;id.push(k,k+2,k+1,k+1,k+2,k+3);}
   }
  }
  const shoulder=put(group,indexed(pos,id,u),bank);shoulder.material.side=T.DoubleSide;shoulder.castShadow=false;
 }
 let segment=[];
 function timberBridge(data){
  if(data.length<5)return;
  for(let i=0;i<data.length;i++){
   const {c,f,side}=data[i],yaw=Math.atan2(f.x,f.z),y=grade(c.x,c.z);
   const m=box(group,i%4?plank:lightWood,[c.x,y+.021,c.z],[3.59,.093,len/N-.009],[0,yaw,0]);m.castShadow=false;
   if(i===0||i===data.length-1||i%7===0)for(const s of [-1,1]){
    const x=c.x+s*side.x*1.83,z=c.z+s*side.z*1.83;
    box(group,deep,[x,y-.15,z],[.115,1.82,.115],[0,yaw,0]);oval(group,honey,[x,y+.82,z],[.080,.099,.080],[0,0,0],9);
   }
  }
  for(const s of [-1,1])for(const h of [-.15,.41,.69]){
   const path=data.filter((_,i)=>i%4===0||i===data.length-1).map(({c,side})=>[c.x+s*side.x*1.82,grade(c.x,c.z)+h,c.z+s*side.z*1.82]);
   stroke(group,h<0?plank:paint,path,h<0?.14:.038,path.length*3,6);
  }
 }
 for(const item of samples){if(item.crossing)segment.push(item);else if(segment.length){timberBridge(segment);segment=[];}}if(segment.length)timberBridge(segment);
 // Fixed features are grouped by finish; retain the long road as a single seam-free ribbon.
 bakeAssembly(group);return group;
}
function busStop(root,groundY){
 const launch=launchBasis(),g=point('溪畔校巴站',[launch.p.x,0,launch.p.z]);g.rotation.y=launch.angle;root.add(g);
 const center=launchWorld(-2.98,-.37),baseY=groundY(...center)+.09,w=1.74,l=4.82,x=-2.77,z=-.40;
 box(g,sandstone,[x,baseY-.063,z],[w,.13,l]);box(g,lightWood,[x,baseY+.015,z],[w-.05,.032,l-.07]);
 for(const along of [-2.16,1.07]){
  const side=-3.45;revolve(g,honey,[[.11,0],[.14,.067],[.09,.12],[.07,.21]],10,[side,baseY,along]);
  rod(g,paint,[side,baseY+.12,along],[side,baseY+2.06,along],.057,.047,10);
  stroke(g,honey,[[side,baseY+1.65,along],[side+.14,baseY+1.88,along],[side+.43,baseY+2.04,along],[side+.62,baseY+2.075,along]],.026,13,6);
 }
 // A gently curved canopy shades the bench, leaving a clear aisle to the folding door.
 const verts=[],idx=[],uv=[],K=14;
 for(let j=0;j<2;j++)for(let k=0;k<=K;k++){
  const t=k/K,sx=-3.69+t*1.72,yy=baseY+2.04+.16*Math.sin(t*Math.PI)-.065*t,zz=j===0?-2.47:1.38;
  verts.push(sx,yy,zz);uv.push(t,j);if(j===0&&k<K)idx.push(k,k+K+1,k+1,k+1,k+K+1,k+K+2);
 }
 const canopy=put(g,indexed(verts,idx,uv),new T.MeshStandardMaterial({color:0x6e9788,roughness:.62,metalness:.16,side:T.DoubleSide}));
 for(const along of [-2.47,1.38])stroke(g,honey,Array.from({length:K+1},(_,i)=>[-3.69+1.72*i/K,baseY+2.04+.16*Math.sin(i/K*Math.PI)-.065*i/K,along]),.033,18,6);
 for(const along of [-1.91,-.61])for(const side of [-3.39,-3.02])rod(g,iron,[side,baseY,along],[side,baseY+.454,along],.043,.039);
 for(const side of [-3.36,-3.20,-3.04])box(g,plank,[side,baseY+.47,-1.25],[.127,.07,1.80]);
 for(const y of [.69,.86])box(g,plank,[-3.46,baseY+y,-1.25],[.071,.12,1.82]);
 const sx=-2.33,sz=1.62;rod(g,paint,[sx,baseY+.022,sz],[sx,baseY+2.13,sz],.056,.045,12);
 oval(g,cream,[sx,baseY+2.13,sz],[.067,.34,.34],[0,0,0],16);
 put(g,new T.PlaneGeometry(.52,.29),coachSign('校巴站','#e2c277','#385b52',288,130),[sx+.070,baseY+2.13,sz],[1,1,1],[0,Math.PI/2,0]);
 put(g,new T.PlaneGeometry(.52,.29),coachSign('校巴站','#e2c277','#385b52',288,130),[sx-.070,baseY+2.13,sz],[1,1,1],[0,-Math.PI/2,0]);
 for(const side of [-3.68,-1.985])box(g,honey,[side,baseY+2.018,-.54],[.047,.054,3.89]);
 const coords=launchWorld(-1.80,.66),approach=point('校巴候车点',[-1.80,Math.max(groundY(...coords),baseY+.03),.66]),threshold=point('站台边缘',[-1.39,grade(...launchWorld(-1.39,.61))+.023,.61]);g.add(approach,threshold);
 bakeAssembly(g);return {station:coords,approach,threshold};
}
const cream=surface(0xf6e0b7,.63);
export function makeSchoolBus(groundY){
 const root=point('溪林校园巴士'),coach=buildCoach(),bus=coach.vehicle;root.add(coachSurface(),bus);
 const stop=busStop(root,groundY),range=coachRoute.getLength(),warmLamp=new T.PointLight(0xffdb96,.1,3.8,2);
 warmLamp.position.set(0,2.31,-.62);bus.add(warmLamp);
 const data=root.userData;
 Object.assign(data,{period,vehicle:bus,station:stop.station,seats:coach.seats,seat:coach.seats[0],cabinLook:[-.34,.037,1],
  access:{approach:stop.approach,threshold:stop.threshold,seats:coach.views,entrySteps:coach.steps,aisle:coach.aisle},
  doorParts:[coach.door.hinge,coach.door.knuckle],wheels:coach.wheels});
 data.setDoor=(u,seatIndex=0)=>{coach.door.set(T.MathUtils.clamp(u,0,1));};
 data.setLightLevel=n=>{const f=T.MathUtils.clamp(n,0,1);coach.lights.head.emissiveIntensity=.07+3.35*f;coach.lights.amber.emissiveIntensity=.032+1.23*f;coach.lights.red.emissiveIntensity=.045+1.74*f;coach.lights.cabin.emissiveIntensity=.06+1.62*f;warmLamp.intensity=.12+3.3*f;};
 data.update=t=>{
  const fraction=phases(t),pos=coachRoute.getPointAt(fraction),forward=coachRoute.getTangentAt(fraction),right=vec(forward.z,0,-forward.x);
  const sample=(side,along)=>grade(pos.x+right.x*side+forward.x*along,pos.z+right.z*side+forward.z*along);
  const front=sample(0,1.55),rear=sample(0,-1.42),pavement=grade(pos.x,pos.z);
  const span=Math.abs(pos.z-riverZ(pos.x))<3.86&&pos.x< -32.1?.071:.014;
  bus.position.set(pos.x,(front+rear)*.39+pavement*.22+span,pos.z);
  bus.rotation.set(-Math.atan2(front-rear,2.97),Math.atan2(forward.x,forward.z),Math.atan2(sample(.91,0)-sample(-.91,0),1.82),'YXZ');
  const delta=.003,prev=coachRoute.getTangentAt(T.MathUtils.euclideanModulo(fraction-delta,1)),next=coachRoute.getTangentAt((fraction+delta)%1);
  const turn=Math.atan2(prev.z*next.x-prev.x*next.z,prev.dot(next));
  const steer=T.MathUtils.clamp(Math.atan(2.97*turn/(2*delta*range)),-.44,.44);
  for(const wheel of coach.wheels)wheel.rotation.set(fraction*range/.427,wheel.position.z>0?steer:0,0,'YXZ');
 };
 data.setDoor(0);data.setLightLevel(.35);data.update(0);root.updateMatrixWorld(true);return root;
}
