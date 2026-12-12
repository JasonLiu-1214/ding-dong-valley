import * as T from 'three';

// The west branch follows the outside of the cottage garden. The southern bend is beyond
// the pedestrian bridge and clears its parapets, keeping that crossing for walkers.
const waypoints=[
 [-29.80,31.55],[-26.65,33.88],[-24.48,36.83],[-24.97,39.56],
 [-29.66,40.73],[-35.71,38.70],[-40.84,34.19],[-43.32,26.79],
 [-44.1,18.63],[-43.38,10.78],[-40.63,5.61],[-37.38,4.18],
 [-34.56,6.79],[-33.19,12.43],[-33.50,18.26],[-33.18,24.11],[-32.59,28.57]
];
export const coachRoute=new T.CatmullRomCurve3(waypoints.map(([x,z])=>new T.Vector3(x,0,z)),true,'centripetal');
coachRoute.arcLengthDivisions=1400;
const samples=coachRoute.getSpacedPoints(540),nearby=new Map();
const key=(x,z)=>Math.floor(x/6)+','+Math.floor(z/6);
for(const p of samples)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
 const k=key(p.x+i*6,p.z+j*6);if(!nearby.has(k))nearby.set(k,[]);nearby.get(k).push(p);
}
export const coachHalfWidth=1.75;
export function coachRoadMargin(x,z){
 let d=9;for(const p of nearby.get(key(x,z))??[])d=Math.min(d,Math.hypot(x-p.x,z-p.z)-coachHalfWidth);return d;
}
export function launchBasis(){
 const p=coachRoute.getPointAt(0),f=coachRoute.getTangentAt(0);
 return {p,angle:Math.atan2(f.x,f.z),forward:f,right:new T.Vector3(f.z,0,-f.x)};
}
const stop=launchBasis();
export function launchWorld(side,along){
 return [stop.p.x+stop.right.x*side+stop.forward.x*along,stop.p.z+stop.right.z*side+stop.forward.z*along];
}
export function coachVergeMargin(x,z){
 const dx=x-stop.p.x,dz=z-stop.p.z,u=dx*stop.right.x+dz*stop.right.z,v=dx*stop.forward.x+dz*stop.forward.z;
 // Reserve a walkable sidewalk and shelter on the passenger-door side of the bus.
 const stopDistance=Math.max(Math.abs(u+2.91)-1.42,Math.abs(v)-3.21);
 return Math.min(stopDistance,coachRoadMargin(x,z));
}
export function coachGrade(x,z,lawn,creek) {
 const bank=Math.abs(z-creek(x)),hump=1-T.MathUtils.smoothstep(bank,.32,4.15);
 return lawn(x,z)+.102+.47*hump;
}
