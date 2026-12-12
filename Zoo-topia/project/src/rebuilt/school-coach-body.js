import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {point,put,box,oval,rod,stroke,surface,tau,revolve,toroid,bakeAssembly} from './sculpt.js';
const yellow=surface(0xeab64e,.47,.10),butter=surface(0xf4d27c,.50,.08),cream=surface(0xffebbd,.55),brass=surface(0xc29a55,.32,.54),teal=surface(0x4a8074,.51,.09),deep=surface(0x355f59,.56,.13),char=surface(0x443f38,.65,.12),tire=surface(0x393a34,.91),silver=surface(0xc4bfab,.33,.58),wood=surface(0xbc9b70,.88),chair=surface(0x91aca0,.87);
const pane=new T.MeshPhysicalMaterial({color:0xbeebdf,transparent:true,opacity:.16,roughness:.17,metalness:.08,side:T.DoubleSide,depthWrite:false});
const signage=new Map();
export function coachSign(text,bg,fg,width=512,height=104){
 const key=[text,bg,fg,width,height].join('|');if(signage.has(key))return signage.get(key);
 const cv=document.createElement('canvas');cv.width=width;cv.height=height;const g=cv.getContext('2d');
 g.fillStyle=bg;g.fillRect(0,0,width,height);g.strokeStyle=fg;g.globalAlpha=.61;g.lineWidth=3;g.strokeRect(5,5,width-10,height-10);g.globalAlpha=1;
 g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='600 '+Math.round(height*.65)+'px "PingFang SC","Noto Sans CJK SC",sans-serif';g.fillText(text,width/2,height*.52,width*.88);
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;const mat=new T.MeshStandardMaterial({map,roughness:.62,side:T.DoubleSide});signage.set(key,mat);return mat;
}
const rrGeom=new Map();function round(g,mat,x,y,z,w,h,d,r=.04,rx=0,ry=0,rz=0){
 const key=[w,h,d,r].join('/');if(!rrGeom.has(key))rrGeom.set(key,new RoundedBoxGeometry(w,h,d,2,Math.min(r,w*.43,h*.43,d*.43)));
 return put(g,rrGeom.get(key),mat,[x,y,z],[1,1,1],[rx,ry,rz]);
}
function sidePart(g,sign,left,right,kind){
 // Lower sill follows the two wheel wells, and leaves the boarding stair opening clear.
 const s=new T.Shape(),bottom=z=>{
  let y=.48;for(const wheel of [-1.42,1.55]){const d=Math.abs(z-wheel);if(d<.493)y=Math.max(y,.428+Math.sqrt(.493*.493-d*d));}return y;
 };
 s.moveTo(left,1.407);s.lineTo(right,1.407);s.lineTo(right,bottom(right));
 for(let i=1;i<=54;i++){const z=right+(left-right)*i/54;s.lineTo(z,bottom(z));}s.closePath();
 const geo=new T.ExtrudeGeometry(s,{depth:.097,bevelEnabled:true,bevelSize:.022,bevelThickness:.014,bevelSegments:2,curveSegments:10});
 geo.rotateY(-Math.PI/2);put(g,geo,kind,[sign*1.008+.045,0,0]);
 for(const [y,h,m] of [[1.375,.048,cream],[1.29,.045,teal],[1.235,.019,brass]])round(g,m,sign*1.095,y,(left+right)/2,.035,h,right-left-.018,.007);
}
function sideFrame(g,sign,z0,z1,y0=1.465,y1=2.30){
 const x=sign*.995,w=z1-z0,h=y1-y0,zc=(z0+z1)/2;
 round(g,deep,x,(y0+y1)/2,z0,.106,h+.11,.082,.025);round(g,yellow,x,(y0+y1)/2,z0,.114,h+.09,.042,.015);
 round(g,char,x,y0,zc,.11,.062,w,.018);round(g,cream,x,y1,zc,.135,.096,w,.030);
 put(g,new T.PlaneGeometry(w-.06,h-.04),pane,[sign*.983,(y0+y1)/2,zc],[1,1,1],[0,sign*Math.PI/2,0]);
 round(g,silver,sign*1.007,y1-.216,zc,.035,.027,w-.068,.007);
}
function sideInsignia(sign,g){
 const cvs=document.createElement('canvas');cvs.width=640;cvs.height=192;const pen=cvs.getContext('2d');
 pen.fillStyle='#355f54';pen.beginPath();pen.ellipse(97,103,76,56,0,0,Math.PI*2);pen.fill();
 pen.strokeStyle='#e9c177';pen.lineWidth=5;pen.stroke();
 pen.fillStyle='#fff0c4';pen.beginPath();pen.ellipse(96,107,25,22,0,0,Math.PI*2);pen.fill();
 for(const side of [-1,1]){pen.beginPath();pen.ellipse(94+side*13,76,8,23,side*.18,0,Math.PI*2);pen.fill();}
 pen.fillStyle='#355f54';pen.beginPath();pen.arc(105,104,3.5,0,Math.PI*2);pen.fill();
 pen.fillStyle='#365f55';pen.font='600 67px "PingFang SC","Noto Sans CJK SC",sans-serif';pen.fillText('兔芽校巴',197,118);pen.fillStyle='#886d41';pen.fillRect(202,134,271,4);
 const tex=new T.CanvasTexture(cvs);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const mat=new T.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,roughness:.60,polygonOffset:true,polygonOffsetFactor:-1});
 put(g,new T.PlaneGeometry(1.15,.342),mat,[sign*1.095,1.038,sign<0?-.693:-.18],[1,1,1],[0,sign*Math.PI/2,0]);
 for(const z of (sign<0?[-1.83,-.92,-.10]:[-1.84,-.79,.67,1.79])){
  for(const y of [1.18,1.32])oval(g,brass,[sign*1.102,y,z],[.011,.018,.018],[0,0,0],8);
 }
 const rim=(a,b)=>stroke(g,teal,[[sign*1.10,.737,a],[sign*1.10,.722,(a+b)/2],[sign*1.10,.775,b]],.028,9,5);
 if(sign<0)rim(-.87,-.04);else rim(-.84,.94);
}
function leftDoor(g){
 const hinge=point('双折门后铰链',[-1.003,.35,.10]),knuckle=point('双折门中央铰链',[0,0,.485]);g.add(hinge);hinge.add(knuckle);
 for(const part of [hinge,knuckle]){
  const w=.485,zc=w/2;
  for(const z of [.018,w-.018])round(part,deep,0,1.04,z,.07,2.05,.048,.012);
  for(const [yy,hh] of [[.075,.12],[.45,.26],[.702,.12],[1.97,.09]])round(part,yellow,0,yy,zc,.08,hh,w-.025,.019);
  round(part,teal,0,.56,zc,.082,.048,w-.026,.01);
  put(part,new T.PlaneGeometry(w-.076,1.175),pane,[-.002,1.34,zc],[1,1,1],[0,-Math.PI/2,0]);
  put(part,new T.PlaneGeometry(w-.077,.168),pane,[-.002,.215,zc],[1,1,1],[0,-Math.PI/2,0]);
  rod(part,brass,[.047,.72,w-.09],[.047,1.23,w-.09],.017);
 }
 bakeAssembly(knuckle);bakeAssembly(hinge,[knuckle]);
 return {hinge,knuckle,set(v){hinge.rotation.y=v*Math.PI*.479;knuckle.rotation.y=-2*hinge.rotation.y;}};
}
function wheels(g){
 const rotating=[];
 for(const sign of [-1,1])for(const z of [-1.42,1.55]){
  const wheel=point('车轮',[sign*1.012,.428,z]);g.add(wheel);rotating.push(wheel);
  const tyre=put(wheel,new T.CylinderGeometry(.427,.427,.20,32,1),tire,[0,0,0],[1,1,1],[0,0,Math.PI/2]);
  const x=sign*.125;
  for(const [r,rad,xx,mat] of [[.352,.034,.104,tire],[.292,.019,.119,tire],[.244,.032,.131,cream],[.171,.018,.141,brass]]){
   toroid(wheel,mat,r,rad,[sign*xx,0,0],[0,Math.PI/2,0],30);
  }
  put(wheel,new T.CylinderGeometry(.215,.215,.050,25),teal,[x,0,0],[1,1,1],[0,0,Math.PI/2]);
  oval(wheel,brass,[sign*.173,0,0],[.047,.103,.103],[0,0,0],14);
  for(let j=0;j<6;j++){const a=j*tau/6;oval(wheel,silver,[sign*.162,Math.cos(a)*.15,Math.sin(a)*.15],[.017,.024,.024],[0,0,0],8);}
  const surround=[];for(let j=0;j<=20;j++){const a=j*Math.PI/20;surround.push([sign*1.100,.429+Math.sin(a)*.502,z+Math.cos(a)*.502]);}
  stroke(g,brass,surround,.025,23,6);
  bakeAssembly(wheel);
 }return rotating;
}
function seatAt(g,x,z,driver=false){
 const y=.764,w=driver?.50:.565;
 for(const xx of [-.18,.18])rod(g,deep,[x+xx,y,z-.12],[x+xx,1.09,z-.09],.038,.030,8);
 round(g,driver?deep:teal,x,1.09,z,w+.03,.10,.48,.045);
 round(g,driver?char:chair,x,1.162,z+.009,w,.116,.48,.052);
 round(g,driver?char:chair,x,1.44,z-.216,w,.52,.10,.049,-.09);
 round(g,driver?deep:teal,x,1.45,z-.273,w+.009,.47,.050,.023,-.09);
 if(!driver){
  stroke(g,brass,[[x-w*.41,1.592,z-.25],[x-w*.37,1.709,z-.258],[x,1.756,z-.26],[x+w*.37,1.709,z-.258],[x+w*.41,1.592,z-.25]],.023,17,6);
  for(const side of [-1,1])round(g,cream,x+side*w*.38,1.445,z-.157,.011,.38,.01,.003,-.09);
 }
}
function driverRabbit(g){
 // A seated driver occupies the raised front-left cabin; its arms meet the steering wheel.
 const s=point('戴帽兔司机',[.50,1.224,1.34]);g.add(s);
 const fur=surface(0xeacdb0,.93),pink=surface(0xdca296,.87),cloth=surface(0x648d82,.83),navy=surface(0x3e625d,.85);
 oval(s,cloth,[0,.205,0],[.17,.22,.14],[.08,0,0],16);oval(s,fur,[0,.51,.014],[.193,.180,.165],[-.02,0,0],20);
 for(const sign of [-1,1]){
  oval(s,fur,[sign*.087,.758,-.019],[.061,.162,.050],[.038,0,-sign*.17],14);
  oval(s,pink,[sign*.086,.764,.026],[.031,.11,.014],[.038,0,-sign*.17],12);
  oval(s,char,[sign*.085,.528,.163],[.024,.033,.012],[0,sign*.2,0],12);
  oval(s,cream,[sign*.085-.006,.540,.175],[.006,.008,.004],[0,0,0],8);
  oval(s,navy,[sign*.090,.018,.108],[.094,.075,.15],[-.07,0,0],14);
  oval(s,fur,[sign*.104,-.028,.212],[.071,.052,.098],[0,0,0],12);
  stroke(s,cloth,[[sign*.134,.300,.052],[sign*.162,.22,.156],[sign*.129,.268,.272]],.049,12,8);
  oval(s,fur,[sign*.129,.268,.281],[.057,.052,.054],[0,0,0],12);
 }
 oval(s,pink,[0,.47,.183],[.026,.019,.014],[0,0,0],11);
 oval(s,navy,[0,.677,-.012],[.189,.066,.157],[0,0,.03],18);oval(s,teal,[0,.692,-.011],[.195,.051,.156],[0,0,.03],16);
 oval(s,navy,[0,.65,.112],[.157,.019,.107],[-.04,0,0],16);oval(s,brass,[0,.677,.15],[.026,.029,.010],[0,0,0],9);
 for(const sign of [-1,1])round(s,cream,sign*.057,.359,.125,.086,.057,.024,.009,0,.09*sign,-sign*.38);
 oval(s,brass,[0,.304,.154],[.019,.024,.008],[0,0,0],8);bakeAssembly(s);
}
function face(g,m,back=false){
 const sign=back?-1:1,z=sign*2.245;
 round(g,yellow,0,.988,z,1.96,.92,.27,.119);round(g,butter,0,1.37,z,1.99,.23,.18,.081);
 round(g,cream,0,.52,z+sign*.11,2.05,.115,.21,.054);round(g,teal,0,.57,z+sign*.15,1.86,.065,.15,.027);
 for(const x of [-.913,.913])round(g,yellow,x,1.884,z-.046*sign,.12,.99,.174,.046,sign*-.115);
 round(g,yellow,0,2.309,z-.075*sign,1.93,.196,.20,.067,-sign*.12);
 const glass=put(g,new T.PlaneGeometry(1.72,.74),pane,[0,1.887,z-.017*sign],[1,1,1],[-.1*sign,back?Math.PI:0,0]);
 round(g,deep,0,1.490,z+sign*.042,1.83,.058,.10,.019);
 if(!back){
  // Enamel badge and chrome grille emphasize the curved bonnet when seen head-on.
  oval(g,teal,[0,1.243,z+.158],[.111,.075,.022],[0,0,0],14);
  for(const sg of [-1,1])oval(g,cream,[sg*.026,1.265,z+.182],[.016,.039,.008],[0,0,-sg*.25],9);
  oval(g,cream,[0,1.232,z+.182],[.032,.027,.008],[0,0,0],9);
  round(g,brass,0,.941,z+.135,.82,.255,.054,.024);
  round(g,char,0,.941,z+.169,.737,.179,.034,.014);
  for(let j=0;j<7;j++)round(g,silver,-.275+j*.092,.941,z+.19,.024,.139,.014,.006);
  box(g,silver,[0,1.887,z+.009],[.026,.743,.027],[-.105,0,0]);
  for(const x of [-.45,.45]){rod(g,char,[x,1.511,z+.10],[x+.24,1.633,z+.08],.014);rod(g,char,[x+.08,1.597,z+.07],[x+.48,1.672,z+.058],.013);}
  
  put(g,new T.PlaneGeometry(.90,.185),coachSign('兔芽校巴','#354f4c','#fff0b5'),[0,2.294,z+.050]);
 }else{
  round(g,brass,0,1.036,z-.148,.68,.23,.048,.026);
  put(g,new T.PlaneGeometry(.635,.181),coachSign('兔芽校巴','#f7da94','#365449'),[0,1.042,z-.178],[1,1,1],[0,Math.PI,0]);
  for(let j=0;j<3;j++)round(g,deep,0,1.235+j*.042,z-.133,.58,.017,.026,.006);
 }
 for(const x of [-.73,.73]){
  const radius=back?.093:.142;
  toroid(g,brass,radius,.030,[x,.976,z+sign*.151],[0,0,0],26);
  oval(g,back?m.red:m.head,[x,.976,z+sign*.153],[radius*.90,radius*.90,.050],[0,0,0],18);
  oval(g,m.amber,[x,1.226,z+sign*.131],[.078,.036,.033],[0,0,0],12);
 }
}
export function buildCoach(){
 const g=point('兔芽校巴车身'),m={
  head:new T.MeshStandardMaterial({color:0xfff3c0,emissive:0xffce73,emissiveIntensity:.055,roughness:.2}),
  amber:new T.MeshStandardMaterial({color:0xeab459,emissive:0xffae47,emissiveIntensity:.04,roughness:.33}),
  red:new T.MeshStandardMaterial({color:0xcc7463,emissive:0xff6652,emissiveIntensity:.05,roughness:.27}),
  cabin:new T.MeshStandardMaterial({color:0xffe8b0,emissive:0xffcb86,emissiveIntensity:.04,roughness:.43}),
 };
 round(g,char,0,.53,0,1.89,.24,4.19,.065);
 // The floor is split around the staircase cutout, leaving all treads exposed through the door.
 round(g,wood,.247,.728,0,1.43,.082,4.34,.029);
 for(const [z,length] of [[-1.045,2.24],[1.614,1.10]])round(g,wood,-.700,.728,z,.47,.082,length,.021);
 for(let i=0;i<3;i++){const x=-.982+i*.168,y=.34+i*.133;round(g,deep,x,y,.590,.215,.105,.894,.023);round(g,brass,x-.098,y+.055,.590,.021,.019,.879,.006);}
 for(const sign of [-1,1]){
  if(sign<0){sidePart(g,sign,-2.20,.085,yellow);sidePart(g,sign,1.104,2.19,yellow);}
  else sidePart(g,sign,-2.20,2.19,yellow);
  const sections=sign<0?[[-2.12,-1.37],[-1.37,-.60],[-.60,.068],[1.102,2.105]]:[[-2.12,-1.37],[-1.37,-.60],[-.60,.23],[.23,1.09],[1.09,2.105]];
  for(const [a,b] of sections)sideFrame(g,sign,a,b);
  round(g,butter,sign*.996,2.355,0,.153,.15,4.35,.048);
  sideInsignia(sign,g);
  for(const z of [-1.99,1.98])oval(g,m.amber,[sign*1.057,1.17,z],[.019,.043,.086],[0,0,0],10);
  // Foldaway mirrors protrude beyond the glass and have a bright inset reflective face.
  stroke(g,char,[[sign*.96,2.221,1.96],[sign*1.16,2.19,2.0],[sign*1.198,2.02,2.12]],.021,13,6);
  round(g,teal,sign*1.198,1.939,2.12,.192,.239,.078,.035,0,-sign*.19);
  round(g,silver,sign*1.198,1.939,2.073,.148,.186,.018,.023,0,-sign*.19);
 }
 // A barrel-vaulted roof is hollow underneath and overhangs the narrow waist of the bus.
 const verts=[],uv=[],idx=[],nx=26,nz=6;
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const a=i/nx*Math.PI,z=(j/nz-.5)*4.55,x=1.073*Math.cos(a),y=2.39+.253*Math.sin(a)-.041*Math.abs(2*j/nz-1)**3;
  verts.push(x,y,z);uv.push(i/nx,j/nz);if(j<nz&&i<nx){const k=j*(nx+1)+i;idx.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2);}
 }
 const roofGeo=new T.BufferGeometry();roofGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));roofGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));roofGeo.setIndex(idx);roofGeo.computeVertexNormals();
 const roofMat=new T.MeshStandardMaterial({color:0xf5d899,roughness:.52,metalness:.12,side:T.DoubleSide});put(g,roofGeo,roofMat);
 const cap=new T.Shape();cap.moveTo(-1.056,0);cap.bezierCurveTo(-1.02,.13,-.64,.245,0,.248);cap.bezierCurveTo(.64,.245,1.02,.13,1.056,0);cap.closePath();
 for(const end of [-1,1]){
   const geo=new T.ExtrudeGeometry(cap,{depth:.065,bevelEnabled:true,bevelSize:.012,bevelThickness:.01,bevelSegments:2,curveSegments:20});
   put(g,geo,cream,[0,2.362,end>0?2.188:-2.255]);
   const pts=[];for(let j=0;j<=24;j++){const a=j*Math.PI/24;pts.push([1.059*Math.cos(a),2.354+.252*Math.sin(a),end*2.26]);}stroke(g,brass,pts,.014,26,6);
 }
 for(const sign of [-1,1]){round(g,cream,sign*1.025,2.367,0,.155,.079,4.52,.035);round(g,goldPaint,0,2.338,sign*2.255,1.91,.157,.072,.047);}
 for(const z of [-1.59,-.73,.32,1.36]){
  const pts=[];for(let i=0;i<=17;i++){const a=i*Math.PI/17;pts.push([1.067*Math.cos(a),2.401+.248*Math.sin(a),z]);}stroke(g,cream,pts,.014,19,6);
 }
 for(const z of [-1.1,.22,1.17])round(g,m.cabin,0,2.543,z,.217,.037,.31,.016);
 face(g,m);face(g,m,true);
 for(const sign of [-1,1]){
  round(g,cream,sign*.925,1.389,-.98,.068,.086,1.99,.021);
  rod(g,brass,[sign*.877,2.12,-1.98],[sign*.877,2.12,-.21],.020);
 }
 // Gold grab poles mark the stairwell and the aisle; they leave an open passage between rows.
 for(const z of [.075,1.09]){
  rod(g,brass,[-.731,.47,z],[-.731,2.394,z],.026);
  stroke(g,deep,[[-.985,.66,z],[-.919,.807,z],[-.765,.846,z]],.03,10,6);
 }
 round(g,teal,0,1.243,1.959,1.65,.186,.36,.075);round(g,char,.49,1.369,1.92,.60,.115,.30,.045,-.055);
 for(const [x,r] of [[.365,.071],[.545,.063],[.655,.040]]){
  const panel=point('仪表',[x,1.394,1.77]);panel.rotation.x=-.29;g.add(panel);
  toroid(panel,brass,r,.009,[0,0,0],[0,0,0],18);oval(panel,deep,[0,0,.003],[r*.93,r*.93,.012],[0,0,0],10);rod(panel,cream,[0,0,-.008],[r*.53,r*.48,-.009],.006);
 }
 rod(g,char,[.50,1.208,1.86],[.50,1.509,1.628],.039,.026);
 const steering=point('三辐方向盘',[.50,1.510,1.627]);steering.rotation.x=.44;g.add(steering);
 toroid(steering,deep,.155,.021,[0,0,0],[0,0,0],26);for(let i=0;i<3;i++){const a=i*tau/3+.3;rod(steering,brass,[0,0,0],[Math.cos(a)*.135,Math.sin(a)*.135,0],.011);}
 oval(steering,brass,[0,0,0],[.035,.035,.023],[0,0,0],9);
 seatAt(g,.5,1.34,true);driverRabbit(g);
 const seats=[],views=[];for(const [x,z] of [[-.61,-.44],[.61,-.44],[-.61,-1.40],[.61,-1.40],[.61,.53]]){
  seatAt(g,x,z);
  const seat=point('靠窗座位',[x,1.209,z+.018]),entry=point('过道转身位',[x*.37,.771,z+.047]),eye=point('车窗视线',[0,.735,.088]);
  const lookAt=point('沿窗望向乐园',[x<0?-.34:.47,.037,1]);g.add(seat,entry);seat.add(eye);eye.add(lookAt);seats.push(seat);views.push({seat,entry,eye,lookAt});
 }
 const door=leftDoor(g),wheelNodes=wheels(g);
 const stair0=point('下层登车踏步',[-1.019,.394,.60]),stair1=point('中层登车踏步',[-.831,.529,.60]),stair2=point('上层登车踏步',[-.670,.662,.60]),aisle=point('门内过道',[0,.773,.612]);g.add(stair0,stair1,stair2,aisle);
 bakeAssembly(g,[...wheelNodes,door.hinge]);return {vehicle:g,seats,views,door,wheels:wheelNodes,steps:[stair0,stair1,stair2],aisle,lights:m};
}
const goldPaint=surface(0xe0ac56,.5,.14);
