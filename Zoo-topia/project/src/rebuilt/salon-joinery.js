import {T,point,oval,put,curve,bead,plaque,outline,surface,panelDoor,cushion,revolve,boundBook,rabbitFigure,turnedLeg} from './salon-craft.js';

function cabinetBoard(g,mat,x,y,z,w,h,d) {return cushion(g,mat,x,y,z,w,h,d,Math.min(.075,h*.25));}
function crown(g,m,x,y,z,scale) {
 const c=point('黄铜小王冠',[x,y,z]);c.scale.setScalar(scale);g.add(c);
 const shape=new T.Shape();shape.moveTo(-.32,.02);shape.lineTo(-.42,.37);shape.lineTo(-.17,.22);shape.lineTo(0,.48);shape.lineTo(.18,.22);shape.lineTo(.41,.37);shape.lineTo(.31,.02);shape.closePath();
 plaque(c,m.gold,shape,.055,0,0,0);cushion(c,m.paleGold,0,.055,.062,.71,.105,.076,.035);
 for(const [dx,dy] of [[-.42,.38],[0,.48],[.41,.38]])bead(c,m.paleGold,dx,dy,.036,.052,.052);
}
function tv(g,m){
 const f=point('弧面收纳电视柜',[-2,0,-6.26]);g.add(f);
 const w=3.48;
 for(const dx of [-1.46,1.46])for(const dz of [-.25,.27])turnedLeg(f,m,dx,.035,dz,.24,.80);
 cabinetBoard(f,m.jade,0,.19,0,w,.18,.97);cabinetBoard(f,m.walnut,0,.67,-.41,w-.13,.9,.1);
 cabinetBoard(f,m.jade,0,.31,.01,w-.08,.15,.89);cabinetBoard(f,m.jade,0,1.09,.01,w+.04,.15,.99);
 cabinetBoard(f,m.gold,0,1.148,.01,w+.07,.036,1.00);cabinetBoard(f,m.jadeLight,0,1.206,.01,w+.10,.11,1.04);
 for(const dx of [-1.64,-.65,.65,1.64])cabinetBoard(f,m.jade,dx,.70,0,.12,.79,.83);
 for(const dx of [-1.13,1.13])panelDoor(f,m,dx,.37,.442,.88,.66);
 cabinetBoard(f,m.jadeLight,0,.66,.01,1.20,.073,.84);
 const speaker=surface(0x393b34,.82);
 for(const [yy,width] of [[.424,.92],[.77,1.02]]){
  cabinetBoard(f,speaker,0,yy,.22,width,.13,.36);
  bead(f,m.paleGold,width*.38,yy,.412,.025,.025);
  for(let j=0;j<7;j++)cabinetBoard(f,m.dark,-.23+j*.07,yy,.407,.012,.063,.006);
 }
 for(const a of [-1,1]){
  rabbitFigure(f,m,a*1.37,1.265,0,.40,a<0?m.bone:m.porcelain);
  const sprout=revolve(f,m.blush,[[.079,0],[.084,.03],[.121,.14],[.127,.16],[.104,.162]],14,[a*1.05,1.265,.16]);
  for(let j=0;j<5;j++){const angle=j*1.26;oval(f,m.leaf,[a*1.05+Math.sin(angle)*.079,1.47,.16+Math.cos(angle)*.073],[.03,.1,.027],[Math.cos(angle)*.74,0,Math.sin(angle)*.74],9);}
 }
 const casing=surface(0x3f3631,.40,.16);
 cabinetBoard(f,casing,0,1.34,-.06,.63,.07,.36);cabinetBoard(f,casing,0,1.45,-.11,.12,.22,.13);
 cushion(f,casing,0,2.09,-.08,2.20,1.33,.102,.066);
 const screenCanvas=document.createElement('canvas');screenCanvas.width=400;screenCanvas.height=220;const ctx=screenCanvas.getContext('2d'),grad=ctx.createLinearGradient(0,0,382,260);grad.addColorStop(0,'#333731');grad.addColorStop(.46,'#171f22');grad.addColorStop(1,'#252727');ctx.fillStyle=grad;ctx.fillRect(0,0,400,220);ctx.fillStyle='rgba(202,211,185,.042)';
 for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(25+i*23,3);ctx.lineTo(42+i*23,3);ctx.lineTo(119+i*23,108);ctx.lineTo(102+i*23,108);ctx.fill();}
 const tex=new T.CanvasTexture(screenCanvas);tex.colorSpace=T.SRGBColorSpace;const glass=new T.MeshStandardMaterial({map:tex,roughness:.24,metalness:.16});
 glass.userData.salonTV=true;
 put(f,new T.PlaneGeometry(2.106,1.229),glass,[0,2.1,-.022]);
 bead(f,m.gold,0,1.46,-.014,.025,.009);crown(f,m,0,2.82,-.39,.82);
}
function bookcase(g,m,side=false){
 const f=point('拱形藏书柜',[1.28,0,-6.34]);g.add(f);
 if(side){f.position.set(7.52,0,.21);f.rotation.y=-Math.PI/2;f.scale.set(.75,.81,.9);}
 const w=2.38;
 plaque(f,m.walnut,outline(w,3.29,.76),.10,0,.08,-.34,.025);
 const rim=outline(w,3.37,.78),hole=outline(w-.25,3.20,.70);
 const holePoints=hole.getPoints(48).map(p=>new T.Vector2(p.x,p.y+.035));rim.holes=[new T.Path(holePoints)];
 plaque(f,m.jade,rim,.62,0,.06,-.31,.018);
 const edge=outline(w-.045,3.36,.77).getSpacedPoints(90).map(p=>[p.x,p.y+.06,.325]);
 curve(f,m.paleGold,edge,.018,100);
 cabinetBoard(f,m.jade,0,.14,.05,w+.10,.19,.77);
 for(const y of [.25,1.04,1.68,2.35,2.88]) {
  let width=w-.07;if(y>2.65)width=w-.27;
  cabinetBoard(f,m.jadeLight,0,y,.015,width,.093,.71);cabinetBoard(f,m.gold,0,y+.039,.35,width,.017,.018);
 }
 for(const xx of [-.56,.56])panelDoor(f,m,xx,.28,.34,1.02,.65);
 for(const [yy,n,xx] of [[1.1,4,-.88],[1.73,3,-.92],[2.40,4,.16]])for(let j=0;j<n;j++)
  boundBook(f,m,xx+j*.127,yy,.105,.108,(.37+.10*Math.sin(j*2.4+yy)**2),.30,j+Math.floor(yy*3),j===n-1?-.15:0);
 for(const [xx,y,mat] of [[.71,1.085,m.porcelain],[-.85,2.405,m.blush],[.83,2.405,m.ivory]]){
  revolve(f,mat,[[.10,0],[.14,.035],[.16,.18],[.147,.26],[.095,.29],[.093,.331],[.108,.341]],19,[xx,y,.11]);
  revolve(f,m.gold,[[.149,0],[.153,.012]],19,[xx,y+.20,.11]);
 }
 // A glazed field guide, two specimen jars and a tiny porcelain hare fill the deeper shelves.
 const frame=point('小幅花卉插画',[.09,1.37,.17]);frame.rotation.z=-.08;f.add(frame);
 cushion(frame,m.gold,0,0,0,.42,.50,.067,.034);cushion(frame,m.bone,0,0,.038,.35,.42,.027,.022);
 for(let i=0;i<3;i++){const a=i*2.2;curve(frame,m.leaf,[[0,-.15,.062],[.035*Math.sin(a),-.026,.065],[.094*Math.sin(a),.12*Math.cos(a),.066]],.008,7);bead(frame,m.rose,.094*Math.sin(a),.12*Math.cos(a),.069,.030,.029);}
 rabbitFigure(f,m,.51,1.735,.123,.55,m.bone);
 for(const x of [-.18,.09]){revolve(f,m.porcelain,[[.065,0],[.095,.04],[.094,.16],[.075,.18],[.075,.22]],15,[x,1.735,.15]);cushion(f,m.gold,x,1.972,.15,.15,.04,.14,.015);}
 // A low tea set and two stacked, hand-bound volumes break the upright rhythm.
 const cream=m.bone,blue=m.jadeLight;
 for(const [x,y,z] of [[-.42,2.40,.11],[.07,2.40,.14]]){
  revolve(f,cream,[[0,0],[.081,.005],[.107,.096],[.099,.122],[.081,.124],[.066,.064]],17,[x,y,z]);
  curve(f,blue,[[x+.082,y+.103,z],[x+.139,y+.112,z],[x+.15,y+.071,z],[x+.106,y+.041,z]],.012,10);
 }
 const potAt=point('镶花小茶壶',[-.16,2.405,.125]);f.add(potAt);
 revolve(potAt,m.porcelain,[[.065,0],[.12,.046],[.123,.115],[.075,.163],[.084,.169],[.065,.187],[.025,.196]],20);
 curve(potAt,m.porcelain,[[-.104,.077,0],[-.16,.104,0],[-.181,.16,0],[-.201,.17,0]],.026,12);
 curve(potAt,m.jadeLight,[[.096,.130,0],[.173,.159,0],[.185,.088,0],[.1,.047,0]],.015,12);bead(potAt,m.gold,0,.205,0,.026,.018);
 for(let i=0;i<2;i++){
  const b=point('横放的藏书',[.73,2.952+i*.084,.01]);b.rotation.y=.08-i*.16;f.add(b);
  cushion(b,m.book[i+2],0,.037,0,.53,.08,.32,.011);cushion(b,m.bone,0,.038,.162,.48,.044,.017,.004);
 }
 crown(f,m,0,3.42,-.22,.36);
}
export function addSalonJoinery(g,m){tv(g,m);bookcase(g,m);bookcase(g,m,true);}
