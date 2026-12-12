import {castleLane,orchardLane} from "./family-road.js";
import * as T from 'three';
import {coachGrade,coachRoadMargin,coachVergeMargin} from './school-route.js';

const smooth = (a,b,x) => { const f=T.MathUtils.clamp((x-a)/(b-a),0,1);return f*f*(3-2*f); };
const lerp=T.MathUtils.lerp;
// Survey stations along the meandering creek, in park coordinates.
const stations=[[-86,26],[-60,25],[-43,20],[-32,27],[-24,30],[-15,26.3],[-6,24.9],[4,21],[10,19.48],[15.7,20.8],[22,26.2],[28.8,29.3],[37,26.8],[47,23],[66,30],[86,27]];
function splineAt(stops,x) {
 let i=0;while(i<stops.length-2&&stops[i+1][0]<x)i++;
 const a=stops[i],b=stops[i+1],l=stops[Math.max(i-1,0)],r=stops[Math.min(i+2,stops.length-1)],w=b[0]-a[0],t=T.MathUtils.clamp((x-a[0])/w,0,1),t2=t*t,t3=t2*t;
 const ma=(b[1]-l[1])/(b[0]-l[0])*w,mb=(r[1]-a[1])/(r[0]-a[0])*w;
 return (2*t3-3*t2+1)*a[1]+(t3-2*t2+t)*ma+(-2*t3+3*t2)*b[1]+(t3-t2)*mb;
}
export const riverZ=x=>splineAt(stations,x);
export const shellPort=[-12.5,riverZ(-12.5)+4.55];
const tributary=[[-25,14.5],[-17,13.8],[-10,10.85],[-4,11.24],[2,10.3],[6,10.84],[11,13.3],[16,13.2],[21,11.3]];
export const brookX=z=>splineAt(tributary,z);
export const channelWidth=x=>1.12+.24*Math.cos(x*.175)+.65*Math.exp(-((x-17)**2)/84)+.2*Math.cos(x*.315+.8)
  +2.35*smooth(-18.5,-14.5,x)*(1-smooth(-1,3,x));
export const brookWidth=z=>.43+.24*smooth(-24,-12,z)+.25*smooth(10,19,z);
export const WATER_Y=-.30;
export const snowField=[7,28];
export const slideSite=[34.3,18.85];
export const bridges=[
 {x:4,z:21,angle:.23,width:2.9,length:7.15,lift:.57},
 {x:-23,z:riverZ(-23),angle:-.18,width:2.12,length:7.5,lift:.49},
 {x:28,z:riverZ(28),angle:.18,width:2.0,length:7.4,lift:.5},
 {x:brookX(14.32),z:14.32,angle:Math.PI*.495,width:2.04,length:5.05,lift:.19},
 {x:brookX(7.2),z:7.2,angle:Math.PI*.48,width:1.85,length:4.75,lift:.23},
 {x:brookX(-11.5),z:-11.5,angle:Math.PI*.46,width:1.75,length:4.6,lift:.23}
];
export function lawnY(x,z) {
 const undulate=.28+.13*Math.sin(x*.113+z*.116)+.115*Math.cos(z*.189-x*.032);
 const range=Math.hypot(x,z),hills=smooth(39,75,range)*(2.10+1.36*Math.sin(x*.108+z*.085)+1.31*Math.cos(x*.061-z*.147));
 const t=(1-smooth(11.8,23.4,Math.abs(x)))*(1-smooth(8,18.8,Math.abs(z+28)));
 const hillDistance=Math.hypot((x-30)*.93,(z+29)*1.01);
 let y=lerp(undulate+hills,7.18,t);
 y=lerp(11.72,y,smooth(4.45,18.2,hillDistance));
 return y+.48*Math.exp(-(((x+21)/10.8)**2+((z+5)/10)**2));
}
export function riverMargin(x,z) {
 const main=Math.abs(z-riverZ(x))-channelWidth(x);
 if(z < -24.6 || z > 20.9)return main;
 return Math.min(main,Math.abs(x-brookX(z))-brookWidth(z));
}
export function soilY(x,z) {
 const bank=riverMargin(x,z),raw=lawnY(x,z);
 return lerp(-1.17,raw,smooth(-.58,1.06,bank));
}
export function bridgeCoords(b,x,z){
 const dx=x-b.x,dz=z-b.z,c=Math.cos(b.angle),s=Math.sin(b.angle);
 return [dx*c-dz*s,dx*s+dz*c];
}
export function bridgePoint(b,cross,along){
 return [b.x+cross*Math.cos(b.angle)+along*Math.sin(b.angle),b.z-cross*Math.sin(b.angle)+along*Math.cos(b.angle)];
}
export function deckY(b,s){
 const p=bridgePoint(b,0,s),t=s/(b.length*.5);
 return lawnY(...p)+b.lift*Math.max(0,1-t*t)+.06;
}
export function groundY(x,z){
 if(coachRoadMargin(x,z)<.04)return coachGrade(x,z,lawnY,riverZ);
 for(const b of bridges){const [c,s]=bridgeCoords(b,x,z);if(Math.abs(c)<b.width*.5+.07&&Math.abs(s)<b.length*.5)return deckY(b,s);}
 return soilY(x,z);
}
const terrainTextures=new Map();
export const gardenTexture=(file,sx=1,sy=sx)=>{
 const key=file+":"+sx+":"+sy;
 if(terrainTextures.has(key))return terrainTextures.get(key);
 const tex=new T.TextureLoader().load(import.meta.env.BASE_URL+'rebuilt/meadow/'+file+'.webp');
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(sx,sy);tex.anisotropy=4;terrainTextures.set(key,tex);return tex;
};
export function ribbonCurve(points){
 return new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');
}
export const walks=[
 [[[1,40],[2.5,32],[5.1,25],[4,21],[3.1,17.1],[2.2,13.4],[2.62,10.5],[2.82,8.26]],3.04],
 [[[-36,14],[-26,16.5],[-21,15],[-15,12],[-10,9.7],[-5,10.3],[0,10.6],[6.5,9.7],[10.6,7.2],[14,7],[19,8.5],[24,9.5],[32,10],[40,7.6]],2.46],
 [[[-24,39],[-23,30],[-21.5,21],[-22,13],[-20,7],[-18.3,2],[-17.5,-4],[-18.8,-10],[-18,-16],[-13,-22],[-8.7,-24]],2.24],
 [[[-10,10],[-11.4,6],[-11.6,.2],[-10.5,-4.3],[-6.2,-9.2]],2.06],
 [[[7.8,10],[9.4,5.9],[8.8,1.4],[8.1,-3.6],[7.2,-7.9],[4.8,-10]],2.12],
 [[[19,8.2],[16.6,3.5],[17.8,-1.5],[19.1,-5.1],[23.3,-9],[25.3,-14.7],[25.6,-19.5],[28.3,-24],[30,-26.4]],2.32],
 [[[28,38],[28.5,29],[26.2,21.3],[27.6,14.5],[30.9,8.8],[33.2,3.6]],1.83],
 [[[-6,-12.6],[-10.8,-15.5],[-13.4,-19.7],[-10.2,-23.6],[-6.4,-24.2]],1.87],
 [[[5.8,-12.8],[8,-12.5],[11.2,-11.4],[16,-10.8],[19.5,-9]],2.08],
 [[[0,-15.8],[.05,-18.8],[0,-22.6],[0,-25]],3.26],
 [[[-14.1,16.5],[-13.1,14],[-11.4,11.7]],1.38],
 [[[10.2,16.3],[7.5,16.9],[5,17.4],[3.5,17.3]],1.50],
 [[[17.7,1.5],[24.6,1.2],[29,3],[33,2.5]],1.82],
 [[[34.3,9.59],[34.16,11.88],[33.42,13.66],[32.96,15.12]],1.56],
 [castleLane,1.85],
 [[...orchardLane,castleLane[0]],1.87]
].map(([path,w])=>({curve:ribbonCurve(path),w}));
const promenade=[];for(let i=0;i<=72;i++){
 const a=Math.PI*2*i/72;promenade.push([5.95*Math.cos(a),-12.15+3.95*Math.sin(a)]);
}walks.push({curve:ribbonCurve(promenade),w:2.10});
const zoneBins=new Map(),hash=(x,z)=>Math.floor(x/4)+','+Math.floor(z/4);
for(const w of walks){
 w.pts=w.curve.getSpacedPoints(Math.ceil(w.curve.getLength()/.45));
 for(const p of w.pts)for(const dx of [-4,0,4])for(const dz of [-4,0,4]){
  const k=hash(p.x+dx,p.z+dz);if(!zoneBins.has(k))zoneBins.set(k,[]);zoneBins.get(k).push([p.x,p.z,w.w*.5]);
 }
}
export function roadMargin(x,z){
 let d=Math.min(6,coachVergeMargin(x,z));for(const [a,b,w] of zoneBins.get(hash(x,z))??[])d=Math.min(d,Math.hypot(x-a,z-b)-w);return d;
}
export const plots=[[-10,32.5,12,2.8],[0,3,9.35,5.55],[0,-28,12.45,8.08],[-21,-5,5.8,6.1],[22,-10,7.10,3.22],[18,4,4.6,3.92],[33,0,6.8,4.55],[30,-29,4.65,4.65],[-14.1,16,2.6,1.55],[33.65,19.23,6.65,6.1],[10.8,16.5,1.22,1.37]];
export const blockPlant=(x,z,pad=0)=>plots.some(([cx,cz,rx,rz])=>Math.abs(x-cx)<rx+pad&&Math.abs(z-cz)<rz+pad);
export function indexed(positions,index,uv,col){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(index);
 if(uv)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(col)geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();return geo;
}
