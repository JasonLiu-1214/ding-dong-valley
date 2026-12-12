import {walkSurface} from "./walk-surfaces.js";
import * as T from 'three';
import {vec,tau,point,put,oval,rod,stroke,box,revolve,weld,bakeAssembly} from './sculpt.js';
import {pine,enamel,rose,brass,honey,ivory,cedar,walnut,stone,glassCircuit,heart,stationMarkers,riderView} from './fairground.js';
export function makeCoaster(){
 const root=point('山谷穿梭列车'),base=point('山谷桥架'),lights=glassCircuit(root);root.add(base);
 const guide=new T.CatmullRomCurve3([[0,1.18,3.49],[2.68,1.19,3.45],[4.97,1.9,2.38],[5.95,3.73,-.31],[4.31,4.22,-2.68],[2.26,3.76,-3.62],[.32,2.44,-3.75],[-2.69,2.96,-3.18],[-5.28,3.36,-2.02],[-5.81,2.12,.049],[-4.98,1.39,2.39],[-2.8,1.16,3.43]].map(p=>vec(...p)),true);
 function coordinate(t){const u=((t%1)+1)%1,c=guide.getPointAt(u),axis=guide.getTangentAt(u);return {c,axis,side:vec(-axis.z,0,axis.x).normalize()};}
 const rails=[[],[]];
 for(let k=0;k<=120;k++){
  const t=k/120,{c,side}=coordinate(t),a=c.clone().addScaledVector(side,-.39),b=c.clone().addScaledVector(side,.39);
  rails[0].push(a);rails[1].push(b);
  if(k%2===0)rod(base,walnut,a,b,.052,.050,8);
  if(k%5===0)lights.add(base,a.clone().add(vec(0,-.047,0)),.045);
  if(k%10===0&&k<120){
   for(const s of [-1,1]){
    const top=c.clone().addScaledVector(side,s*.27),foot=c.clone().addScaledVector(side,s*.49);foot.y=.1;
    rod(base,enamel,foot,top,.090,.062,9);revolve(base,stone,[[.22,0],[.20,.12],[.145,.21]],12,foot.toArray());
    const next=coordinate((k+10)/120);rod(base,pine,foot,next.c.clone().addScaledVector(next.side,s*.26),.037,.037,7);
   }
  }
 }
 for(const r of rails)stroke(base,brass,r,.069,178,8);
 walkSurface(root,box(base,walnut,[0,.46,4.34],[3.88,.78,1.33]));walkSurface(root,box(base,cedar,[0,.89,4.32],[4.02,.10,1.40]));
 for(let i=0;i<3;i++)walkSurface(root,box(base,cedar,[0,.13+i*.11,5.71-i*.28],[1.88,.23+i*.22,.36]));
 const train=[],bars=[],seats=[],views=[];
 for(let i=0;i<3;i++){
  const car=point('车厢');root.add(car);
  const shell=new T.Shape();shell.moveTo(-.465,.25);shell.lineTo(-.435,.50);shell.quadraticCurveTo(-.11,.39,.26,.51);shell.quadraticCurveTo(.51,.63,.544,.44);shell.lineTo(.47,.219);shell.quadraticCurveTo(0,.13,-.465,.25);
  for(const side of [-1,1]){
   const cutSide=new T.Shape();cutSide.moveTo(-.464,.236);cutSide.lineTo(-.441,.466);cutSide.quadraticCurveTo(-.346,.57,-.249,.52);cutSide.lineTo(-.173,.335);cutSide.quadraticCurveTo(-.025,.298,.156,.332);cutSide.lineTo(.21,.453);cutSide.quadraticCurveTo(.43,.59,.53,.414);cutSide.lineTo(.47,.219);cutSide.quadraticCurveTo(0,.13,-.464,.236);
   const geo=new T.ExtrudeGeometry(side===-1?cutSide:shell,{depth:.065,bevelEnabled:true,bevelSize:.028,bevelThickness:.022,bevelSegments:2,curveSegments:8});
   put(car,geo,[rose,enamel,honey][i],[side*.402,0,0],[1,1,1],[0,Math.PI/2,0]);
   for(const z of [-.34,.34])oval(car,pine,[side*.392,.058,z],[.104,.135,.134],undefined,13);
  }
  box(car,walnut,[0,.231,0],[.812,.10,1.04]);oval(car,ivory,[0,.311,-.07],[.365,.086,.314],undefined,17);oval(car,rose,[0,.438,-.369],[.374,.181,.061],undefined,18);
  const bar=point('折叠压杆',[0,.428,-.15]);car.add(bar);
  for(const s of [-1,1]){stroke(bar,brass,[[s*.39,0,0],[s*.39,.14,.19],[s*.367,.191,.412]],.025,10,7);
   oval(car,honey,[s*.397,.428,-.15],[.033,.053,.05],undefined,11);}
  rod(bar,pine,[-.365,.191,.412],[.365,.191,.412],.034,.034,12);weld(bar);bars.push(bar);
  box(car,brass,[-.438,.195,-.015],[.215,.040,.42]);
  const seat=point('列车坐席',[0,.28,-.025]),entry=point('车厢脚蹬',[-.445,.206,-.015]);car.add(seat,entry);
  seats.push(seat);views.push(riderView(seat,entry,[0,.758,.048],[0,.028,1]));heart(car,brass,.09,[0,.289,.499],.016);
  weld(car);train.push(car);
 }
 root.userData.seats=seats;root.userData.seat=seats[0];root.userData.period=16;
 stationMarkers(root,[0,.025,6.0],[0,.952,4.58],views);
 root.userData.setDoor=(open01,index=0)=>bars.forEach((bar,i)=>bar.rotation.x=i===index?-1.36*T.MathUtils.clamp(open01,0,1):0);
 root.userData.update=t=>train.forEach((g,i)=>{const {c,axis}=coordinate(t/16-.037*i);g.position.copy(c);g.lookAt(c.add(axis));});
 bakeAssembly(base);for(let i=0;i<train.length;i++)bakeAssembly(train[i],[bars[i]]);lights.spill(base,[0,1.95,4.21],6,6.1);lights.finish();root.userData.update(0);return root;
}
const silk=new Map();
function traceWing(path,hind,species){
 if(!hind){
  path.moveTo(.015,.017);path.bezierCurveTo(.063,.176,.260,.443,.469,.465);
  path.bezierCurveTo(.536,.477,.574,.440,.551,.374);path.bezierCurveTo(.526,.272,.46,.159,.358,.105);
  path.bezierCurveTo(.263,.049,.12,-.049,.02,-.046);path.closePath();
 }else{
  path.moveTo(.020,-.025);path.bezierCurveTo(.133,.047,.295,.09,.397,.027);
  path.bezierCurveTo(.446,-.001,.418,-.105,.378,-.164);path.quadraticCurveTo(.361,-.212,.322,-.219);path.quadraticCurveTo(.299,-.259,.266,-.252);
  if(species==="monarch")path.quadraticCurveTo(.223,-.282,.183,-.273);
  else{const tail=species==="swallow"?.039:0;path.quadraticCurveTo(.226,-.284,.216,-.331-tail);path.quadraticCurveTo(.191,-.360-tail,.183,-.273);}
  path.quadraticCurveTo(.124,-.283,.086,-.211);path.quadraticCurveTo(.036,-.168,.02,-.025);path.closePath();
 }
}
function silkMaterial(color,hind,species){
 const key=new T.Color(color).getHex()+'/'+hind+'/'+(species||'park');if(silk.has(key))return silk.get(key);
 if(typeof document==='undefined')return new T.MeshStandardMaterial({color,side:T.DoubleSide});
 const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d'),w=c.width;
 ctx.setTransform(w/.60,0,0,-w/.85,0,w-.38*w/.85);
 const tone=new T.Color(color),hsl={};tone.getHSL(hsl);
 const tint=(l,s=1)=>'#'+tone.clone().offsetHSL(0,(s-1)*.28,l).getHexString();
 ctx.fillStyle='#342b28';ctx.fillRect(0,-.38,.60,.85);ctx.save();ctx.beginPath();traceWing(ctx,hind,species);ctx.clip();
 const wash=ctx.createLinearGradient(.045,-.16,.48,.40);
 wash.addColorStop(0,tint(-.06));wash.addColorStop(.32,tint(.105,.82));wash.addColorStop(.66,tint(.015,1.15));wash.addColorStop(1,tint(-.10));
 ctx.fillStyle=wash;ctx.fillRect(0,-.38,.60,.85);
 ctx.lineCap='round';ctx.lineJoin='round';
 function line(start,b1,b2,end,width,color){ctx.beginPath();ctx.moveTo(...start);ctx.bezierCurveTo(...b1,...b2,...end);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();}
 const dark=tint(-.29,.57),vein='#584232';
 if(!hind){
  line([.023,.011],[.153,.078],[.198,.194],[.302,.254],.0085,vein);
  line([.023,.011],[.145,.020],[.184,.061],[.254,.115],.0072,vein);
  line([.254,.115],[.287,.161],[.296,.185],[.302,.254],.0058,vein);
  for(const [start,dest] of [[[.140,.103],[.319,.418]],[[.217,.184],[.402,.461]],[[.302,.254],[.513,.453]],[[.302,.254],[.552,.356]],[[.296,.205],[.513,.260]],[[.254,.115],[.460,.180]],[[.185,.071],[.351,.096]]]){
   line(start,[start[0]+.05,start[1]+.04],[dest[0]-.079,dest[1]-.037],dest,.0056,vein);
  }
 }else{
  for(const dest of [[.39,.022],[.420,-.065],[.379,-.157],[.313,-.221],[.221,-.302],[.144,-.25],[.085,-.199]]){
   line([.023,-.049],[.096,-.057],[dest[0]*.87,dest[1]+.052],dest,.0053,vein);
  }
 }
 ctx.beginPath();traceWing(ctx,hind,species);ctx.lineWidth=hind?.041:.048;ctx.strokeStyle=dark;ctx.stroke();
 ctx.beginPath();traceWing(ctx,hind,species);ctx.lineWidth=.011;ctx.strokeStyle='#4d392f';ctx.stroke();
 const dots=hind?[[.393,-.012],[.398,-.056],[.378,-.116],[.354,-.15],[.319,-.189],[.273,-.21],[.214,-.24],[.168,-.242],[.122,-.207]]:
 [[.367,.420],[.397,.433],[.430,.443],[.465,.442],[.501,.425],[.525,.403],[.531,.371],[.520,.327],[.504,.29],[.486,.26],[.458,.221],[.430,.182],[.399,.149]];
 for(const [i,[x,y]] of dots.entries()){ctx.beginPath();ctx.ellipse(x,y,.009+(i%3)*.0021,.0045+(i%2)*.0017,.35,0,tau);ctx.fillStyle=i%3===1?'#f3d99b':'#fff2cf';ctx.fill();}
 if(hind){
  for(const [x,y,r] of [[.324,-.164,.029],[.265,-.21,.019]]){
   for(const [ratio,paint] of [[1,'#d7a656'],[.72,'#574231'],[.44,tint(-.12)],[.24,'#f8e5bf']]){
    ctx.beginPath();ctx.ellipse(x,y,r*ratio,r*.79*ratio,.25,0,tau);ctx.fillStyle=paint;ctx.fill();
   }
  }
 }
 if(species){
  const dark='#342d29';
  if(species==='swallow'){
   ctx.fillStyle=dark;ctx.fillRect(0,-.4,.6,.9);
   const band=hind?[[.118,-.15],[.166,-.173],[.210,-.185],[.260,-.163],[.304,-.133],[.332,-.093],[.359,-.052],[.366,-.012]]:[[.18,.042],[.228,.066],[.270,.11],[.304,.16],[.334,.21],[.371,.257],[.411,.305],[.454,.351],[.466,.398]];
   for(const [x,y] of band){ctx.beginPath();ctx.ellipse(x,y,.020,.032,-.44,0,tau);ctx.fillStyle='#edda82';ctx.fill();}
   if(hind){
    for(const [x,y] of band.slice(2,-1)){ctx.beginPath();ctx.ellipse(x-.047,y+.054,.017,.028,.6,0,tau);ctx.fillStyle='#5d92a5';ctx.fill();}
    for(const [r,col] of [[.027,'#e09752'],[.011,'#29282b']]){ctx.beginPath();ctx.arc(.134,-.209,r,0,tau);ctx.fillStyle=col;ctx.fill();}
   }
  }else{
   ctx.beginPath();traceWing(ctx,hind,species);ctx.strokeStyle=dark;ctx.lineWidth=hind?.062:.069;ctx.stroke();
   if(!hind){ctx.beginPath();ctx.moveTo(.278,.363);ctx.quadraticCurveTo(.408,.377,.512,.279);ctx.lineTo(.56,.48);ctx.lineTo(.28,.48);ctx.closePath();ctx.fillStyle=dark;ctx.fill();}
  }
  for(const [i,[x,y]] of dots.entries()){ctx.beginPath();ctx.ellipse(x,y,.008+i%2*.002,.005,.35,0,tau);ctx.fillStyle=species==='monarch'?'#fff3d5':'#e2c967';ctx.fill();}
 }
 // Powder scales vary across both membranes instead of leaving a smooth plastic surface.
 let state=9473;for(let i=0;i<11500;i++){state=(1664525*state+1013904223)>>>0;const x=.60*state/4294967296;state=(1664525*state+1013904223)>>>0;const y=-.38+.85*state/4294967296;
  ctx.globalAlpha=i%2?.17:.13;ctx.fillStyle=i%2?'#ffefc3':'#584434';ctx.fillRect(x,y,.0008,.0019);}
 ctx.restore();const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const material=new T.MeshStandardMaterial({map:tex,roughness:.81,side:T.DoubleSide});silk.set(key,material);return material;
}
export function makeButterfly(color=0xf0b653,species){
 const g=point('彩翅蝴蝶'),wings=[],coal=new T.MeshStandardMaterial({color:0x4e392d,roughness:.78});
 for(const side of [-1,1]){
  const wing=point('薄翼');g.add(wing);wings.push(wing);
  for(const hind of [true,false]){
   const outline=new T.Shape();traceWing(outline,hind,species);
   const geo=new T.ShapeGeometry(outline,28),v=geo.attributes.position,uv=geo.attributes.uv;
   for(let j=0;j<v.count;j++){
    const x=v.getX(j),z=v.getY(j);v.setXYZ(j,side*x,x*.13+.022*Math.sin(4*x)+(hind?-.007:0),z);uv.setXY(j,x/.60,(z+.38)/.85);
   }
   geo.computeVertexNormals();put(wing,geo,silkMaterial(color,hind,species));
  }
 }
 oval(g,coal,[0,.031,.011],[.041,.042,.077],undefined,16);
 for(let j=0;j<7;j++){const u=j/6,r=.030*(1-u*.53);
 oval(g,j%3===2?walnut:coal,[0,.022+.013*u,-.044-j*.022],[r,r*.94,.029],undefined,12);}
 oval(g,coal,[0,.037,.087],[.037,.037,.035],undefined,14);
 for(const side of [-1,1]){
  oval(g,pine,[side*.024,.045,.109],[.020,.019,.014],undefined,12);
  stroke(g,coal,[[side*.014,.056,.103],[side*.035,.086,.151],[side*.046,.107,.188],[side*.063,.116,.211]],.0027,11,5);
  oval(g,walnut,[side*.065,.117,.214],[.0051,.0045,.0091],undefined,7);
  for(let j=0;j<3;j++)stroke(g,coal,[[side*.020,.015,.044-j*.028],[side*(.043+.006*j),-.015,.065-j*.041],[side*(.061+.008*j),-.032,.075-j*.052]],.0024,6,5);
 }
 g.userData.update=t=>{const a=.38+.58*Math.sin(14.4*t);wings[0].rotation.z=-a;wings[1].rotation.z=a;};weld(g);return g;
}
