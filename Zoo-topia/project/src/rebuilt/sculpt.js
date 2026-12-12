import * as T from 'three';
import { mergeStaticGeometry, staticPart } from "./merge-static-geometry.js";

export const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const tau=2*Math.PI;
export const point=(name,xyz=[0,0,0])=>{const g=new T.Group();g.name=name;g.position.set(...xyz);return g;};
export function seeded(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const palette=new Map(), shapes=new Map();
export function surface(color,roughness=.76,metalness=0){
 const key=[color,roughness,metalness].join('/');
 if(!palette.has(key))palette.set(key,new T.MeshStandardMaterial({color,roughness,metalness}));
 return palette.get(key);
}
export function shape(key,fn){if(!shapes.has(key))shapes.set(key,fn());return shapes.get(key);}
export function put(g,geo,mat,xyz=[0,0,0],scale=[1,1,1],rot=[0,0,0]){
 const m=new T.Mesh(geo,mat);m.position.set(...xyz);m.scale.set(...scale);m.rotation.set(...rot);m.castShadow=m.receiveShadow=true;g.add(m);return m;
}
export function oval(g,mat,xyz,scale,rot=[0,0,0],segments=20){
 const geo=shape('ellipsoid'+segments,()=>new T.SphereGeometry(1,segments,Math.round(segments*.70)));
 return put(g,geo,mat,xyz,scale,rot);
}
export function rod(g,mat,a,b,r1,r2=r1,n=10){
 const v1=Array.isArray(a)?vec(...a):a,v2=Array.isArray(b)?vec(...b):b,delta=v2.clone().sub(v1);
 const h=delta.length(),geo=shape('spindle/'+[r1,r2,n],()=>new T.CylinderGeometry(r2,r1,1,n));
 const m=put(g,geo,mat,v1.clone().lerp(v2,.5).toArray(),[1,h,1]);m.quaternion.setFromUnitVectors(vec(0,1,0),delta.normalize());return m;
}
export function stroke(g,mat,points,r=.008,steps=16,sides=6){
 const curve=new T.CatmullRomCurve3(points.map(p=>Array.isArray(p)?vec(...p):p)),geo=new T.TubeGeometry(curve,steps,r,sides,false);
 return put(g,geo,mat);
}
export function tapered(g,mat,points,radii,radial=9,steps=18){
 const curve=new T.CatmullRomCurve3(points.map(p=>Array.isArray(p)?vec(...p):p)), frames=curve.computeFrenetFrames(steps,false);
 const xyz=[],idx=[],uv=[];
 for(let i=0;i<=steps;i++){
   const u=i/steps,v=curve.getPointAt(u),f=u*(radii.length-1),k=Math.min(Math.floor(f),radii.length-2),radius=T.MathUtils.lerp(radii[k],radii[k+1],f-k);
   for(let j=0;j<=radial;j++){
     const a=j/radial*tau,n=frames.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a));
     xyz.push(...v.clone().addScaledVector(n,radius).toArray());uv.push(j/radial,u);
     const n0=i*(radial+1)+j;if(i&&j)idx.push(n0-radial-2,n0-radial-1,n0,n0-radial-2,n0,n0-1);
   }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return put(g,geo,mat);
}
export function plaque(g,mat,path,thickness,xyz=[0,0,0],scale=[1,1,1],rot=[0,0,0],bevel=.005){
 return put(g,new T.ExtrudeGeometry(path,{depth:thickness,curveSegments:12,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2}),mat,xyz,scale,rot);
}
export function box(g,mat,xyz,scale,rot=[0,0,0]){return put(g,shape('unit-cube',()=>new T.BoxGeometry()),mat,xyz,scale,rot);}
export function revolve(g,mat,rings,segments=32,origin=[0,0,0],squash=[1,1]){
 const path=rings.map(([radius,y])=>new T.Vector2(radius,y));
 return put(g,new T.LatheGeometry(path,segments),mat,origin,[squash[0],1,squash[1]]);
}
export function toroid(g,mat,r,tube,xyz,rot=[0,0,0],n=40){
 return put(g,shape('torus/'+[r,tube,n],()=>new T.TorusGeometry(r,tube,7,n)),mat,xyz,[1,1,1],rot);
}
// Combine stationary siblings. Moving joints remain individual local coordinate systems.
export function weld(group){
 const buckets=new Map();
 for(const m of group.children.filter(x=>x.isMesh&&!x.isInstancedMesh)){
   let list=buckets.get(m.material);if(!list){list=[];buckets.set(m.material,list);}list.push(m);
 }
 for(const [mat,meshes] of buckets){
   if(meshes.length<2)continue;
   const local=meshes.map(m=>{
     m.updateMatrix();const geo=staticPart(m.geometry,m.matrix);
     for(const name of Object.keys(geo.attributes))if(!['position','normal','uv','color'].includes(name))geo.deleteAttribute(name);
     if(!geo.attributes.uv)geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
     return geo;
   });
   const merged=mergeStaticGeometry(local);if(!merged)continue;
   const o=new T.Mesh(merged,mat);o.receiveShadow=meshes.some(m=>m.receiveShadow);o.castShadow=meshes.some(m=>m.castShadow);
   group.remove(...meshes);group.add(o);for(const g of local)g.dispose();
 }
 return group;
}

// Preserve material maps and working joints while batching fixed painted details across nested frames.
const vertexFinishes=new Map();
export function bakeAssembly(group,moving=[]){
 const buckets=new Map(),stop=new Set(moving);group.updateWorldMatrix(true,true);
 const inverse=group.matrixWorld.clone().invert(),m4=new T.Matrix4();
 function collect(node){
  if(stop.has(node))return;
  if(node.isMesh&&!node.isInstancedMesh&&!Array.isArray(node.material)){
   const original=node.material,source=node.geometry,mapAlone=original.map||original.bumpMap||original.transparent||original.emissive?.getHex()||!original.isMeshStandardMaterial;
   let mat=original,tint=false;
   if(!mapAlone){
    const metallic=original.metalness>.19,key=(metallic?'metal':'matte')+original.side;
    if(!vertexFinishes.has(key))vertexFinishes.set(key,new T.MeshStandardMaterial({vertexColors:true,side:original.side,roughness:metallic?.38:.81,metalness:metallic?.33:.014}));
    mat=vertexFinishes.get(key);tint=true;
   }
   let arr=buckets.get(mat);if(!arr){arr=[];buckets.set(mat,arr);}
   const geo=staticPart(source,m4.multiplyMatrices(inverse,node.matrixWorld));
   const count=geo.attributes.position.count;
   if(tint){
    const rgb=new Float32Array(count*3),base=original.color,colors=source.getAttribute('color');
    for(let j=0;j<count;j++){
     rgb[j*3]=base.r*(original.vertexColors&&colors?colors.getX(j):1);
     rgb[j*3+1]=base.g*(original.vertexColors&&colors?colors.getY(j):1);
     rgb[j*3+2]=base.b*(original.vertexColors&&colors?colors.getZ(j):1);
    }
    geo.setAttribute('color',new T.BufferAttribute(rgb,3));
   }
   if(!geo.attributes.uv)geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(count*2),2));
   arr.push({node,geo});
  }
  for(const child of node.children)collect(child);
 }
 for(const node of group.children)collect(node);
 for(const [material,list] of buckets){
  const merged=mergeStaticGeometry(list.map(item=>item.geo));if(!merged)continue;
  for(const item of list){item.node.removeFromParent();item.geo.dispose();}
  const mesh=new T.Mesh(merged,material);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
 }
 return group;
}
