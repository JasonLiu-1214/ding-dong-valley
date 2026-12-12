import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { point,put,oval,stroke,surface,revolve,rod,tau } from './sculpt.js';
export {T,point,put,oval,stroke,surface,revolve,rod,tau};
const textures=new Map();
export function photograph(name,repeat=1) {
 const key=name+repeat;if(textures.has(key))return textures.get(key);
 const image=new T.TextureLoader().load(import.meta.env.BASE_URL+'rebuilt/salon/'+name+'.webp');
 image.colorSpace=T.SRGBColorSpace;image.wrapS=image.wrapT=T.RepeatWrapping;image.repeat.set(repeat,repeat);image.anisotropy=4;textures.set(key,image);return image;
}
const wood=(color,matte=.59)=>new T.MeshStandardMaterial({map:photograph('wood',1.6),color,roughness:matte});
const cloth=(color,motif=false)=>new T.MeshPhysicalMaterial({map:photograph(motif?'brocade':'velvet',motif?2.5:3),bumpMap:photograph(motif?'brocade':'velvet',motif?2.5:3),bumpScale:motif?.014:.0055,color,sheen:.54,sheenColor:0xe9d0b4,sheenRoughness:.89,roughness:.93});
export function finishes(){
 return {oak:wood(0xbb8962),walnut:wood(0x795541),jade:wood(0x47766a),jadeLight:wood(0x789685),ivory:wood(0xe7c79d),dark:wood(0x4d4a38),gold:surface(0xc39254,.36,.42),paleGold:surface(0xe4c38c,.4,.34),rose:cloth(0xd49c8e,true),blush:cloth(0xdabaa6),peach:cloth(0xd1a493),plum:cloth(0xbd8c89,true),sage:cloth(0x9da999,true),thread:surface(0xdbb59d,.95),bone:surface(0xf4dec2,.45),leaf:surface(0x819268,.72),porcelain:surface(0xb9d0bf,.24),book:[0x456c66,0xab8573,0xc0a375,0x9a6865,0x829178].map(x=>surface(x,.85))};
}
export function cushion(g,mat,x,y,z,w,h,d,r,ax=0,ay=0,az=0){
 return put(g,new RoundedBoxGeometry(w,h,d,3,Math.min(r,w*.44,h*.44,d*.44)),mat,[x,y,z],[1,1,1],[ax,ay,az]);
}
export function curve(g,mat,p,r=.012,steps=22){return stroke(g,mat,p,r,steps,5)}
export function loop(g,mat,p,r=.012){curve(g,mat,[...p,p[0],p[1]],r,Math.min(72,p.length*2))}
export function plaque(g,mat,path,depth,x,y,z,b=.018){
 return put(g,new T.ExtrudeGeometry(path,{depth,curveSegments:14,bevelEnabled:!!b,bevelThickness:b,bevelSize:b,bevelSegments:2}),mat,[x,y,z]);
}
export function ellipse(g,mat,x,y,z,rx,rz,h){return revolve(g,mat,[[0,0],[.93,0],[1,h*.31],[1,h*.68],[.95,h],[0,h]],48,[x,y,z],[rx,rz]);}
export function outline(w,h,arch=0){
 const s=new T.Shape(),a=w/2,b=.06;s.moveTo(-a+b,0);s.quadraticCurveTo(-a,0,-a,b);s.lineTo(-a,h-arch-b);s.quadraticCurveTo(-a,h-arch+b,-a+.045,h-arch+.09);
 if(arch){s.bezierCurveTo(-a*.70,h+arch*.16,a*.70,h+arch*.16,a-.045,h-arch+.09)}else{s.lineTo(a-b,h);}
 s.quadraticCurveTo(a,h-arch+b,a,h-arch-b);s.lineTo(a,b);s.quadraticCurveTo(a,0,a-b,0);s.closePath();return s;
}
export function bead(g,mat,x,y,z,w,h,az=0){return oval(g,mat,[x,y,z],[w,h,w*.6],[0,0,az],10)}
export function panelDoor(g,m,x,y,z,w,h){
 plaque(g,m.jadeLight,outline(w,h),.058,x,y,z,.012);plaque(g,m.gold,outline(w-.057,h-.058),.025,x,y+.029,z+.066,.009);
 plaque(g,m.ivory,outline(w-.09,h-.091),.030,x,y+.046,z+.088,.009);
 for(const sign of [-1,1]){
  curve(g,m.gold,[[x+sign*w*.04,y+h*.21,z+.132],[x+sign*w*.07,y+h*.38,z+.142],[x+sign*w*.14,y+h*.47,z+.133]],.009,11);
  bead(g,m.gold,x+sign*w*.10,y+h*.38,z+.14,.023,.058,sign*.59);bead(g,m.jadeLight,x+sign*w*.13,y+h*.45,z+.139,.026,.052,-sign*.45);
 }
 for(const si of [-1,1])for(const sj of [-1,1]){
  const xx=x+si*w*.417,yy=y+h*(sj<0?.144:.855),dir=-si;
  curve(g,m.gold,[[xx,yy,z+.133],[xx+dir*w*.045,yy-sj*h*.014,z+.134],[xx+dir*w*.078,yy+sj*h*.026,z+.134],[xx+dir*w*.045,yy+sj*h*.039,z+.135]],.0065,8);
 }
 bead(g,m.gold,x+w*.28,y+h*.73,z+.148,.041,.042);
}
export function turnedLeg(g,m,x,y,z,h,wide=1){
 revolve(g,m.walnut,[[.055,0],[.098,.05],[.086,.10],[.055,.15],[.058,.21],[.110,.27],[.091,.33],[.070,.39],[.115,.45]],14,[x,y,z],[wide,wide]).scale.y=h/.45;
}
export function rabbitFigure(g,m,x,y,z,size,glaze=m.porcelain){
 const f=point('瓷兔摆件',[x,y,z]);f.scale.setScalar(size);g.add(f);
 oval(f,glaze,[0,.26,0],[.19,.26,.15],[0,0,0],14);oval(f,glaze,[0,.55,.02],[.19,.17,.15],[0,0,0],14);
 for(const s of [-1,1]){
  oval(f,glaze,[s*.077,.77,0],[.052,.15,.047],[.07,0,-s*.19],12);
  oval(f,m.blush,[s*.078,.78,.042],[.020,.082,.012],[.08,0,-s*.19],9);
  oval(f,m.dark,[s*.077,.57,.148],[.019,.024,.009],[0,0,0],8);
  oval(f,glaze,[s*.105,.064,.082],[.093,.068,.107],[0,0,0],10);
 }bead(f,m.gold,0,.51,.176,.025,.018);return f;
}
export function boundBook(g,m,x,y,z,w,h,d,i,tilt=0){
 const b=point('烫金书脊',[x,y,z]);b.rotation.z=tilt;g.add(b);
 cushion(b,m.book[i%m.book.length],0,h/2,0,w,h,d,.015);
 cushion(b,m.bone,0,h-.014,-.01,w*.69,.018,d*.86,.005);
 for(const f of [.14,.78,.85])cushion(b,m.gold,0,h*f,d*.502,w*.84,.008,.005,.001);
 oval(b,m.gold,[0,h*.50,d*.51],[w*.17,h*.042,.003],[0,0,0],7);
}
