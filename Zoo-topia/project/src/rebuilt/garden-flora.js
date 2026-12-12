import {makeGardenDetail} from "./garden-detail.js";
import * as T from 'three';
import {coachVergeMargin} from './school-route.js';
import { seeded,tau,vec } from './sculpt.js';
import { snowField,soilY,lawnY,riverZ,riverMargin,brookX,brookWidth,channelWidth,roadMargin,blockPlant,walks,gardenTexture,indexed } from './garden-terrain.js';

export function gardenBatches(host){
 const detail=makeGardenDetail(host);
 const entries=[],dummy=new T.Object3D(),color=new T.Color(),up=vec(0,1,0);
 return {
  detail,
  type(geo,mat,shadow=false){const group={geo,mat,shadow,poses:[],colors:[]};entries.push(group);return group;},
  at(k,x,y,z,sx,sy,sz,tint=0xffffff,az=0,pitch=0,roll=0){
   if(k.groundCover && ((x-snowField[0])/1.85)**2+((z-snowField[1])/2.3)**2<1)return;
   dummy.position.set(x,y,z);dummy.rotation.set(pitch,az,roll,'YXZ');dummy.scale.set(sx,sy,sz);dummy.updateMatrix();k.poses.push(dummy.matrix.clone());k.colors.push(tint);
  },
  twig(k,start,end,r,tint=0xffffff){
   const d=vec().subVectors(end,start);dummy.position.copy(start).lerp(end,.5);dummy.rotation.set(0,0,0);dummy.quaternion.setFromUnitVectors(up,d.clone().normalize());dummy.scale.set(r,d.length(),r);dummy.updateMatrix();k.poses.push(dummy.matrix.clone());k.colors.push(tint);
  },
  flush(){
    for(const k of entries){
      if(!k.poses.length)continue;
      // Separate expensive, widely scattered foliage so the camera and shadow pass
      // can each reject an entire patch before submitting its triangles.
      const vertices=k.geo.index?.count ?? k.geo.attributes.position.count;
      const partition=k.poses.length>=160 && vertices*k.poses.length>=90000 && !k.mat.transparent;
      const patches=new Map();
      k.poses.forEach((matrix,i)=>{
        const e=matrix.elements;
        const cell=k.levels?16:24;
        const key=partition?Math.floor(e[12]/cell)+","+Math.floor(e[14]/cell):"all";
        if(!patches.has(key))patches.set(key,[]);
        patches.get(key).push(i);
      });
      for(const indices of patches.values()){
        const obj=new T.InstancedMesh(k.geo,k.mat,indices.length);
        obj.castShadow=k.shadow; obj.receiveShadow=true;
        indices.forEach((source,i)=>{
          obj.setMatrixAt(i,k.poses[source]);
          obj.setColorAt(i,color.set(k.colors[source]));
        });
        obj.computeBoundingSphere();
        if(k.levels)detail.add(obj,[k.geo,...k.levels],k.poses,indices);
        host.add(obj);
      }
    }
  }
 };
}
const choose=(r,list)=>list[Math.floor(r()*list.length)];
function plume(segments=10,rings=6) {
 const geo=new T.SphereGeometry(1,segments,rings),pos=geo.attributes.position,colors=[];
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),wav=Math.sin(x*8+z*2)*Math.cos(z*6-y*2)+.6*Math.cos(x*13-y*7+z*3);
  const r=1+.125*wav;pos.setXYZ(i,x*r,y*r,z*r);const t=.73+.18*(y+1)/2+.045*wav;colors.push(t*.99,t,t*.93);
 }geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return geo;
}
export function twigSprays(){
 const pos=[],idx=[],uv=[];const r=seeded(7592);
 for(let i=0;i<19;i++){
  const a=i*2.39996,h=1.56*(i+.5)/19-.74,rad=Math.sqrt(Math.max(0,1-h*h))*.85;
  const dx=rad*Math.cos(a),dz=rad*Math.sin(a),w=.26+r()*.19,base=pos.length/3;
  for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){
   const side=(u-.5)*2*w,lift=(v-.5)*w*1.64;
   pos.push(dx+Math.sin(a)*side+Math.cos(a)*lift*.37,h+lift,dz-Math.cos(a)*side+Math.sin(a)*lift*.37);uv.push(u,v);
  }idx.push(base,base+2,base+1,base+1,base+2,base+3);
 }return indexed(pos,idx,uv);
}
function flowerPatch(distant=false){
 const petal=[],pIdx=[],pUv=[],leaves=[],lIdx=[],lUv=[],rng=seeded(9112);
 for(let i=0;i<12;i++){
  const a=rng()*tau,rad=Math.sqrt(rng())*.52,x=rad*Math.cos(a),z=rad*Math.sin(a),h=.21+rng()*.29,r=.078+rng()*.068,tilt=rng()*.75,ang=rng()*tau;
  const px=x+.04*Math.cos(ang),pz=z+.04*Math.sin(ang);
  if(distant){
    const start=petal.length/3;
    for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
      petal.push(px+dx*r,h+dz*r*tilt+.009,pz+dz*r);pUv.push((dx+1)/2,(dz+1)/2);
    }
    pIdx.push(start,start+2,start+1,start+1,start+2,start+3);
  }else{
  const base=petal.length/3;petal.push(px,h-.012,pz);pUv.push(.5,.5);
  for(let j=0;j<10;j++){
    const f=j*tau/10,dx=Math.cos(f)*r,dz=Math.sin(f)*r;
    petal.push(px+dx,h+dz*tilt+.009,pz+dz);pUv.push(.5+.5*Math.cos(f),.5+.5*Math.sin(f));
    pIdx.push(base,base+1+(j+1)%10,base+1+j);
  }
  }
  const k=leaves.length/3;
  leaves.push(x-.010,0,z,x+.010,0,z,px+.004,h,pz,px-.004,h,pz);lIdx.push(k,k+3,k+1,k+1,k+3,k+2);lUv.push(0,0,1,0,1,1,0,1);
  for(let j=0;j<3;j++){
    const th=ang+j*2.4,l=.095+rng()*.10,bh=.03+j*.033,lw=.028+rng()*.02,dx=Math.cos(th),dz=Math.sin(th),n=leaves.length/3;
    if(distant && j!==1)continue;
    leaves.push(x,bh,z,x+dx*l*.5-dz*lw,bh+l*.40,z+dz*l*.5+dx*lw,x+dx*l,bh+l*.68,z+dz*l,x+dx*l*.5+dz*lw,bh+l*.39,z+dz*l*.5-dx*lw);
    lIdx.push(n,n+1,n+2,n,n+2,n+3);lUv.push(0,0,0,1,1,1,1,0);
  }
 }return [indexed(petal,pIdx,pUv),indexed(leaves,lIdx,lUv)];
}
function marbles(segments=12,rings=7){
 const geo=new T.SphereGeometry(1,segments,rings),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+.075*Math.cos(x*4+z*3)*Math.sin(y*3.1-x*.77);p.setXYZ(i,x*n,y*n,z*n);}
 return geo;
}
function fronds(){const pos=[],idx=[],uv=[],r=seeded(3251);for(let i=0;i<17;i++){
 const a=i*2.4,l=.24+r()*.35,dx=Math.cos(a),dz=Math.sin(a),w=.019+r()*.033,x=dx*r()*.11,z=dz*r()*.11,n=pos.length/3;
 pos.push(x-dz*w,0,z+dx*w,x+dz*w,0,z-dx*w,x+dx*l*.56+dz*w*.4,l*.71,z+dz*l*.56-dx*w*.4,x+dx*l*.82,l*.79,z+dz*l*.82,x+dx*l*.56-dz*w*.4,l*.72,z+dz*l*.56+dx*w*.4);
 idx.push(n,n+1,n+2,n,n+2,n+4,n+4,n+2,n+3);uv.push(0,0,1,0,1,.6,.5,1,0,.59);
 }return indexed(pos,idx,uv);}
export function coniferSprays(){
 const pos=[],uv=[],idx=[],colors=[],r=seeded(83481);const color=new T.Color();
 for(let tier=0;tier<7;tier++){
  const y=.22+tier*.106,reach=.38*(1-tier/8),branches=11-tier;
  for(let j=0;j<branches;j++){
   const az=j*tau/branches+tier*2.21+r()*.21,radius=reach*(.74+r()*.32),width=radius*(.29+r()*.12),c=Math.cos(az),z=Math.sin(az);
   const start=pos.length/3;
   for(const [along,side,dy] of [[0,0,.12],[.34,-.62,.047],[.91,-.46,-.012],[1.12,0,.013],[.91,.40,-.026],[.35,.71,.029],[.52,0,.115],[.69,0,-.057]]){
    pos.push(c*along*radius-z*side*width,y+dy+Math.sin(along*3.2)*.016,z*along*radius+c*side*width);uv.push(.5+side*.52,along);
    color.setRGB(.67+.28*along,.72+.22*along,.67+.22*along);colors.push(color.r,color.g,color.b);
   }
   for(let k=0;k<6;k++){let a=start+k,b=start+(k+1)%6;idx.push(a,start+6,b,b,start+7,a);}
  }
 }return indexed(pos,idx,uv,colors);
}
function dropLeaves(){
 const pos=[],uv=[],idx=[],r=seeded(4481);
 for(let j=0;j<11;j++){
  const a=j*2.4,length=.52+r()*.62,x=Math.cos(a)*(.3+r()*.2),z=Math.sin(a)*(.3+r()*.2),n=pos.length/3;
  for(let i=0;i<5;i++){const f=i/4,w=(.10+.04*Math.sin(f*Math.PI))*(1-f*.8);
   for(const sign of [-1,1]){pos.push(x+Math.cos(a)*Math.sin(f*2.8)*.11+Math.sin(a)*w*sign,-f*length,z+Math.sin(a)*Math.sin(f*2.8)*.11-Math.cos(a)*w*sign);uv.push(sign<0?0:1,f*2.1);}
   if(i<4){const k=n+i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
 }return indexed(pos,idx,uv);
}
export function plantLibrary(batch,snowCover){
 const leaf=new T.MeshLambertMaterial({map:gardenTexture('leaf-dapple'),vertexColors:true,color:0xf3f2d8});
 const shoot=new T.MeshLambertMaterial({map:gardenTexture('leaf-spray'),alphaTest:.36,side:T.DoubleSide,color:0xedf4dc});
 const oakMap=new T.TextureLoader().load(new URL('./media/oak-branch-1.webp',import.meta.url).href);
 oakMap.colorSpace=T.SRGBColorSpace;oakMap.anisotropy=4;
 const oakSpray=new T.MeshLambertMaterial({map:oakMap,alphaTest:.34,side:T.DoubleSide,color:0xfff2d1});
 const needles=new T.MeshLambertMaterial({color:0xc1d6c0,vertexColors:true,side:T.DoubleSide,map:gardenTexture('leaf-dapple')});
 // Recover the shaded foliage albedo before applying directional light a second time.
 for(const material of [leaf,shoot,oakSpray,needles]) material.onBeforeCompile = shader => {
   shader.uniforms.snowCover=snowCover;
   shader.vertexShader='varying float snowFacing;\n'+shader.vertexShader.replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
     snowFacing=inverseTransformDirection(transformedNormal,viewMatrix).y;`);
   shader.fragmentShader='varying float snowFacing; uniform float snowCover;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     diffuseColor.rgb = pow(diffuseColor.rgb,vec3(.78))*vec3(1.02,1.04,.98);
   `).replace('#include <color_fragment>',`#include <color_fragment>
     if(snowCover>.0){
       float cap=smoothstep(.27,.90,snowFacing+.32*(diffuseColor.g-.35));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.80,.82),cap*.80);
     }`);
 };
 const bark=new T.MeshLambertMaterial({map:gardenTexture('bark',1,1.8),color:0xdcc8af});
 const [petals,green]=flowerPatch();
 const types={
  puff:batch.type(plume(14,9),leaf,true),farPuff:batch.type(plume(9,6),leaf),
  pine:batch.type(coniferSprays(),needles,true),
  willow:batch.type(dropLeaves(),shoot),spray:batch.type(twigSprays(),oakSpray),
  limb:batch.type(new T.CylinderGeometry(.76,1,1,7),bark,true),
  meadow:batch.type(green,new T.MeshLambertMaterial({color:0xf3f5df,side:T.DoubleSide})),
  petals:batch.type(petals,new T.MeshLambertMaterial({map:gardenTexture('aster'),alphaTest:.33,side:T.DoubleSide})),
  rock:batch.type(marbles(),new T.MeshStandardMaterial({map:gardenTexture('stone'),color:0xe4ddd1,roughness:.92}),true),
  grass:batch.type(fronds(),new T.MeshLambertMaterial({side:T.DoubleSide,color:0xf3f4df})),
 };
 const lowPuff=plume(6,4),middlePuff=plume(9,6),[farPetals,farLeaves]=flowerPatch(true);
 types.puff.levels=[middlePuff,lowPuff];types.farPuff.levels=[lowPuff,plume(5,3)];
 types.rock.levels=[marbles(8,5),marbles(6,4)];
 types.petals.levels=[farPetals,farPetals];types.meadow.levels=[farLeaves,farLeaves];
 for(const k of [types.puff,types.spray,types.meadow,types.petals,types.grass])k.groundCover=true;
 return types;
}
const greens=[0xbfd0a3,0xe1dfb1,0xa6c092,0xc1d2ad,0xd6d5aa];
const wild=[0xe4b1b1,0xf3d48e,0xdcb7d3,0xf5e9c9,0xc8b5e3,0xf2bd95];
export function broadleaf(b,k,x,z,h,r,far=false,y=soilY(x,z)){
 const radius=h*(.27+r()*.12),base=vec(x,y,z),fork=vec(x+(r()-.5)*h*.11,y+h*.48,z+(r()-.5)*h*.08);
 const type=r(),crownTint=choose(r,greens),branches=far?4:7;
 if(type<.24){
  const pineH=h*(.98+r()*.32);b.twig(k.limb,base,vec(x+.04,y+pineH*.91,z-.04),pineH*.033);
  b.at(k.pine,x,y,z,pineH,pineH,pineH,choose(r,[0x82a794,0x91ae9d,0xa4b893,0xb4b991]),r()*tau);return;
 }
 const willow=type>.81&&!far,light=willow?0xcbd693:crownTint;
 b.twig(k.limb,base,fork,h*(.041+r()*.019));
 for(let side=0;side<branches;side++){
  const a=side*tau/branches+r()*.84,rad=radius*(.5+r()*.56),top=vec(fork.x+Math.cos(a)*rad,y+h*(.60+r()*.19),fork.z+Math.sin(a)*rad);
  const elbow=top.clone().lerp(fork,.43);elbow.y-=h*.055;
  b.twig(k.limb,fork,elbow,h*.032);b.twig(k.limb,elbow,top,h*.020);
  const sz=radius*(.61+r()*.36),height=sz*(.75+r()*.29),yaw=r()*tau;
  b.at(k.puff,top.x,top.y,top.z,sz,willow?height*.72:height,sz*.92,light,yaw,r()*.1);
  if(willow)b.at(k.willow,top.x,top.y-.13*height,top.z,sz*1.7,sz*1.76,sz*1.7,light,yaw);
  // Outer sprays break the solid silhouette up against the museum and the horizon.
  b.at(k.spray,top.x,top.y+.08*height,top.z,sz*1.56,height*1.52,sz*1.49,crownTint,yaw);
 }
 const h2=radius*(.67+r()*.12);b.at(k.puff,fork.x,y+h*.86,fork.z,h2,h2*1.04,h2*.95,crownTint,r()*tau);
 if(!far)b.at(k.spray,fork.x,y+h*.86,fork.z,h2*1.2,h2*1.20,h2*1.16,crownTint,r()*tau);
}
export function plantGarden(b,k){
 const r=seeded(109893),trees=[];
 const room=(x,z,margin)=>riverMargin(x,z)>margin&&roadMargin(x,z)>margin&&!blockPlant(x,z,margin*.5);
 const bush=(x,z,sz,yaw=r()*tau)=>{
  if(Math.abs(x-2.82)<1.5 && z>7.3 && z<10.6)return;
  const y=soilY(x,z),t=choose(r,greens),h=sz*(.53+r()*.33);
  b.at(k.puff,x,y+.45*h,z,sz,h,sz*(.71+r()*.23),t,yaw);
  if(sz>.43)b.at(k.spray,x,y+.49*h,z,sz*1.24,h*1.36,sz*.98,t,yaw);
 };
 const bloom=(x,z,s,color,yaw=r()*tau,lift=0)=>{
  if(Math.abs(x-2.82)<1.33 && z>7.3 && z<10.6)return;
  s*=.82;
  const y=soilY(x,z)+.025+lift;b.at(k.petals,x,y,z,s,s,s,color,yaw);b.at(k.meadow,x,y,z,s,s,s,0x668850,yaw);
 };
 // Plant long mixed borders which bend with the garden walks, broken by gates and benches.
 for(let pathId=0;pathId<walks.length;pathId++){
  const path=walks[pathId],p=path.pts;
  for(let i=1;i<p.length-1;i+=2){
   const a=p[i],v=p[i+1].clone().sub(p[i-1]).normalize();
   for(const sign of [-1,1]){
    const off=sign*(path.w/2+.69+r()*.45),x=a.x-v.z*off,z=a.z+v.x*off;
    if(!room(x,z,.38)||Math.sin(i*.078+pathId*2.1+sign*.61)<-.56)continue;
    const color=wild[(Math.floor((i+pathId*7)/21)+pathId+(sign+1))%wild.length];
    const grown=r()<.57,shrubSize=.42+r()*.52;if(grown)bush(x,z,shrubSize);
    for(let j=0;j<2;j++){
      const offset=(r()-.5)*.63,side=sign*(.16+.18*r());
      bloom(x+v.x*offset-v.z*side,z+v.z*offset+v.x*side,.92+r()*.78,color,r()*tau,grown?shrubSize*.26:0);
    }
   }
  }
 }
 // The middle court has a low floral quatrefoil and a trimmed perimeter.
 for(let i=0;i<142;i++){
  const a=i*tau/142,radius=3.5+.43*Math.cos(4*a),x=radius*Math.cos(a),z=-12.15+.60*radius*Math.sin(a);
  if(i%2===0)bush(x,z,.34);
  bloom(x+.37*Math.cos(a),z+.21*Math.sin(a),.62,wild[Math.floor(i/22)%6]);
 }
 // Four tapered beds surround the central fountain like petals in the overhead design.
 // Sample the terrain at every plant so the planting follows the approach slope.
 for(let petal=0;petal<4;petal++){
  const angle=(petal+.5)*tau/4, ca=Math.cos(angle),sa=Math.sin(angle);
  for(let j=0;j<44;j++){
   const t=(j+.5)/44, radial=1.39+2.65*t;
   for(const side of [-1,1]){
    const sweep=side*.70*Math.sin(Math.PI*t)**.9;
    const x=radial*ca-sweep*sa,z=-12.15+.65*(radial*sa+sweep*ca);
    if(roadMargin(x,z)>.15) bloom(x,z,.48,[0xe5afbd,0xf2d39f,0xd4badf,0xf0bdad][petal],angle,.03);
   }
  }
 }
 for(let i=0;i<1550;i++){
  const x=-46+r()*94,z=-45+r()*80;if(!room(x,z,.61))continue;
  const patch=Math.sin(x*.427-z*.174)+Math.cos(z*.35+x*.21);
  if(patch<-.15){bush(x,z,.44+r()*.92);if(i%3===0)bloom(x+.31,z+.11,1.0,choose(r,wild));}
  else if(i%3===0)b.at(k.grass,x,soilY(x,z),z,.62+r(),.61+r()*.77,.6+r(),0x889a5e,r()*tau);
 }
 // Flowering banks follow the castle front and the small streams downhill.
 const beds=[[[-8.2,8.5],[-4.8,8.65],[-2.6,8.72]],[[2.7,8.74],[5.6,8.65],[8.3,8.2]],
   [[-14,8.4],[-15.3,6.5],[-16,3.1]],[[14.1,10.0],[15.5,10.6],[18.8,10.9]],
   [[-10,-16],[-8.4,-17.4],[-5.1,-17.1]],[[6.0,-17.5],[8.8,-19.2],[10,-21]],
   [[-10.1,16.1],[-7.7,16.4],[-5.0,17.1]],[[5.6,24.1],[8.4,24.0],[10.7,23.7]]];
 for(let j=0;j<beds.length;j++){
  const points=beds[j];for(let n=0;n<30;n++){
   const part=n<15?0:1,frac=(n%15)/15;
   const x=T.MathUtils.lerp(points[part][0],points[part+1][0],frac)+(r()-.5)*.76,z=T.MathUtils.lerp(points[part][1],points[part+1][1],frac)+(r()-.5)*.77;
   if(roadMargin(x,z)<.14||riverMargin(x,z)<.48)continue;
   if(n%4===0)bush(x,z,.35+r()*.29);
   bloom(x,z,1.05+r()*.63,wild[(j+n%3)%6],r()*tau,.10);
  }
 }
 const meadowIslands=[[-4.8,15.0,1.7,1.05],[-8.7,14.0,1.55,.91],[6.6,13.3,1.63,1.04],
   [-25.5,3.4,1.4,1.0],[20.8,12.2,1.8,1.2],[16.9,-14.3,1.45,1.12],[-14.5,-9.3,1.40,1.07],
   [-4.3,25.2,1.44,1.03],[7.4,26.1,1.58,1.13]];
 for(let j=0;j<meadowIslands.length;j++){
  const [cx,cz,rx,rz]=meadowIslands[j];
  for(let n=0;n<24;n++){
   const a=n*2.399,rad=Math.sqrt((n+.5)/24),x=cx+Math.cos(a)*rx*rad,z=cz+Math.sin(a)*rz*rad;
   if(!room(x,z,.24))continue;
   if(n%5===0)bush(x,z,.39+r()*.3);
   bloom(x,z,.94+r()*.92,choose(r,j%3===0?[0xfdf0db,0xe5aac2]:j%3===1?[0xe8b2c6,0xc8aece]:[0xe3a7a0,0xffe4ae]),r()*tau,n%5===0?.16:.035);
  }
 }
 // Open the castle approach, central court and the sight line from the wheel to its hilltop star.
 for(let i=0;i<2500;i++){
  const x=-65+r()*127,z=-62+r()*107,rim=Math.hypot(x,z)>40;
  if(coachVergeMargin(x,z)<2.55||!room(x,z,1.17)||(!rim&&r()<.44)||((x/8.1)**2+((z+12)/6.5)**2<1)||(Math.abs(x-1)<8&&z>8&&z<31)||(x>21&&x<36&&z<-13&&z>-36))continue;
  const h=rim?3.6+r()*5.1:2.5+r()*3.05,rr=h*.24;
  if(trees.some(([tx,tz,sz])=>Math.hypot(tx-x,tz-z)<rr+sz))continue;
  broadleaf(b,k,x,z,h,r,rim);trees.push([x,z,rr]);if(trees.length>=261)break;
 }
 // Smaller distant forest clusters track the folds of the foothills.
 for(let i=0;i<1650;i++){
  const a=r()*tau,dist=47+Math.sqrt(r())*59,x=Math.sin(a)*dist,z=Math.cos(a)*dist,h=1.25+r()*3.2;
  if((x>19&&x<38&&z>-41&&z<-21)||coachVergeMargin(x,z)<2.8)continue;
  const color=choose(r,[0x9ea98a,0xb7bf8e,0x92a38c,0xa2b398]);
  const y=lawnY(x,z), turn=r()*tau;
  b.at(k.farPuff,x,y+h*.39,z,h*.67,h*.60,h*.63,color,turn);
  // Overlapping lower crowns sit into the hillside instead of standing as isolated spheres.
  for(let side=-1;side<=1;side+=2){
    const dx=side*.45*h*Math.cos(turn),dz=side*.45*h*Math.sin(turn);
    b.at(k.farPuff,x+dx,y+h*.28,z+dz,h*.49,h*.42,h*.46,color,turn+side*.84);
  }
  if(dist<76)b.at(k.spray,x,y+h*.48,z,h*.96,h*.86,h*.91,color,turn);
 }
 // Water-polished stones, iris leaves and small ground-cover plants fringe each natural bank.
 const bank=(x,z,sz)=>{
  const y=soilY(x,z);
  b.at(k.rock,x,y+sz*.12,z,sz*1.18,sz*(.44+r()*.35),sz*(.76+r()*.36),choose(r,[0xe4dfc6,0xdbdbc3,0xe7d9c4,0xc5d1bc]),r()*tau,r()*.2,r()*.35);
  if(r()<.36)b.at(k.grass,x+.12,y+.05,z,sz*1.15,sz*2.4,sz*1.13,0x82955c,r()*tau);
 };
 for(let i=0;i<635;i++){
  const x=-46+r()*94,z=riverZ(x)+(r()<.5?-1:1)*(channelWidth(x)+r()*.94-.12);
  if(roadMargin(x,z)<.38)continue;bank(x,z,.15+r()**1.6*.52);
 }
 for(let i=0;i<82;i++){
  const x=-2.0+r()*12.4,z=riverZ(x)+(r()<.5?-1:1)*(channelWidth(x)+.21+r()*.6);
  if(roadMargin(x,z)>.16)bank(x,z,.13+r()*.33);
 }
 for(let i=0;i<195;i++){
  const z=-22.9+r()*42.8,x=brookX(z)+(r()<.5?-1:1)*(brookWidth(z)+r()*.62);if(roadMargin(x,z)>.42)bank(x,z,.16+r()*.37);
 }
 return trees;
}
