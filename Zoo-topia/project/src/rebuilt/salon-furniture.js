import { T, point, put, oval, curve, loop, plaque, surface, finishes, cushion, bead, outline, ellipse, rod, revolve, photograph, panelDoor, boundBook, turnedLeg, rabbitFigure, tau } from './salon-craft.js';
import { addSalonJoinery } from './salon-joinery.js';
import { weld } from './sculpt.js';

function tuftPanel(g,m,x,height,w) {
 const base=.66, h=height-base, contour=outline(w,h,.48);
 plaque(g,m.jade,contour,.20,x,base,-.79,.042);
 const shape=outline(w-.116,h-.11,.435); const pts=shape.getSpacedPoints(66),cx=0,cy=h*.46;
 const xyz=[],uv=[],idx=[],n=pts.length,levels=12,z=-.49,buttons=[[-.24,h*.42],[.24,h*.42],[0,h*.67]];
 for(let ring=0;ring<=levels;ring++)for(let k=0;k<n;k++) {
  const r=ring/levels,px=(pts[k].x-cx)*r,py=cy+(pts[k].y-cy)*r;
  let puff=.17*Math.sqrt(Math.max(0,1-r*r));
  for(const [bx,by] of buttons){const d=(px-bx)**2+(py-by)**2;puff-=.048*Math.exp(-d/.009);}
  xyz.push(x+px,base+.055+py,z+puff);uv.push(px/w+.5,py/h);
  if(ring<levels){const a=ring*n+k,b=ring*n+(k+1)%n;idx.push(a,b+n,b,a,a+n,b+n);}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
 m.rose.side=T.DoubleSide;put(g,geo,m.rose);curve(g,m.thread,pts.map(p=>[x+p.x,base+.054+p.y,z+.004]),.018,78);
 const outer=contour.getSpacedPoints(75);curve(g,m.paleGold,outer.map(p=>[x+p.x,base+p.y,-.559]),.014,80);
 for(const [bx,by] of buttons)bead(g,m.plum,x+bx,base+.055+by,-.374,.034,.035);
 // Both sides of the layered shell remain upholstered when the child walks around the sofa.
 plaque(g,m.plum,shape,.055,x,base+.055,-.877,.024);
 curve(g,m.thread,pts.map(p=>[x+p.x,base+.055+p.y,-.892]),.014,75);
}
function sofa(g,m){
 const f=point('贝壳背三人沙发',[2.29,0,3.23]);f.scale.set(1.39,1.12,1.25);f.rotation.y=Math.PI+.16;g.add(f);
 for(const x of [-1.64,1.64])for(const z of [-.52,.51])turnedLeg(f,m,x,.035,z,.36,1.07);
 cushion(f,m.jade,0,.40,-.03,3.95,.33,1.56,.135);cushion(f,m.paleGold,0,.50,-.03,3.93,.046,1.57,.018);
 cushion(f,m.peach,0,.64,-.02,3.98,.28,1.63,.12);
 for(const [cx,w] of [[-1.16,1.33],[0,1.55],[1.16,1.33]])tuftPanel(f,m,cx,cx===0?2.02:1.82,w);
 for(const x of [-1.13,0,1.13]){
  cushion(f,m.blush,x,.865,.10,1.13,.32,1.20,.139,-.04);
  const p=[];for(let i=0;i<65;i++){const a=i/64*tau,c=Math.cos(a),s=Math.sin(a);p.push([x+.55*Math.sign(c)*Math.abs(c)**.41,.86+.024*s,.10+.578*Math.sign(s)*Math.abs(s)**.41]);}curve(f,m.thread,p,.013,66);
 }
 for(const sign of [-1,1]){
  const x=sign*1.91;
  const spindle=revolve(f,m.peach,[[.12,0],[.21,.035],[.255,.105],[.264,.18],[.206,.32],[.186,.56],[.19,1.12],[.229,1.36],[.27,1.41],[.246,1.47],[.12,1.50]],24,[x,1.08,-.75]);spindle.rotation.x=Math.PI/2;
  for(const z of [-.64,.58]){const rim=put(f,new T.TorusGeometry(.233,.018,6,32),m.thread,[x,1.08,z]);}
  bead(f,m.gold,x,1.08,.774,.14,.14);bead(f,m.paleGold,x,1.08,.847,.077,.084);
  const pad=cushion(f,sign<0?m.rose:m.sage,sign*1.48,1.12,-.13,.54,.48,.22,.112,-.19,-sign*.12,-sign*.22);
  const pip=[];for(let i=0;i<=40;i++){const a=i/40*tau,c=Math.cos(a),s=Math.sin(a);pip.push([.239*Math.sign(c)*Math.abs(c)**.55,.209*Math.sign(s)*Math.abs(s)**.55,.118]);}
  const pin=point('靠枕绲边',pad.position.toArray());pin.rotation.copy(pad.rotation);f.add(pin);curve(pin,m.thread,pip,.009,40);
  bead(pin,m.gold,0,0,.122,.027,.027);
  for(let j=0;j<4;j++){const a=Math.PI*.25+j*Math.PI*.5,dx=Math.cos(a),dy=Math.sin(a);curve(pin,m.thread,[[0,0,.125],[dx*.045,dy*.04,.127],[dx*.085,dy*.095,.124]],.005,6);}
 }
 const comb=point('弧形背柜',[0,0,-.87]);comb.rotation.y=Math.PI;f.add(comb);
 cushion(comb,m.jade,0,.42,0,3.66,.73,.43,.085);cushion(comb,m.jadeLight,0,.82,.015,3.78,.135,.60,.055);
 for(const x of [-1.32,.00,1.32])panelDoor(comb,m,x,.14,.224,.69,.56);
 for(const x of [-.72,.72]){
  cushion(comb,m.walnut,x,.42,.246,.47,.45,.043,.045);
  for(let i=0;i<3;i++)boundBook(comb,m,x-.123+i*.12,.226,.272,.090,.24+i*.037,.105,i);
 }
 // The fretted back cabinet looks toward the entrance, as it does in the elevation.
 const escutcheon=outline(1.09,.469,.265);
 plaque(comb,m.gold,escutcheon,.04,0,.845,.10,.022);
 const inset=outline(.99,.399,.218);plaque(comb,m.ivory,inset,.034,0,.872,.153,.016);
 for(const sg of [-1,1]){
  oval(comb,m.gold,[sg*.078,1.35,.13],[.056,.105,.028],[0,0,-sg*.50],12);
  oval(comb,m.blush,[sg*.078,1.35,.157],[.032,.076,.012],[0,0,-sg*.50],10);
  curve(comb,m.jadeLight,[[0,.963,.202],[sg*.08,1.025,.209],[sg*.11,1.099,.203],[sg*.05,1.118,.205],[0,1.07,.205]],.018,12);
 }
 for(const [xx,sz] of [[-.91,.89],[.95,.77]]){
  revolve(comb,m.porcelain,[[.054,.89],[.081,.89],[.12,1.04],[.12,1.07],[.104,1.08]],13,[xx,0,0],[sz,sz]);
  for(let i=0;i<7;i++){const a=i*2.399;
   oval(comb,m.leaf,[xx+Math.cos(a)*.065,1.12+.023*Math.cos(3*a),Math.sin(a)*.055],[.028,.10,.027],[Math.sin(a)*.68,0,-Math.cos(a)*.71],8);
  }
 }
 rabbitFigure(comb,m,-1.45,.90,0,.30,m.bone);
 for(const s of [-1,1]){const ear=oval(f,m.paleGold,[s*.09,2.12,-.73],[.058,.124,.038],[0,0,-s*.40],13);oval(f,m.plum,[s*.09,2.13,-.69],[.032,.082,.019],[0,0,-s*.40],10);}
}
function rug(g,m){
 const n=576,ring=[],pts=[],uv=[],idx=[];pts.push(0,.054,0);uv.push(.5,.5);
 for(let i=0;i<n;i++){
  const a=i*tau/n,rr=.985+.015*Math.cos(48*a),x=Math.cos(a)*rr,z=Math.sin(a)*rr;
  ring.push([x*3.22,.052,z*2.58]);pts.push(x*3.22,.054,z*2.58);uv.push(.5+x*.502,.5+z*.502);idx.push(0,(i+1)%n+1,i+1);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
 const r=point('玫瑰花瓣编织毯',[-.48,0,-.18]);g.add(r);r.scale.set(1.22,1,1.31);
 const textile=new T.MeshStandardMaterial({map:photograph('rose-medallion-rug'),roughness:.99,bumpMap:photograph('velvet',8),bumpScale:.006});
 put(r,geo,textile);const trim=m.thread;
 for(let i=0;i<48;i++){const start=i*12;curve(r,trim,Array.from({length:13},(_,k)=>ring[(start+k)%n]),.017,12);}
}
function table(g,m){
 const t=point('椭圆茶几和茶具',[-.48,.055,-.18]);t.scale.set(1.19,1.05,1.22);g.add(t);
 for(const s of [-1,1])for(const v of [-1,1]){
  const x=s*.84,z=v*.47;
  const line=[[x,.62,z],[x*.94,.49,z*.92],[x*1.06,.32,z*1.11],[x*1.1,.13,z*1.17],[x*1.038,.04,z*1.13]];
  curve(t,m.walnut,line,.074,18);
  oval(t,m.gold,[x*1.04,.054,z*1.13],[.090,.056,.078],[0,0,0],13);
  oval(t,m.oak,[x,.52,z],[.106,.15,.094],[0,0,-s*.14],14);
 }
 ellipse(t,m.walnut,0,.535,0,1.16,.74,.10);
 ellipse(t,m.oak,0,.613,0,1.36,.91,.095);
 ellipse(t,m.gold,0,.660,0,1.36,.91,.018);
 ellipse(t,m.oak,0,.679,0,1.34,.89,.035);
 const edging=Array.from({length:76},(_,i)=>[1.22*Math.cos(i*tau/75),.717,.79*Math.sin(i*tau/75)]);curve(t,m.paleGold,edging,.008,75);
 // Cut the grain across the board rather than wrapping the lathe's polar coordinates over the top.
 const tabletop=new T.CircleGeometry(1,72);tabletop.rotateX(-Math.PI/2);
 put(t,tabletop,m.oak,[0,.716,0],[1.28,1,.829]);
 const xx=-.64,zz=-.25;
 revolve(t,m.porcelain,[[.096,.715],[.124,.732],[.161,.831],[.144,.939],[.073,.997],[.065,1.047],[.088,1.068],[.081,1.082]],28,[xx,0,zz]); 
 for(let i=0;i<13;i++){const a=i*2.399,rr=.11+.085*Math.sin(i*1.72),h=1.32+.14*Math.sin(i*.90);const px=xx+rr*Math.cos(a),pz=zz+rr*Math.sin(a);
  rod(t,m.leaf,[xx,.98,zz],[px,h,pz],.008,.005,5);
  for(let j=0;j<4;j++)for(const sign of [-1,1])oval(t,i%4===0?m.plum:surface(0xa18bad,.91),[px+sign*.014,h+j*.020,pz],[.023,.035,.020],[.05,0,-sign*.32],7);
 }
 const plate=point('鎏金点心盘',[.32,.715,-.43]);t.add(plate);
 revolve(plate,m.porcelain,[[.001,.01],[.14,.01],[.235,.03],[.273,.058],[.265,.072],[.14,.038],[0,.034]],28); 
 for(const [x,z,c] of [[-.085,0,0xda9350],[.045,.086,0xd9a24e],[.073,-.085,0xeaa34c]]){
  oval(plate,surface(c,.66),[x,.109,z],[.079,.076,.078],[0,0,0],12);rod(plate,m.walnut,[x,.174,z],[x+.008,.198,z],.008,.004,6);
  oval(plate,m.leaf,[x+.024,.185,z],[.030,.008,.013],[0,.34,-.2],9);
 }
}
function entryFurniture(g,m){
 const stand=point("黄铜挂衣架",[-6.82,0,2.19]);g.add(stand);
 revolve(stand,m.walnut,[[.31,0],[.32,.08],[.20,.14],[.10,.25],[.055,.55],[.046,1.95],[.093,2.08],[.02,2.19]],28);
 for(let k=0;k<5;k++){
   const a=k*tau/5,h=1.61+(k%2)*.23,s=Math.sin(a),c=Math.cos(a);
   curve(stand,m.gold,[[0,h,0],[s*.16,h+.03,c*.16],[s*.27,h+.22,c*.27]],.031);
   bead(stand,m.gold,s*.27,h+.22,c*.27,.048,.052);
 }
 for(const [x,y,z,scale] of [[-3.62,.05,5.45,.93],[7.42,2.74,.08,.48],[-5.66,1.12,-6.10,.54]]){
   const pot=point("釉陶花盆",[x,y,z]);g.add(pot);pot.scale.setScalar(scale);
   revolve(pot,m.ivory,[[.16,0],[.21,.04],[.29,.32],[.31,.34],[.31,.39],[.24,.39]],24);
   oval(pot,m.walnut,[0,.37,0],[.25,.028,.25]);
   for(let k=0;k<19;k++){
     const a=k*2.399,r=.15+.15*Math.sin(k*2.4)**2,h=.54+.32*Math.cos(k*.9)**2;
     const xx=r*Math.sin(a),zz=r*Math.cos(a);
     rod(pot,m.leaf,[0,.36,0],[xx,h,zz],.009,.006,6);
     oval(pot,k%3?m.leaf:m.jadeLight,[xx,h,zz],[.063,.145,.029],[.42*Math.cos(a),a,-.57*Math.sin(a)],9);
   }
 }
}
function floorContact(g){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(64,64,.5,64,64,64);
 grad.addColorStop(0,'rgba(59,39,29,.55)');grad.addColorStop(.43,'rgba(63,43,33,.35)');grad.addColorStop(.82,'rgba(67,49,33,.105)');grad.addColorStop(1,'rgba(60,41,33,0)');
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 for(const [x,z,y,sx,sz,yaw] of [[2.29,3.23,.04,3.12,1.61,.16],[-.48,-.18,.059,1.70,1.05,0],[-2,-6.26,.032,1.93,.72,0],[1.28,-6.34,.031,1.32,.62,0]]){
   const mesh=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),mat);mesh.position.set(x,y,z);mesh.rotation.y=yaw;mesh.scale.set(sx,1,sz);mesh.renderOrder=2;g.add(mesh);
 }
}
function collapseBranches(g){for(const child of g.children)if(child.isGroup)collapseBranches(child);weld(g);}
export function makeSalonFurniture(){
 const g=point('兔兔城堡客厅家具'),m=finishes();addSalonJoinery(g,m);rug(g,m);sofa(g,m);table(g,m);entryFurniture(g,m);floorContact(g);collapseBranches(g);return g;
}
