import * as T from 'three';
import {vec,tau,point,surface,shape,put,oval,rod,stroke,plaque,box,revolve,toroid,weld} from './sculpt.js';
export const enamel=surface(0x497e75,.49,.15),pine=surface(0x285b55,.57,.13),brass=surface(0xc79a58,.33,.46),honey=surface(0xe5bd70,.39,.31),ivory=surface(0xf4ddb2,.68),rose=surface(0xce8c86,.65),linen=surface(0xf7ddae,.92);
export const cedar=surface(0xaa7652,.88), walnut=surface(0x77523b,.84), stone=surface(0xbda88b,.91),slate=surface(0x3c726b,.73),denim=surface(0x7497a3,.77);
export const ring=(g,mat,r,t,y=0)=>toroid(g,mat,r,t,[0,y,0],[Math.PI/2,0,0]);
export function heart(g,mat,r,loc,deep=.07){
 const icon=shape('heart-stamp',()=>{
  const s=new T.Shape();s.moveTo(0,-.91);s.bezierCurveTo(-.41,-.50,-1.01,-.02,-.935,.46);s.bezierCurveTo(-.873,.945,-.287,.998,0,.586);s.bezierCurveTo(.287,.998,.873,.945,.935,.46);s.bezierCurveTo(1.01,-.02,.41,-.50,0,-.91);
  return new T.ExtrudeGeometry(s,{depth:.10,bevelThickness:.04,bevelSize:.041,bevelSegments:3,curveSegments:13});
 });return put(g,icon,mat,loc,[r,r,deep/.10]);
}
export function finial(g,x,y,z,size=.12){
 revolve(g,brass,[[.55*size,0],[.68*size,.2*size],[.38*size,.55*size],[.32*size,.71*size],[0,1.46*size]],10,[x,y,z]);
 oval(g,honey,[x,y+.74*size,z],[.49*size,.58*size,.49*size],nullRot,10);
}
const nullRot=[0,0,0];
export function ironRails(g,points,height=.76){
 const rail=points.map(p=>vec(p.x,p.y+height,p.z)),inner=points.map(p=>vec(p.x,p.y+.22,p.z));
 stroke(g,brass,rail,.037,Math.max(4,points.length*3),7);stroke(g,enamel,inner,.030,Math.max(4,points.length*3),7);
 points.forEach((p,i)=>{
  rod(g,pine,p,[p.x,p.y+height+.04,p.z],.038,.033,9);
  finial(g,p.x,p.y+height+.009,p.z,.097);
  if(!i)return;
  const a=points[i-1],dir=p.clone().sub(a),seg=(u,y)=>a.clone().addScaledVector(dir,u).add(vec(0,y,0));
  for(const side of [-1,1])stroke(g,honey,[seg(.5,.24),seg(.5+side*.28,.43),seg(.5+side*.32,.57),seg(.5+side*.16,.61),seg(.5+side*.12,.51)],.013,10,5);
 });
}
export function glassCircuit(root){
 const glass=new T.MeshStandardMaterial({color:0xffdb9a,emissive:0xff9a36,roughness:.34});
 const pearls=new T.MeshStandardMaterial({color:0xffdfa1,emissive:0xffa548,roughness:.29});
 const lists=new Map(),spills=[],finishes=[];
 const halos=new T.ShaderMaterial({uniforms:{level:{value:0},height:{value:800}},vertexShader:`attribute float bulbRadius;uniform float height;varying float intensity;uniform float level;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.z+=bulbRadius*.43;gl_Position=projectionMatrix*p;gl_PointSize=clamp(bulbRadius*height*projectionMatrix[1][1]/max(.06,-p.z),1.,100.);intensity=level;}`,
 fragmentShader:`varying float intensity;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;float glow=exp(-5.4*r)*pow(1.-r,1.6);gl_FragColor=vec4(1.,.63,.255,glow*intensity*.63);}`,
 transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const result={glass,pearls,warmPaint(material,color,power=.45){const coat=material.clone();coat.emissive.set(color);coat.emissiveIntensity=.001;finishes.push([coat,power]);return coat;},spill(parent,p,power,radius){
  const lamp=new T.PointLight(0xffbc78,0,radius,2);lamp.position.set(...p);parent.add(lamp);spills.push([lamp,power]);
 },add(parent,v,size=.07){
   if(!lists.has(parent))lists.set(parent,[]);const p=Array.isArray(v)?vec(...v):v;lists.get(parent).push([p.clone(),size]);
 },finish(moving=[]){
   const remain=new Set(moving),grouped=new Map();root.updateWorldMatrix(true,true);
   for(const [host,items] of lists){
    let anchor=host;while(anchor!==root&&!remain.has(anchor))anchor=anchor.parent;
    if(!grouped.has(anchor))grouped.set(anchor,[]);
    for(const [local,size] of items){const abs=host.localToWorld(local.clone());const loc=anchor.worldToLocal(abs);
     grouped.get(anchor).push([loc,size*host.getWorldScale(vec()).x/anchor.getWorldScale(vec()).x]);}
   }
   const orb=shape('light-marble',()=>new T.SphereGeometry(1,8,6));
   for(const [parent,items] of grouped){
     const inst=new T.InstancedMesh(orb,pearls,items.length),pos=[],radii=[],m=new T.Matrix4();
     items.forEach(([p,r],i)=>{m.makeScale(r,r,r);m.setPosition(p);inst.setMatrixAt(i,m);pos.push(p.x,p.y,p.z);radii.push(r*9.0);});
     const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('bulbRadius',new T.Float32BufferAttribute(radii,1));
     const stars=new T.Points(geometry,halos);stars.onBeforeRender=renderer=>{halos.uniforms.height.value=renderer.domElement.height};
     parent.add(inst,stars);
   }
   root.userData.setLightLevel=v=>{const l=T.MathUtils.clamp(v,0,1);glass.emissiveIntensity=.12+l*2.4;pearls.emissiveIntensity=.07+l*3.7;halos.uniforms.level.value=l;for(const [lamp,power] of spills)lamp.intensity=l*power;for(const [paint,power] of finishes)paint.emissiveIntensity=l*power;};
   root.userData.setLightLevel(0);
 }};return result;
}
export function lantern(g,lights,p,r=.12){
 const [x,y,z]=p;
 revolve(g,brass,[[0,0],[.51*r,.16*r],[.67*r,.33*r],[.48*r,.46*r],[.48*r,1.32*r],[.75*r,1.4*r],[.45*r,1.65*r],[0,1.9*r]],10,p);
 oval(g,lights.glass,[x,y+.885*r,z],[.52*r,.51*r,.52*r],undefined,12);
 for(let j=0;j<4;j++){
  const a=j*Math.PI/2,dx=Math.sin(a)*.47*r,dz=Math.cos(a)*.47*r;rod(g,walnut,[x+dx,y+.38*r,z+dz],[x+dx,y+1.41*r,z+dz],r*.038);
 }
 lights.add(g,[x,y+.88*r,z],r*.31);
}

export function stationMarkers(root,approach,threshold,seats){
 const from=point('地面等候点',approach),landing=point('站台踏步顶',threshold);root.add(from,landing);
 root.userData.access={approach:from,threshold:landing,seats};
}
export function riderView(seat,entry,offset=[0,.74,.062],direction=[0,0,1]){
 const eye=point('乘客视线',offset),lookAt=point('视线朝向',direction);seat.add(eye);eye.add(lookAt);return {entry,seat,eye,lookAt};
}
