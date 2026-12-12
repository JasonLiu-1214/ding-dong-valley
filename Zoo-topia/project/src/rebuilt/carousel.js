import {walkSurface} from "./walk-surfaces.js";
import * as T from 'three';
import {vec,tau,point,shape,surface,put,oval,rod,stroke,tapered,box,revolve,plaque,weld,bakeAssembly} from './sculpt.js';
import {enamel,pine,brass,honey,ivory,rose,linen,cedar,walnut,stone,denim,heart,finial,ring,glassCircuit,ironRails,stationMarkers,riderView} from './fairground.js';
function pony(pigment,mane){
 const g=point('雕花木马'),hoof=surface(0x755d4a,.61);
 oval(g,pigment,[-.025,.56,0],[.46,.237,.168],[0,0,-.05],24);
 tapered(g,pigment,[[.231,.608,0],[.320,.743,0],[.35,.926,0],[.428,.994,0]],[.174,.154,.126,.122],18,19);
 oval(g,pigment,[.470,1.016,0],[.181,.124,.126],[0,0,-.12],21);oval(g,pigment,[.594,.978,0],[.131,.081,.105],[0,0,-.21],18);
 for(const side of [-1,1]){
  oval(g,pigment,[.402,1.157,side*.064],[.045,.103,.032],[side*.12,0,.19],14);
  oval(g,mane,[.412,1.166,side*.082],[.024,.068,.015],[side*.12,0,.19],12);
  oval(g,surface(0x352a26,.24),[.493,1.055,side*.119],[.023,.026,.014],undefined,12);
  oval(g,ivory,[.501,1.063,side*.131],[.006,.007,.003],undefined,8);
  const z=side*.10;
  for(const fore of [-1,1]){
    const x=fore===1?.245:-.273;
    const knee=fore===1?vec(.393,.288,z*1.28):vec(-.325,.281,z*1.31),ankle=fore===1?vec(.304,.156,z*1.35):vec(-.524,.169,z*1.33);
    const paw=ankle.clone().add(vec(fore===1?.034:-.018,-.055,.004*side));
    tapered(g,pigment,[[x,.564,z],knee,ankle,paw],[.09,.061,.040,.045],10,15);
    oval(g,hoof,paw.toArray(),[.061,.038,.043],[0,0,fore===1?.23:.12],11);
  }
  const bit=[.58,1.00,side*.11];stroke(g,walnut,[[.389,1.145,z*.78],[.486,1.05,z*1.34],bit,[.398,.836,z*1.47],[.206,.794,z*1.58],[.132,.867,z*1.32]],.011,21,6);
  oval(g,brass,bit,[.029,.029,.011],undefined,10);
  stroke(g,brass,[[.038,.766,z*1.62],[.054,.613,z*1.70],[.061,.435,z*1.4],[-.012,.438,z*1.4]],.009,11,5);
 }
 for(let i=0;i<7;i++){
  const u=i/6,top=vec(.181+.206*u,.693+.411*u,.014);
  tapered(g,mane,[top.toArray(),[top.x-.049,top.y-.016,.078],[top.x-.096,top.y-.096,.106],[top.x-.139,top.y-.124,.071]],[.045,.050,.027,.001],9,13);
 }
 for(let i=0;i<4;i++)tapered(g,mane,[[-.419,.61,i*.016-.021],[-.495,.487,i*.018-.01],[-.482,.342,i*.020],[-.565,.275+i*.012,i*.016]],[.051,.047,.024,.002],9,16);
 oval(g,brass,[-.018,.743,0],[.199,.049,.185],undefined,17);oval(g,rose,[-.025,.774,0],[.155,.043,.170],undefined,17);
 return weld(g);
}
export function makeHorse(color=0xe9d7bb,maneColor=0x805b43){
 return pony(surface(color),surface(maneColor));
}
function textileRoof(g,lights){
 const bands=[ [.105,4.70],[.49,4.42],[1.07,4.06],[1.83,3.80],[2.57,3.61],[3.42,3.52] ],count=16;
 for(let i=0;i<count;i++){
  const p=[],idx=[],uv=[];
  for(let j=0;j<bands.length;j++)for(let k=0;k<=8;k++){
   const u=k/8,a=(i+u)*tau/count,[r,y]=bands[j],sag=Math.sin(u*Math.PI)*(.025+.072*j/5);
   p.push(r*Math.sin(a),y-sag,r*Math.cos(a));uv.push(u,j/5);const n=j*9+k;if(j&&k)idx.push(n-10,n-9,n,n-10,n,n-1);
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(idx);geometry.computeVertexNormals();
  const cloth=[linen,rose,linen,denim][i%4];cloth.side=T.DoubleSide;put(g,geometry,cloth);
  const a=i*tau/count;for(let j=1;j<bands.length;j++){const [r,y]=bands[j];lights.add(g,[r*Math.sin(a),y+.034,r*Math.cos(a)],.029);}stroke(g,honey,bands.map(([r,y])=>[r*Math.sin(a),y+.01,r*Math.cos(a)]),.024,18,6);
 }
}
function valance(g,lights){
 const paradeGold=lights.warmPaint(brass,0xc17934,.51);
 for(let i=0;i<16;i++){
  const a=i*tau/16,p=point('鎏金楣板',[Math.sin(a)*3.43,3.33,Math.cos(a)*3.43]);p.rotation.y=a;g.add(p);
  const s=new T.Shape();s.moveTo(-.681,-.103);s.quadraticCurveTo(-.58,-.16,-.40,-.115);s.quadraticCurveTo(0,-.287,.40,-.115);
  s.quadraticCurveTo(.58,-.16,.681,-.103);s.lineTo(.668,.084);s.quadraticCurveTo(.45,.096,.298,.215);s.quadraticCurveTo(0,.546,-.298,.215);s.quadraticCurveTo(-.51,.081,-.668,.084);s.closePath();
  plaque(p,paradeGold,s,.072,undefined,undefined,undefined,.018);plaque(p,i%2?ivory:rose,s,.036,[0,.014,.081],[.906,.76,1],undefined,.013);
  heart(p,honey,.151,[0,.078,.122],.020);heart(p,i%2?rose:enamel,.113,[0,.074,.155],.014);
  for(const side of [-1,1]){
    stroke(p,honey,[[side*.12,-.041,.14],[side*.28,-.057,.14],[side*.415,.033,.14],[side*.344,.103,.14],[side*.291,.053,.14]],.018,15);
    lights.add(p,[side*.55,.004,.146],.050);lights.add(p,[side*.38,-.08,.136],.033);lights.add(p,[side*.213,.17,.121],.025);
  }
  // Pierced gilded foliage rises above each scallop as on the carousel elevation.
  for(const side of [-1,1]){
    const spray=[[side*.08,.28,.078],[side*.20,.37,.074],
      [side*.29,.4,.063],[side*.36,.49,.055],[side*.33,.55,.049]];
    stroke(p,brass,spray,.019,16,7);
    for(let j=1;j<=3;j++){
      const [x,y,z]=spray[j];
      oval(p,honey,[x-side*.026,y+.036,z],[.034,.070,.023],[.14,0,side*.59],12);
    }
  }
  finial(p,0,.329,.025,.151);weld(p);
 }
}
export function makeCarousel(){
 const g=point('花冠旋转木马'),fixed=point('基座锦棚'),deck=point('转台'),lights=glassCircuit(g);g.add(fixed,deck);
 revolve(fixed,stone,[[0,0],[3.90,0],[4.05,.11],[3.96,.20],[3.78,.25]],64);
 walkSurface(g,revolve(deck,walnut,[[.1,.19],[3.66,.19],[3.73,.26],[3.61,.35],[3.56,.53],[3.63,.56],[3.57,.61],[.1,.61]],64));
 ring(deck,brass,3.59,.041,.54);ring(deck,honey,3.69,.034,.28);
 for(let i=0;i<48;i++){const a=i*tau/48;rod(deck,cedar,[.86*Math.sin(a),.613,.86*Math.cos(a)],[3.5*Math.sin(a),.613,3.5*Math.cos(a)],.009);if(i%2===0)oval(deck,brass,[3.61*Math.sin(a),.405,3.61*Math.cos(a)],[.067,.062,.067],undefined,9);}
 revolve(deck,cedar,[[.66,.61],[.85,.71],[.72,.90],[.67,2.86],[.94,3.11],[.77,3.22]],16);
 for(let i=0;i<8;i++){
  const a=i*tau/8,p=point('镜柜',[.678*Math.sin(a),1.83,.678*Math.cos(a)]);p.rotation.y=a;deck.add(p);
  oval(p,brass,[0,0,0],[.228,.83,.084],undefined,18);oval(p,enamel,[0,0,.060],[.185,.75,.042],undefined,18);oval(p,ivory,[0,.018,.092],[.151,.651,.024],undefined,19);
  finial(p,0,.81,0,.14);weld(p);
 }
 textileRoof(fixed,lights);valance(fixed,lights);ring(fixed,honey,3.44,.054,3.485);
 revolve(fixed,brass,[[.28,4.54],[.19,4.73],[.25,4.79],[.14,4.94],[.05,5.12]],16);finial(fixed,0,5.03,0,.188);
 for(let j=0;j<3;j++){
  const pts=Array.from({length:10},(_,k)=>{const a=.64+j*tau/3+k*.139;return vec(4.24*Math.sin(a),.12,4.24*Math.cos(a));});
  ironRails(fixed,pts,.68);
 }
 // A narrow gold gate swings clear of the stepping lane at the stationary fence.
 const gate=point('入场闸轴',[-.67,.16,4.16]);fixed.add(gate);
 ironRails(gate,[vec(0,0,0),vec(.34,0,0),vec(.68,0,0),vec(1.02,0,0),vec(1.34,0,0)],.70);
 for(const side of [-1,1]){
   const points=Array.from({length:4},(_,i)=>{const a=side*(.165+i*.15);return vec(4.24*Math.sin(a),.12,4.24*Math.cos(a));});
   ironRails(fixed,points,.68);
 }
 for(let n=0;n<4;n++)walkSurface(g,box(fixed,n%2?cedar:walnut,[0,.079+n*.072,4.22-.23*n],[1.30,.158+n*.144,.30]));
 for(const s of [-1,1]){
  const rail=[[s*.65,.84,4.19],[s*.65,.90,3.97],[s*.65,1.09,3.56]];
  stroke(fixed,brass,rail,.025,9,7);rod(fixed,enamel,[s*.65,.22,4.13],rail[0],.035);rod(fixed,enamel,[s*.65,.50,3.56],rail[2],.035);
 }
 const carriages=[],seats=[],views=[];
 for(let i=0;i<8;i++){
  const a=i*tau/8,r=i%2?1.98:2.62,post=point('螺纹立杆',[r*Math.sin(a),0,r*Math.cos(a)]);post.rotation.y=a;deck.add(post);
  rod(post,brass,[0,.63,0],[0,3.59,0],.044,.037,12);
  const spiral=Array.from({length:113},(_,k)=>{const q=k/112,w=q*tau*9;return [.044*Math.cos(w),.68+q*2.75,.044*Math.sin(w)];});stroke(post,honey,spiral,.010,112,6);
  const stage=point('木马座'),sculpt=pony([surface(0xe9d7bb),surface(0xc7ada1),surface(0xdad8c6),surface(0xc58c68)][i%4],[walnut,surface(0xb18472),surface(0x90959c),surface(0x957769)][i%4]);post.add(stage);stage.add(sculpt);
  const seat=point('乘坐位',[-.014,.777,.012]);seat.rotation.y=Math.PI/2;stage.add(seat);seats.push(seat);carriages.push(stage);
  const entry=point('木马脚踏',[.038,.638,.361]);post.add(entry);
  views.push(riderView(seat,entry,[0,.744,.045],[.06,.040,1]));weld(post);
 }
 bakeAssembly(fixed,[gate]);bakeAssembly(gate);bakeAssembly(deck,carriages);for(const pony of carriages)bakeAssembly(pony);lights.spill(fixed,[0,2.74,0],14,7.6);lights.finish();g.userData.seats=seats;g.userData.seat=seats[0];g.userData.period=18;
 stationMarkers(g,[0,.024,4.84],[0,.616,3.45],views);
 g.userData.setDoor=open01=>{gate.rotation.y=-1.80*T.MathUtils.clamp(open01,0,1);};
 g.userData.update=t=>{const q=t*tau/18;deck.rotation.y=q;carriages.forEach((c,i)=>c.position.y=.599+.15*(1-Math.cos(3*q+i*2.16)));};g.userData.update(0);return g;
}
