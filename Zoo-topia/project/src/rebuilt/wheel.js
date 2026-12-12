import {walkSurface} from "./walk-surfaces.js";
import * as T from 'three';
import {vec,tau,point,surface,put,oval,rod,stroke,box,revolve,toroid,weld,bakeAssembly} from './sculpt.js';
import {enamel,pine,brass,honey,ivory,rose,cedar,walnut,stone,denim,heart,finial,glassCircuit,ironRails,stationMarkers,riderView} from './fairground.js';
const pinkVelvet=surface(0xb67476,.91),giltTrim=surface(0xe2b070,.31,.45);
const doorAngle=.805;
function cabin(c,lamp){
 const cab=point('吊舱'),basket=point('珐琅舱壳');cab.add(basket);
 // The fixed shell has a genuine opening. A matching curved gate rotates about the left stile.
 const shellProfile=[[.26,.038],[.43,.070],[.55,.17],[.61,.35],[.585,.378],[.535,.27],[.40,.12],[.22,.091]].map(([r,y])=>new T.Vector2(r,y));
 const shell=(g,begin,sweep)=>put(g,new T.LatheGeometry(shellProfile,Math.max(8,Math.round(sweep*10)),begin,sweep),c,[0,-.52,0],[1,1,.81]);
 const rim=(g,lo,hi,mat,r,y,thickness)=>stroke(g,mat,Array.from({length:29},(_,j)=>{const a=T.MathUtils.lerp(lo,hi,j/28);return [r*Math.sin(a),y,r*.81*Math.cos(a)];}),thickness,28,6);
 shell(basket,doorAngle,tau-2*doorAngle);rim(basket,doorAngle,tau-doorAngle,brass,.602,-.158,.027);
 revolve(basket,walnut,[[.0,-.48],[.443,-.48],[.465,-.435],[0,-.433]],25,[0,0,0],[1,.84]);
 const hx=-.60*Math.sin(doorAngle),hz=.60*.81*Math.cos(doorAngle),gate=point('吊舱门铰链',[hx,-.19,hz]),door=point('弧面舱门',[-hx,.19,-hz]);
 cab.add(gate);gate.add(door);shell(door,-doorAngle,2*doorAngle);rim(door,-doorAngle,doorAngle,honey,.602,-.158,.025);
 const xEdge=.60*Math.sin(doorAngle);
 for(const sign of [-1,1]){
  rod(door,brass,[sign*xEdge,-.34,hz],[sign*xEdge,.20,hz],.018,.018,8);
  if(sign===-1){
   for(const yy of [-.26,.027])revolve(door,brass,[[.034,0],[.038,.032],[.034,.074]],10,[hx,yy,hz]);
  }
 }
 rim(door,-doorAngle,doorAngle,brass,.602,.193,.019);heart(door,honey,.091,[0,-.270,.485],.015);
 for(let k=-2;k<=2;k++)oval(door,brass,[k*.13,-.313,.456-.021*k*k],[.016,.017,.011],undefined,8);
 oval(door,pine,[xEdge-.032,.19,hz+.024],[.061,.021,.024],undefined,10);
 weld(door);cab.userData.gate=gate;
 for(const sign of [-1,1]){
  const z=sign*.258;
  stroke(basket,brass,[[-.52,-.18,z],[-.48,.54,z],[-.42,.76,z],[-.27,.845,z],[0,.87,z],[.27,.845,z],[.42,.76,z],[.48,.54,z],[.52,-.18,z]],.028,34,7);
  for(const sx of [-1,1]){rod(basket,enamel,[sx*.415,-.17,z],[sx*.347,.94,z*.70],.024,.019,8);}
 }
 oval(basket,pinkVelvet,[0,-.139,-.075],[.394,.061,.217],undefined,22);
 oval(basket,ivory,[0,.004,-.274],[.393,.154,.049],undefined,19);
 for(let j=-2;j<=2;j++)oval(basket,brass,[j*.135,.017,-.225],[.014,.016,.010],undefined,8);

 for(let j=0;j<16;j++){
  const a=j*tau/16;if(a<doorAngle||a>tau-doorAngle)continue;oval(basket,giltTrim,[Math.sin(a)*.556,-.265,Math.cos(a)*.45],[.016,.018,.016],undefined,8);
 }
 revolve(basket,c,[[.04,1.16],[.22,1.11],[.47,1.025],[.664,.965],[.672,.930],[.60,.927]],24);
 toroid(basket,brass,.658,.024,[0,.942,0],[Math.PI/2,0,0],30);
 for(let j=0;j<10;j++){
  const a=j*tau/10;
  stroke(basket,honey,[[Math.sin(a)*.10,1.155,Math.cos(a)*.10],[Math.sin(a)*.32,1.085,Math.cos(a)*.32],[Math.sin(a)*.66,.952,Math.cos(a)*.66]],.010,7,5);
  lamp.add(basket,[Math.sin(a)*.63,.926,Math.cos(a)*.63],.019);
 }
 rod(basket,brass,[0,1.14,0],[0,1.37,0],.052,.039);
 weld(basket);return cab;
}
function controlPanel(base){
 const panel=point('愿望按钮',[-1.72,.03,2.51]);base.add(panel);
 revolve(panel,brass,[[.62,0],[.77,.067],[.72,.165],[.55,.205]],24,[0,0,0],[1,.7]);
 const body=point('按钮框');panel.add(body);
 for(const [s,z,m] of [[1,0,brass],[.92,.064,pine],[.85,.082,enamel]]){
  const shape=new T.Shape();shape.moveTo(-.54,.19);shape.bezierCurveTo(-.45,.70,-.68,1.31,-.56,1.60);shape.bezierCurveTo(-.42,2.03,.43,2.03,.57,1.60);shape.bezierCurveTo(.68,1.30,.45,.70,.54,.19);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.14,bevelSize:.032,bevelThickness:.034,bevelSegments:3,curveSegments:15});
  put(body,geo,m,[0,(1-s)*1,z],[s,s,s]);
 }
 toroid(body,honey,.372,.05,[0,1.20,.277]);heart(body,walnut,.319,[0,1.20,.247],.043);heart(body,rose,.302,[0,1.21,.312],.041);heart(body,brass,.097,[0,1.74,.271],.017);
 for(const s of [-1,1]){stroke(body,honey,[[0,.44,.28],[s*.13,.46,.28],[s*.225,.59,.28],[s*.16,.65,.28],[s*.12,.58,.28]],.014,12,5);for(const y of [.36,.77,1.62])oval(body,honey,[s*.394,y,.265],[.028,.030,.012],undefined,9);}
 weld(body);weld(panel);
}
// A hexagonal ticket pavilion shares the station slab, beside the boarding lane.
function ticketPavilion(base,lights){
 const booth=point('六角售票亭',[-3.21,.30,1.16]);
 base.add(booth);
 revolve(booth,stone,[[.02,.0],[.73,.0],[.78,.08],[.70,.14],[.03,.14]],6);
 revolve(booth,enamel,[[.58,.14],[.63,.22],[.59,.28],[.54,.90],[.65,.94],[.65,1.01],[.54,1.03]],6);
 for(let j=0;j<6;j++){
  const a=j*tau/6,b=(j+1)*tau/6;
  const corner=(angle,r,y)=>[Math.sin(angle)*r,y,Math.cos(angle)*r];
  rod(booth,brass,corner(a,.56,.99),corner(a,.56,2.02),.028,.025,10);
  const p=point('木刻窗裙',corner((a+b)*.5,.52,.57));p.rotation.y=(a+b)*.5;booth.add(p);
  heart(p,honey,.10,[0,0,.012],.025);
  const heights=[[.82,1.98],[.61,2.08],[.36,2.29],[.12,2.59],[.015,2.73]];
  const xyz=[],indices=[];
  for(const [r,y] of heights)xyz.push(...corner(a,r,y),...corner(b,r,y));
  for(let k=0;k<heights.length-1;k++){const i=2*k;indices.push(i,i+2,i+1,i+1,i+2,i+3);}
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const cloth=j%2?rose:denim;cloth.side=T.DoubleSide;
  put(booth,geometry,cloth);
  stroke(booth,honey,heights.map(([r,y])=>corner(a,r,y)),.023,12,6);
  rod(booth,brass,corner(a,.82,1.98),corner(b,.82,1.98),.031);
  lights.add(booth,corner((a+b)*.5,.69,1.94),.045);
 }
 finial(booth,0,2.74,0,.17);
 weld(booth);
}
export function makeWheel(){
 const root=point('星愿摩天轮'),base=point('站台'),rim=point('双环轮盘',[0,9.08,0]),lights=glassCircuit(root);
 const radius=6.06,drop=1.37;root.add(base,rim);
 walkSurface(root,box(base,stone,[0,.15,0],[7.35,.30,4.28]));walkSurface(root,box(base,walnut,[0,.57,0],[5.63,.55,2.45]));walkSurface(root,box(base,cedar,[0,.889,0],[5.72,.10,2.57]));
 walkSurface(root,box(base,cedar,[0,1.00,.985],[.93,.09,.42]));walkSurface(root,box(base,honey,[0,1.109,.746],[.88,.085,.27]));
 for(let j=0;j<5;j++)walkSurface(root,box(base,cedar,[0,.112+j*.083,2.57-j*.29],[2.32,.224+j*.166,.32]));
 for(const s of [-1,1]){
  for(const f of [-1,1]){
   const foot=vec(s*3.21,.30,f*1.24),head=vec(s*.043,9.08,f*.76);
   rod(base,enamel,foot,head,.225,.114,16);revolve(base,pine,[[.39,0],[.35,.12],[.265,.19]],16,foot.toArray());
   const inlayA=foot.clone().add(vec(-s*.095,.16,f*.175)),inlayB=head.clone().add(vec(0,-.24,f*.11));rod(base,brass,inlayA,inlayB,.025,.019);
   for(let n=0;n<6;n++){const at=inlayA.clone().lerp(inlayB,(n+.3)/6);oval(base,honey,at.toArray(),[.039,.045,.023],undefined,9);}
  }
  ironRails(base,Array.from({length:6},(_,i)=>vec(s*2.69,.953,-1.14+i*.465)));
  ironRails(base,Array.from({length:4},(_,i)=>vec(s*(1.25+i*.48),.953,1.19)));
 }
 rod(base,pine,[0,9.08,-1.13],[0,9.08,1.13],.39,.39,24);controlPanel(base);
 for(const z of [-.48,.48]){
  toroid(rim,enamel,radius,.10,[0,0,z],undefined,96);toroid(rim,honey,radius-.195,.031,[0,0,z],undefined,96);
  for(let k=0;k<30;k++){
   const a=k*tau/30,x=Math.sin(a),y=-Math.cos(a);
   rod(rim,k%3===0?brass:honey,[x*.395,y*.395,z],[x*(radius-.085),y*(radius-.085),z],k%3===0?.041:.022,.019,7);
   if(z>0)for(let n=1;n<7;n++){const rad=.76+n*.77;lights.add(rim,[x*rad,y*rad,z+.029],.031);}
  }
 }
 for(let k=0;k<80;k++){const a=k*tau/80;lights.add(rim,[Math.sin(a)*radius,-Math.cos(a)*radius,.544],.055);}
 for(let k=0;k<30;k++){const a=k*tau/30,b=a+tau/30;rod(rim,brass,[Math.sin(a)*radius,-Math.cos(a)*radius,-.48],[Math.sin(b)*radius,-Math.cos(b)*radius,.48],.025,.025,7);}
 const pinkHeart=lights.warmPaint(rose,0xeb9a67,.28);
 for(const s of [-1,1]){
  const plaque=point('爱心轴端',[0,9.08,s*1.09]);plaque.rotation.y=s<0?Math.PI:0;base.add(plaque);
  heart(plaque,brass,1.12,[0,0,0],.17);heart(plaque,pine,.971,[0,0,.173],.045);heart(plaque,honey,.82,[0,.011,.220],.038);heart(plaque,pinkHeart,.733,[0,.010,.263],.059);
  for(let i=0;i<42;i++){const a=i*tau/42,sx=16*Math.sin(a)**3/16,sy=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16;lights.add(plaque,[sx*1.014,sy*.91+.106,.19],.028);}
  weld(plaque);
 }
 ticketPavilion(base,lights);
 const links=[],seats=[],gates=[],views=[];
 for(let i=0;i<10;i++){
  const a=i*tau/10,p=point('轴销',[Math.sin(a)*radius,-Math.cos(a)*radius,.025]),level=point('悬挂轴'),car=cabin([rose,enamel,denim,ivory,enamel][i%5],lights);
  car.position.y=-drop;p.add(level);level.add(car);rim.add(p);links.push(level);
  const seat=point('座位',[0,-.44,.055]);car.add(seat);seats.push(seat);gates.push(car.userData.gate);
  const entry=point('吊舱门口',[0,-.441,.615]);car.add(entry);views.push(riderView(seat,entry,[0,.740,.068],[-.65,.07,.81]));
 }
 bakeAssembly(base);bakeAssembly(rim,links);for(let j=0;j<links.length;j++)bakeAssembly(links[j],[gates[j]]);lights.spill(base,[-1,2.39,1.42],7.2,5.1);lights.finish([rim,...links]);root.userData.seats=seats;root.userData.seat=seats[0];root.userData.period=26;
 stationMarkers(root,[0,.024,3.26],[0,.957,1.21],views);
 root.userData.setDoor=(open01,index=0)=>{const amount=T.MathUtils.clamp(open01,0,1);gates.forEach((g,i)=>g.rotation.y=i===index?-1.82*amount:0);};
 root.userData.update=t=>{const a=t*tau/26;rim.rotation.z=a;for(const p of links)p.rotation.z=-a;};root.userData.update(0);return root;
}
