import {walkSurface} from "./walk-surfaces.js";
import * as T from 'three';
import {vec,tau,point,seeded,surface,shape,put,oval,rod,stroke,box,revolve,plaque,weld,bakeAssembly} from './sculpt.js';
import {pine,enamel,brass,honey,ivory,cedar,walnut,stone,slate,glassCircuit,lantern} from './fairground.js';
const randMat=[surface(0x34675e),surface(0x46796a),surface(0x548574),surface(0x416f66),surface(0x416a5a)];
let oak;
const media=[new URL('./media/oak-branch-0.webp',import.meta.url),new URL('./media/oak-branch-1.webp',import.meta.url),new URL('./media/oak-branch-2.webp',import.meta.url)];
function bark(){
 if(oak)return oak;
 oak=new T.MeshStandardMaterial({color:typeof document==='undefined'?0x9b7752:0xfff4db,vertexColors:true,roughness:.96});
 if(typeof document!=='undefined'){
  const map=new T.TextureLoader().load(new URL('./media/oak-bark.webp',import.meta.url).href);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;oak.map=map;oak.bumpMap=map;oak.bumpScale=.054;
 }
 return oak;
}
function bough(group,knots,radii,seed,detail=20){
 const curve=new T.CatmullRomCurve3(knots.map(p=>vec(...p))),slices=knots.length*7,frame=curve.computeFrenetFrames(slices,false);
 const xyz=[],idx=[],uv=[],col=[],rng=seeded(seed),phase=rng()*tau,len=curve.getLength();
 for(let j=0;j<=slices;j++){
  const t=j/slices,p=curve.getPointAt(t),f=t*(radii.length-1),k=Math.min(radii.length-2,Math.floor(f)),r=T.MathUtils.lerp(radii[k],radii[k+1],f-k);
  for(let i=0;i<=detail;i++){
   const a=i/detail*tau,m=.95+.091*Math.cos(a*5+phase+t*2)+.050*Math.cos(a*9-t*2.7)+.069*Math.sin(a*3-t*4);
   const u=vec().copy(frame.normals[j]).multiplyScalar(Math.cos(a)).addScaledVector(frame.binormals[j],Math.sin(a)),v=p.clone().addScaledVector(u,m*r);
   xyz.push(...v.toArray());uv.push(i/detail*Math.max(1,Math.round(radii[0]*2.6)),len*t*.38+phase);
   const shade=.85+.094*t+.035*m;col.push(shade,shade*.98,shade*.91);const id=j*(detail+1)+i;
   if(j&&i)idx.push(id-detail-2,id-detail-1,id,id-detail-2,id,id-1);
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();put(group,geo,bark());
}
function foliage(root,bouquets,rng){
 // Leaf sprays branch off many separately placed tips, so the canopy opens around the limbs.
 const mats=media.map(url=>{
  const mat=new T.MeshStandardMaterial({color:typeof document==='undefined'?0x708243:0xf6edce,side:T.DoubleSide,alphaTest:.43,roughness:1,vertexColors:true});
  mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);');};
  if(typeof document!=='undefined'){const tex=new T.TextureLoader().load(url.href);tex.colorSpace=T.SRGBColorSpace;mat.map=tex;}return mat;
 });
 for(let variation=0;variation<3;variation++){
  const pos=[],norm=[],uv=[],idx=[],colors=[],right=vec(),up=vec(),q=new T.Quaternion(),e=new T.Euler();
  for(const [cx,cy,cz,radius] of bouquets){
   const count=Math.round(8+radius*3.3);
   for(let n=0;n<count;n++){
    const az=rng()*tau,level=rng()*1.58-.78,spread=Math.sqrt(1-level*level)*radius*rng()**.24;
    const p=vec(cx+Math.sin(az)*spread,cy+radius*.60*level,cz+Math.cos(az)*spread);
    e.set(-.27-level*.55,az+rng()*.88,(rng()-.5)*.89,'YXZ');q.setFromEuler(e);
    const width=radius*(.72+rng()*.55),height=width*(.67+rng()*.20);
    right.set(width/2,0,0).applyQuaternion(q);up.set(0,height/2,0).applyQuaternion(q);
    const start=pos.length/3,surfaceNormal=vec(Math.sin(az)*.53,.59+.20*level,Math.cos(az)*.53).normalize();
    // A folded center seam catches light without drawing rectangular card borders at oblique angles.
    for(let j=0;j<=2;j++)for(let k=0;k<=2;k++){
     const corner=p.clone().addScaledVector(right,k-1).addScaledVector(up,j-1).addScaledVector(surfaceNormal,(1-Math.abs(k-1))*.16*width);
     pos.push(...corner.toArray());norm.push(...surfaceNormal.toArray());uv.push(k/2,j/2);
     const tone=.72+.13*level+.14*rng();colors.push(tone,tone+.045,tone-.028);
     if(j&&k){const id=start+j*3+k;idx.push(id-4,id-3,id,id-4,id,id-1);}
    }
   }
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('normal',new T.Float32BufferAttribute(norm,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.setIndex(idx);const leaf=put(root,geom,mats[variation]);leaf.castShadow=false;
 }
}
function arched(width,height){
 const s=new T.Shape(),r=width/2,h=height-r;s.moveTo(-r,0);s.lineTo(-r,h);
 s.bezierCurveTo(-r,h+r*.58,-r*.6,height,0,height);s.bezierCurveTo(r*.6,height,r,h+r*.58,r,h);s.lineTo(r,0);s.closePath();return s;
}
function window(g,lights,x,y,z,w,h,door=false){
 const frame=point('拱窗',[x,y,z]);g.add(frame);
 plaque(frame,walnut,arched(w,h),.065,undefined,undefined,undefined,.023);
 plaque(frame,brass,arched(w*.884,h*.924),.036,[0,.035,.072],undefined,undefined,.009);
 plaque(frame,door?pine:lights.glass,arched(w*.755,h*.826),.023,[0,.068,.112],undefined,undefined,.008);
 if(!door){
  box(frame,walnut,[0,h*.461,.153],[w*.041,h*.73,.043]);box(frame,walnut,[0,h*.49,.155],[w*.73,.037,.044]);
  box(frame,cedar,[0,.04,.17],[w*1.06,.067,.164]);
 }else{
  oval(frame,lights.glass,[0,h*.70,.162],[w*.17,w*.20,.026],undefined,18);box(frame,brass,[0,h*.70,.19],[.027,w*.37,.025]);box(frame,brass,[0,h*.70,.19],[w*.32,.023,.023]);
  oval(frame,honey,[w*.235,h*.34,.184],[.049,.049,.032],undefined,12);
 }
 weld(frame);
}
function shingleHut(parent,lights,pos,angle,r){
 const g=point('树干小屋',pos);g.rotation.y=angle;g.scale.setScalar(r);parent.add(g);
 revolve(g,walnut,[[.94,-.09],[1.07,.03],[1.02,.155],[.82,.22],[.78,1.27],[.97,1.35]],20);
 revolve(g,cedar,[[.80,.15],[.825,.28],[.80,1.31]],20);
 window(g,lights,.0,.20,.813,.84,1.11);
 for(const side of [-1,1]){
  const sideWindow=point('侧花窗',[side*.681,.06,.403]);sideWindow.rotation.y=side*1.09;g.add(sideWindow);
  window(sideWindow,lights,0,.22,.051,.54,.81);
 }
 const tile=shape('oak-scale',()=>{const s=new T.Shape();s.moveTo(-.48,.52);s.lineTo(.48,.52);s.lineTo(.48,-.26);s.quadraticCurveTo(.17,-.61,0,-.66);s.quadraticCurveTo(-.24,-.56,-.48,-.27);s.closePath();return new T.ExtrudeGeometry(s,{depth:.06,bevelEnabled:false,curveSegments:4});});
 const roofR=[1.13,.94,.72,.51,.335,.174],roofY=[1.32,1.46,1.63,1.80,1.96,2.11];
 revolve(g,pine,roofR.map((x,i)=>[x,roofY[i]]),26);
 for(let i=0;i<5;i++){
  const count=22-i*3;
  for(let j=0;j<count;j++){
   const a=(j+(i%2)*.5)*tau/count,r=(roofR[i]+roofR[i+1])*.51,h=(roofY[i]+roofY[i+1])*.5;
   const m=put(g,tile,randMat[(j*3+i*7)%5],[Math.sin(a)*r,h,Math.cos(a)*r],[tau*r/count*1.045,.271,.23]);m.rotation.set(-.80,a,0,'YXZ');
  }
 }
 revolve(g,brass,[[0,2.08],[.16,2.10],[.104,2.22],[.035,2.32],[0,2.39]],12);
 for(const side of [-1,1])lantern(g,lights,[side*.57,.56,.79],.21);
 weld(g);return g;
}
function ramp(t){
 const u=T.MathUtils.clamp(t,0,1),a=10.3673*u,r=4.72-.45*u+.15*Math.sin(a*2.1);
 return vec(r*Math.sin(a),.15+u*9.8,r*Math.cos(a));
}
function decking(g,lights){
 const root=g.parent;
 const top=[],low=[],count=186;
 for(let i=0;i<=count;i++){
  const u=i/count,p=ramp(u),a=10.3673*u,s=Math.sin(a),c=Math.cos(a);
  const edge=p.clone().add(vec(s*.67,.75,c*.67));
  if(u<.984){top.push(edge);low.push(edge.clone().add(vec(0,-.36,0)));}
  if(i<count){
   // Cut both ends radially so neighbouring boards meet across the full width.
   const q=ramp((i+1)/count),nextAngle=(i+1)/count*10.3673;
   const side=vec(s,0,c).multiplyScalar(.715),nextSide=vec(Math.sin(nextAngle),0,Math.cos(nextAngle)).multiplyScalar(.715);
   const corners=[p.clone().sub(side),p.clone().add(side),q.clone().add(nextSide),q.clone().sub(nextSide)];
   const vertices=corners.concat(corners.map(v=>v.clone().add(vec(0,-.122,0))));
   const geo=new T.BufferGeometry();
   geo.setAttribute("position",new T.Float32BufferAttribute(vertices.flatMap(v=>v.toArray()),3));
   geo.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1],2));
   geo.setIndex([0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]);geo.computeVertexNormals();
   const board=put(g,geo,i%4===0?walnut:cedar);
   walkSurface(root,board);
  }
  if(i%5===0&&u<.984){
   rod(g,enamel,edge.clone().add(vec(0,-.82,0)),edge,.052,.036,8);oval(g,honey,edge.toArray(),[.066,.064,.066],undefined,8);
   if(i%15===5){lantern(g,lights,edge.toArray(),.24);}
   if(i%10===0){
     const bind=Array.from({length:19},(_,j)=>{const u=j/18,a=u*tau*2.7;return [edge.x+.053*Math.cos(a),edge.y-.17+u*.09,edge.z+.053*Math.sin(a)];});
     stroke(g,cord,bind,.010,20,5);
   }
  }
  if(i%17===6&&i>16){rod(g,walnut,[p.x*.22,p.y-1.54,p.z*.22],[edge.x,p.y-.13,edge.z],.132,.089,10);}
 }
 stroke(g,cedar,top,.066,186,8);stroke(g,enamel,low,.035,186,7);
}
function terrace(g,lights,y,r,phase,roofColor){
 const steps=92,deck=point('环木露台',[0,y,0]);g.add(deck);
 const pos=[],uv=[],idx=[],edges=[],lowerEdge=[];
 for(let j=0;j<=steps;j++){
  const a=j/steps*tau,rr=r+.12*Math.cos(3*a+phase)+.105*Math.sin(2*a);
  const normal=vec(Math.sin(a),0,Math.cos(a));
  const outer=normal.clone().multiplyScalar(rr),inner=normal.clone().multiplyScalar(rr-1.18);
  pos.push(...outer.toArray(),...inner.toArray());uv.push(j/steps*20,0,j/steps*20,1);
  if(j){const i=j*2;idx.push(i-2,i-1,i,i-1,i+1,i);}
  edges.push(outer.clone().add(vec(0,.65,0)));lowerEdge.push(outer.clone().add(vec(0,-.13,0)));
  if(j%2===0&&j<steps)rod(deck,walnut,inner,outer,.009,.009,5);
  if(j%4===0&&j<steps){
    rod(deck,enamel,outer.clone().add(vec(0,-.13,0)),edges.at(-1),.040,.028,9);
    oval(deck,brass,edges.at(-1).toArray(),[.055,.058,.055],undefined,8);
    if(j%12===0)lantern(deck,lights,edges.at(-1).clone().add(vec(0,.008,0)).toArray(),.20);
    if(j%8===0){
     const start=normal.clone().multiplyScalar(1.24).add(vec(0,-1.04,0));rod(deck,walnut,start,outer.clone().add(vec(0,-.18,0)),.107,.079,10);
    }
  }
 }
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx);geom.computeVertexNormals();
 cedar.side=T.DoubleSide;walkSurface(g.parent,put(deck,geom,cedar),true);stroke(deck,cedar,edges,.063,92,8);stroke(deck,walnut,lowerEdge,.119,92,9);
 // Tucked lights and one continuous festoon physically follow the balcony edge.
 const festoon=[];
 for(let j=0;j<=92;j++){const a=j/92*tau,rr=r+.12*Math.cos(3*a+phase)+.105*Math.sin(2*a);
 const p=vec(rr*Math.sin(a),.38-.12*Math.abs(Math.sin(a*6)),rr*Math.cos(a));festoon.push(p);
 if(j%3===1)lights.add(deck,p,.036);}
 stroke(deck,brass,festoon,.013,92,5);
 const main=shingleHut(deck,lights,[.14,0,1.55],.05,1.36);main.scale.multiply(vec(1.15,1.13,1));
 shingleHut(deck,lights,[-.09,0,-1.85],Math.PI,1.05);
 const wings=[[-2.07,.41,-1.05],[2.09,.15,1.32]];
 for(let j=0;j<wings.length;j++){const [x,z,ay]=wings[j];shingleHut(deck,lights,[x,0,z],ay,.94);}
 weld(deck);
}
const cord=surface(0xb89465,.96),cordDark=surface(0x967950,.96);
function hemp(g,points,thickness=.020,turns=10){
 const path=new T.CatmullRomCurve3(points.map(p=>Array.isArray(p)?vec(...p):p)),count=turns*5,frame=path.computeFrenetFrames(count,false);
 for(let i=0;i<2;i++){
  const vertices=[];
  for(let j=0;j<=count;j++){
   const a=j/count*tau*turns+i*Math.PI,center=path.getPointAt(j/count);
   vertices.push(center.addScaledVector(frame.normals[j],thickness*.48*Math.cos(a)).addScaledVector(frame.binormals[j],thickness*.48*Math.sin(a)));
  }
  stroke(g,i?cord:cordDark,vertices,thickness*.55,count,5);
 }
}
function rootsAndGarden(g,lights,rng){
 const moss=surface(0x747f4d,.95),pink=surface(0xc9969c,.8),yellow=surface(0xe6bf6b,.86),leaf=surface(0x70854a,.86);
 const boulder=shape('rootstone',()=>{const geometry=new T.IcosahedronGeometry(1,1),p=geometry.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+.12*Math.sin(5*x+2*y)*Math.cos(4*z);p.setXYZ(i,x*f,y*f,z*f);}geometry.computeVertexNormals();return geometry;});
 for(let i=0;i<45;i++){
  const a=.53+rng()*(tau-1.07),r=2.28+rng()*1.71,x=r*Math.sin(a),z=r*Math.cos(a),h=.16+rng()*.29;
  put(g,boulder,i%3?stone:moss,[x,h*.41,z],[.19+rng()*.48,h,.20+rng()*.33],[rng()*.24,a,rng()*.18]);
  if(i%3===0){const flowerColor=i%2?pink:yellow;
   for(let j=0;j<4;j++){const dx=x+(rng()-.5)*.41,dz=z+(rng()-.5)*.33,top=.24+rng()*.44;rod(g,leaf,[dx,.02,dz],[dx+.034,top,dz],.012,.007,5);
   for(let k=0;k<5;k++){const ang=k*tau/5;oval(g,flowerColor,[dx+.034+.040*Math.sin(ang),top+.009,dz+.040*Math.cos(ang)],[.042,.015,.038],undefined,7);}
   oval(g,yellow,[dx+.034,top+.019,dz],[.027,.021,.027],undefined,7);}
  }
 }
 // Shoots of old roots curl underneath the entry sill and brace the foot of the boardwalk.
 for(const s of [-1,1]){
  bough(g,[[s*.45,3.61,1.43],[s*.82,2.63,1.68],[s*1.16,1.35,1.94],[s*1.47,.35,2.24],[s*2.17,.061,3.15]],[.281,.31,.3,.237,.045],831+s,16);
  for(let j=0;j<4;j++){const angle=s*(.82+j*.20),r=2.12+.44*j;
   bough(g,[[1.27*s,1.02,1.44],[r*.82*Math.sin(angle),.33,r*.82*Math.cos(angle)],[r*Math.sin(angle),.08,r*Math.cos(angle)]],[.14,.108,.033],380+j,10);}
 }
 // Hanging lamp ropes loop back to their living branch instead of ending in midair.
 for(const pts of [
  [[-3.74,11.32,.02],[-4.62,10.89,.30],[-5.80,11.8,.42]],
  [[3.85,12.12,-.68],[4.63,11.69,-.62],[5.34,12.49,-.52]],
  [[-1.20,9.20,.62],[-2.98,8.42,.71],[-3.44,7.41,1.09]]
 ])hemp(g,pts,.032,14);
}
function pinecone(g,x,y,z,scale){
 const cone=point('松果',[x,y,z]);cone.scale.setScalar(scale);g.add(cone);
 for(let j=0;j<6;j++)for(let k=0;k<7;k++){
  const a=(k+(j%2)*.5)*tau/7,r=.142*Math.sin((j+.8)*Math.PI/7);
  oval(cone,j%2?walnut:cedar,[r*Math.sin(a),-.061*j,r*Math.cos(a)],[.069,.068,.041],[-.2,a,0],9);
 }
 weld(cone);
}
function chime(root,lights,position){
 const wind=point('松果风铃',position);root.add(wind);
 rod(wind,brass,[0,0,0],[0,-.57,0],.017,.017,7);revolve(wind,cedar,[[.05,0],[.42,-.067],[.44,-.112],[.38,-.149]],18,[0,-.57,0]);
 for(let j=0;j<5;j++){const a=j*tau/5,x=Math.sin(a)*.33,z=Math.cos(a)*.33,len=.32+.13*(j%3);
  rod(wind,brass,[x,-.70,z],[x,-.90,z],.008,.008,5);
  if(j%2)pinecone(wind,x,-.92,z,.77);else revolve(wind,honey,[[.047,0],[.052,-.034],[.052,-len],[.034,-len],[.034,-.035]],10,[x,-.908,z]);
 }
 const line=vec(0,-1.48,0);rod(wind,walnut,[0,-.70,0],line,.008,.008,5);oval(wind,brass,[0,-1.56,0],[.05,.155,.038],nullRot,11);weld(wind);return wind;
}
const nullRot=[0,0,0];
export function makeTreehouse(){
 const root=point('风铃橡树屋'),wood=point('古橡树'),carpentry=point('木屋与廊桥'),lights=glassCircuit(root),rng=seeded(9931),bouquets=[];root.add(wood,carpentry);
 bough(wood,[[0,-.27,.04],[-.38,1.65,.16],[-.25,4.70,.04],[.07,7.43,-.03],[-.52,10.36,-.24],[-.69,13.45,-.28],[-2.04,15.37,-.29]],[2.03,1.79,1.56,1.42,.94,.53,.09],79,32);
 for(let i=0;i<12;i++){
  const a=i*tau/12+.20,s=Math.sin(a),c=Math.cos(a),r=3.35+rng()*.92;
  bough(wood,[[s*.62,3.36,c*.63],[s*1.22,1.76,c*1.23],[s*r*.62,.44,c*r*.66],[s*r,-.16,c*r]],[.72,.82,.48,.067],i*11,14);
 }
 // Surveyed silhouettes: low westward bough, rising rear fork, broad eastward arm,
 // and a deliberately open window over the front gallery.
 const major=[
  [[-.4,4.6,-.1],[-1.67,6.9,-.58],[-1.46,9.61,-.68],[-3.56,11.37,-.28],[-5.84,11.72,.42],[-7.91,13.23,.69]],
  [[-.3,6.6,.1],[-.75,8.78,.86],[-2.17,10.96,1.33],[-2.91,12.25,2.96],[-4.77,12.62,3.76],[-6.37,13.90,3.38]],
  [[.29,4.2,-.28],[1.25,6.69,-.97],[1.93,8.05,-.69],[1.47,10.74,-.35],[3.85,12.14,-.69],[6.92,12.93,-.38],[8.05,14.43,.32]],
  [[0,7.46,-.31],[.64,9.57,-.68],[2.38,11.86,-2.12],[3.18,12.32,-4.38],[4.93,14.37,-5.07]],
  [[-.49,6.47,-.32],[-1.12,9.21,-1.76],[-2.87,12.43,-2.52],[-4.14,13.18,-3.59],[-5.04,14.65,-4.85]],
  [[.18,8.97,-.45],[.72,11.27,-1.04],[.27,13.07,-2.21],[.59,14.76,-3.41],[-.47,16.20,-4.72]],
  [[.30,6.88,.16],[1.46,9.20,.84],[2.57,10.23,1.75],[3.78,10.63,2.35],[5.94,11.79,3.52]],
  [[-.37,8.14,-.29],[-.95,10.61,-.89],[-.80,12.92,-.61],[-2.09,14.94,.05],[-2.37,16.54,.91]],
  [[.31,9.24,-.48],[1.34,11.74,.18],[1.65,13.93,-.12],[3.07,15.54,1.19],[4.35,16.06,1.08]]
 ];
 major.forEach((line,i)=>{
  const radii=line.map((_,j)=>.07+.85*(1-j/(line.length-1))**.76);
  bough(wood,line,radii,522+i,24);
  const near=vec(...line[line.length-3]),joint=vec(...line[line.length-2]),tip=vec(...line.at(-1));
  const outward=tip.clone().sub(joint);outward.y=0;outward.normalize();const across=vec(outward.z,0,-outward.x);
  const size=1.74+rng()*.56;bouquets.push([tip.x,tip.y+.56,tip.z,size]);
  for(const s of [-1,1]){
   const second=joint.clone().addScaledVector(outward,1.65+rng()*1.22).addScaledVector(across,s*(1.01+rng()*.77));second.y+=1.77+rng()*.77;
   const bend=near.clone().lerp(second,.66).addScaledVector(across,s*.38);bend.y-=.41;
   bough(wood,[near.toArray(),bend.toArray(),second.toArray()],[.36,.217,.045],i*39+s,15);
   bouquets.push([second.x,second.y+.53,second.z,1.78+rng()*.58]);
   const twig=tip.clone().lerp(second,.56).addScaledVector(across,s*.49);twig.y=tip.y+1.44;
   bough(wood,[joint.toArray(),tip.clone().lerp(twig,.4).toArray(),twig.toArray()],[.24,.133,.038],i*23+s,11);
   bouquets.push([twig.x,twig.y+.33,twig.z,1.33+rng()*.54]);
  }
 });
 const backTier=[[-2.18,16.93,-2.30,2.43],[.26,17.94,-1.36,2.54],[2.21,16.88,-2.02,2.19],[-3.58,15.16,-1.18,2.28],[1.46,16.43,1.80,2.24],[-6.92,12.00,1.63,1.80],[-7.04,12.29,-.04,1.79],[6.64,12.43,2.28,1.87],[6.2,13.94,1.3,1.65],[-4.98,14.44,-1.03,2.25],[.18,15.88,-4.24,2.06]];
 bouquets.push(...backTier);
 // Tapered living buttresses cradle the balconies on the uphill and downhill faces.
 // Each fork returns to the trunk underneath the deck so its walking surface stays clear.
 for(const [y,r,phase] of [[3.15,3.73,.28],[6.46,3.64,.77],[9.65,3.52,.13]]){
  for(let i=0;i<6;i++){
   const a=phase+(i+.48)*tau/6;
   const station=(radius,dy,turn)=>[radius*Math.sin(a+turn),y+dy,radius*Math.cos(a+turn)];
   bough(wood,[station(.86,-2.72,-.24),station(1.50,-1.68,-.16),
     station(2.40,-.70,-.07),station(r-.17,-.22,0)],[.54,.46,.30,.105],118+i,16);
   bough(wood,[station(1.51,-1.68,-.16),station(2.5,-.57,.13),
     station(r-.48,-.19,.22)],[.32,.21,.072],351+i,12);
  }
 }
 foliage(root,bouquets,rng);decking(carpentry,lights);rootsAndGarden(carpentry,lights,rng);
 // Each house is recessed into a branch fork and opens directly onto a distinct landing.
 for(const [u,r] of [[.085,1.1],[.31,1.07],[.82,.94]]){
  const p=ramp(u),a=u*10.3673,rr=Math.hypot(p.x,p.z)-1.62,x=rr*Math.sin(a),z=rr*Math.cos(a);
  revolve(carpentry,walnut,[[.67*r,-.35],[1.43*r,-.10],[1.49*r,0]],24,[x,p.y,z]);
  shingleHut(carpentry,lights,[x,p.y+.022,z],a,r);
 }
 terrace(carpentry,lights,3.15,3.73,.28);terrace(carpentry,lights,6.46,3.64,.77);terrace(carpentry,lights,9.65,3.52,.13);
 const porch=point('树根大门',[0,.10,2.14]);carpentry.add(porch);window(porch,lights,0,0,.02,1.63,2.05,true);
 for(let k=0;k<5;k++)walkSurface(root,box(porch,k%2?cedar:stone,[0,.028+.037*(4-k),.29+.23*k],[1.72+k*.102,.138,.34]));lantern(porch,lights,[-.98,1.16,.20],.32);lantern(porch,lights,[.98,1.16,.20],.32);
 // Short strings of amber bulbs drape beneath two outward branches, leaving the deck clear.
 for(const [left,right] of [[[-5.81,11.8,.42],[-2.91,12.25,2.96]],[[3.78,10.63,2.35],[5.94,11.79,3.52]]]){
   const at=t=>[left[0]+(right[0]-left[0])*t,left[1]+(right[1]-left[1])*t-.65*Math.sin(t*Math.PI),left[2]+(right[2]-left[2])*t];
   stroke(carpentry,walnut,Array.from({length:12},(_,i)=>at(i/11)),.017,16,6);
   for(let j=1;j<=9;j++){const p=at(j/10);p[1]-=.045;lights.add(carpentry,p,.052);}
 }
 const cabin=makeCanopyCabin(root,carpentry,lights);
 const bells=[chime(carpentry,lights,[-5.81,11.83,.42]),chime(carpentry,lights,[5.31,12.50,-.55])];
 lights.spill(carpentry,[.3,4.65,2.56],9.5,7.2);lights.spill(carpentry,[0,10.95,2.42],9,7.3);
 bakeAssembly(wood);bakeAssembly(carpentry,[...bells,cabin.wheel]);lights.finish();root.userData.path=ramp;root.userData.cabin=cabin;root.userData.update=t=>{cabin.update(t);bells.forEach((w,i)=>{w.rotation.z=.038*Math.sin(t*1.13+i);w.rotation.x=.016*Math.cos(t*.95+i);});};return root;
}

function makeCanopyCabin(root, carpentry, lights) {
 const end = ramp(1);
 const forward = end.clone().setY(0).normalize();
 const frame = point("树冠观星屋", end.toArray());
 frame.rotation.y = Math.atan2(forward.x, forward.z);
 carpentry.add(frame);
 const wall = surface(0xc29869), roof = surface(0x3e7467), cushion = surface(0xae778d);
 const glass = new T.MeshStandardMaterial({color:0xa7c8be,transparent:true,opacity:.34,depthWrite:false,roughness:.21});
 const front = 1.46, back = 5.52, halfWidth = 1.98, door = .82;
 const floor = box(frame, cedar, [0, -.11, 3.43], [halfWidth * 2, .22, 4.22]);
 const porch = box(frame, cedar, [0, -.11, .885], [1.60, .22, .91]);
 const threshold = box(frame, cedar, [0, -.11, .215], [.96, .22, .45]);
 walkSurface(root, floor);
 walkSurface(root, porch);
 walkSurface(root, threshold);
 for(let z=.12; z<5.49;z+=.28)
  box(frame, walnut, [0, .003, z], [z<.43?.95:z<1.32?1.59:3.94, .008, .017]);
 for(const side of [-1,1]){
  const x = side * halfWidth;
  // The front wall is built around the opening. The side windows have real glazing.
  box(frame, wall, [side * (halfWidth + door) / 2, 1.16, front], [halfWidth - door, 2.32, .15]);
  box(frame, wall, [x, .47, 3.5], [.16,.94,4.12]);
  box(frame, wall, [x, 2.18, 3.5], [.16,.28,4.12]);
  for(const z of [1.7,2.6,4.28,5.28]) box(frame,wall,[x,1.48,z],[.16,1.15,z===2.6||z===4.28?.50:.42]);
  for(const z of [2.1,3.45,4.8]){
   const pane=box(frame,glass,[x,1.49,z],[.061,1.08,z===3.45?1.17:.57]);pane.castShadow=false;
   box(frame,walnut,[x,1.47,z],[.20,.055,z===3.45?1.17:.57]);
  }
  box(frame, walnut, [side * door, 1.1, front - .01], [.11, 2.2, .23]);
  lantern(frame,lights,[side * 1.22,1.60,front-.15],.27);
  for(const z of [.32,.83,1.33])rod(frame,walnut,[side*.78,0,z],[side*.78,.73,z],.04);
  rod(frame,cedar,[side*.78,.72,.32],[side*.78,.72,1.33],.045);
  box(frame,cedar,[x*.48,.30,5.12],[1.55,.54,.67]);
  box(frame,cushion,[x*.48,.59,5.12],[1.54,.14,.64]);
  const slab=box(frame,roof,[side*1.04,2.68,3.46],[2.43,.17,4.69]);
  slab.rotation.z=-side*.32;
  for(let z=1.25;z<5.76;z+=.27){
   rod(frame,side>0?pine:enamel,[0,3.07,z],[side*2.17,2.37,z],.019);
  }
 }
 box(frame,wall,[0,2.24,front],[3.96,.25,.15]);
 box(frame,wall,[0,1.16,back],[3.96,2.32,.16]);
 box(frame,walnut,[0,2.24,front-.12],[1.80,.12,.15]);
 rod(frame,brass,[0,3.07,1.06],[0,3.07,5.84],.055);
 // Gables at both ends close the roof without closing the doorway.
 for(const z of [front,back]){
  const gable=new T.Shape();gable.moveTo(-1.98,2.28);gable.lineTo(0,3.02);gable.lineTo(1.98,2.28);gable.closePath();
  plaque(frame,wall,gable,.1,[0,0,z]);
 }
 oval(frame,pine,[0,.025,3.3],[1.21,.028,1.36],undefined,32);
 oval(frame,honey,[0,.042,3.3],[.99,.012,1.17],undefined,32);
 oval(frame,slate,[0,.055,3.3],[.91,.009,1.08],undefined,32);

 // Interactive star wheel: the rings and constellations turn together.
 const mobile=point("星图转盘",[0,1.47,5.32]);
 frame.add(mobile);
 const constellation=[[-.23,-.04],[-.38,.37],[-.19,.45],[0,.18],[.22,.45],[.39,.35],[.27,-.04],[.17,-.29],[-.16,-.29],[-.23,-.04]];
 oval(mobile,slate,[0,0,0],[.82,.82,.082],undefined,32);
 stroke(mobile,brass,Array.from({length:65},(_,i)=>[.78*Math.cos(i*tau/64),.78*Math.sin(i*tau/64),-.07]),.028,64,7);
 stroke(mobile,honey,constellation.map(([x,y])=>[x,y,-.107]),.018,30,6);
 for(const [x,y] of constellation.slice(0,-1))oval(mobile,lights.glass,[x,y,-.118],[.041,.041,.029],undefined,10);
 for(const [x,y] of [[-.59,.08],[.50,.22],[.42,-.47],[-.42,-.43],[.09,.63]])
  oval(mobile,ivory,[x,y,-.112],[.021,.021,.022],undefined,8);
 lights.spill(frame,[0,2.07,3.67],14,5.3);
 // Retain the wheel as an independent object when nearby static meshes are welded.
 weld(mobile);
 let target=0, angle=0, previous=null;
 function local(p) { return frame.worldToLocal(p.clone()); }
 function at(x,z) { return frame.localToWorld(vec(x,0,z)); }
 function space(p, margin=.22) {
  const {x,y,z}=local(p);
  if(y<-.13 || y>2.28-margin)return false;
  if(z>.32&&z<front+.45&&Math.abs(x)<door-margin)return true;
  return z>front+.09+margin && z<back-.73-margin && Math.abs(x)<halfWidth-.12-margin;
 }
 return {
  at,local,space,wheel:mobile,
  update(t) {
   const dt = previous === null ? 0 : Math.min(.1,t-previous);
   previous=t;
   angle=T.MathUtils.damp(angle,target,3.6,dt);
   mobile.rotation.z=angle;
  },
  turn() {
   target+=Math.PI/4;
   return ["找到了小兔星座","星星转到树梢上了","小兔星座侧过身了","星星绕过半扇窗了"][(Math.round(target/(Math.PI/4))-1)%4];
  },
 };
}

