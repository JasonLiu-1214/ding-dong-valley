import * as T from 'three';
import {designedRabbit, hasDesignedRabbit} from './rebuilt/rabbit-family.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {vec,tau,point,seeded,surface,put,oval,stroke,tapered,plaque,weld} from './rebuilt/sculpt.js';

const clamp=T.MathUtils.clamp, smooth=T.MathUtils.smoothstep;
const ochre=surface(0xc99850,.37,.48), mouth=surface(0x492a2c,.73), tongue=surface(0xdf8a89,.59);
const coffee=surface(0x432d2c,.46), lashes=surface(0x462f2f,.60), thread=surface(0xe5c397,.88);
const parchment=surface(0xffefd6,.8), noseLeather=surface(0xbe837c,.64), cocoa=surface(0x885c46,.73);
const sheen=new T.MeshBasicMaterial({color:0xfff9e8});
let micro,irisArt;
function tactileMap(){
 if(micro)return micro;const w=160,h=160,rand=seeded(3347),height=new Float32Array(w*h);
 for(let i=0;i<w*h;i++)height[i]=.47+rand()*.065;
 function mark(x,y,delta){
   const ix=(Math.floor(x)%w+w)%w,iy=(Math.floor(y)%h+h)%h;
   height[iy*w+ix]+=delta;
 }
 for(let i=0;i<8800;i++){
   const x=rand()*w,y=rand()*h,a=1.16+.22*Math.sin(x*tau/w)+.15*Math.cos(y*tau/h)+(rand()-.5)*.29;
   const len=2.7+rand()*6,grain=(rand()-.23)*.078;
   for(let j=0;j<len;j++){
     const u=j/len;mark(x+Math.cos(a)*j+u*u*.8,y+Math.sin(a)*j,grain*Math.sin(u*Math.PI));
   }
 }
 const bytes=new Uint8Array(w*h*4);
 for(let i=0;i<height.length;i++){const v=clamp(Math.round(height[i]*255),0,255);bytes.set([v,v,v,255],i*4);}
 micro=new T.DataTexture(bytes,w,h);micro.wrapS=micro.wrapT=T.RepeatWrapping;micro.repeat.set(4.5,3.24);
 micro.magFilter=T.LinearFilter;micro.minFilter=T.LinearMipmapLinearFilter;micro.generateMipmaps=true;micro.needsUpdate=true;
 return micro;
}
function irisTexture(){
 if(irisArt)return irisArt;const size=160,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const xx=(x+.5)/size*2-1,yy=(y+.5)/size*2-1,r=Math.hypot(xx,yy),a=Math.atan2(yy,xx);
  const pupil=1-smooth(r,.51,.58),rim=smooth(r,.75,.98),f=clamp((Math.sin(a*41+Math.sin(a*7)*2)+Math.sin(a*71+r*3))*.11+.27,0,1);
  const lit=.81+.53*Math.max(0,-yy),c=[(99+f*75)*lit,(54+f*58)*lit,(34+f*34)*lit];
  for(let k=0;k<3;k++)c[k]=T.MathUtils.lerp(T.MathUtils.lerp(c[k],[45,28,25][k],rim),[29,21,23][k],pupil);
  data.set([...c.map(Math.round),255],(y*size+x)*4);
 }
 irisArt=new T.DataTexture(data,size,size,T.RGBAFormat);irisArt.colorSpace=T.SRGBColorSpace;irisArt.needsUpdate=true;
 irisArt.magFilter=T.LinearFilter;irisArt.minFilter=T.LinearMipmapLinearFilter;irisArt.generateMipmaps=true;return irisArt;
}
const plushManager=new T.LoadingManager();
export const plushMapsReady=new Promise(resolve=>{plushManager.onLoad=resolve;});
const plushLoader=new T.TextureLoader(plushManager);
function furMaterial(name,repeatX,repeatY,relief){
 function map(type){
   const texture=plushLoader.load(import.meta.env.BASE_URL+'rebuilt/plush/'+name+'-'+type+'.webp');
   texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(repeatX,repeatY);texture.anisotropy=4;
   if(type==='color')texture.colorSpace=T.SRGBColorSpace;
   return texture;
 }
 return new T.MeshPhysicalMaterial({vertexColors:true,map:map('color'),normalMap:map('normal'),
   normalScale:new T.Vector2(relief,relief),roughness:.92,sheen:.93,sheenColor:0xffe5c7,sheenRoughness:.85});
}
const furMat=furMaterial('fleece',3.2,1.65,.42),tailMat=furMaterial('teddy',1.16,.79,.62);
function shapeBody(group,mat,fn,color,steps=48,rows=34){
 const geom=new T.SphereGeometry(1,steps,rows),pos=geom.attributes.position,col=[];
 for(let i=0;i<pos.count;i++){
  const n=vec().fromBufferAttribute(pos,i),v=fn(n),c=color(n,v);pos.setXYZ(i,v.x,v.y,v.z);col.push(c.r,c.g,c.b);
 }
 geom.setAttribute('color',new T.Float32BufferAttribute(col,3));geom.computeVertexNormals();return put(group,geom,mat);
}
const faceHeight=.275;
function cheekWidth(ny){
 return .309*(1-.072*ny-.055*ny*ny+.047*Math.exp(-((ny+.32)**2)/.065));
}
function headSurface(n){
 const x=n.x*cheekWidth(n.y),y=n.y*faceHeight;
 const cheeks=.049*Math.exp(-((Math.abs(x)-.131)**2/.0036+(y+.068)**2/.0031));
 const muzzle=.062*Math.exp(-((Math.abs(x)-.047)**2/.0018+(y+.084)**2/.0013));
 return vec(x,y,n.z*.256+Math.max(0,n.z)*(cheeks+muzzle));
}
function frontAt(x,y){
 const ny=clamp(y/faceHeight,-.995,.995),nx=x/cheekWidth(ny);
 return headSurface(vec(nx,ny,Math.sqrt(Math.max(.002,1-nx*nx-ny*ny)))).z;
}
// A sampled patch follows both rounded muzzle pads, including its interior.
function muzzlePatch(head,material,halfWidth,heightAt,depth,offset=0){
 const xyz=[],uv=[],indices=[],columns=30,rows=6;
 for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
   const u=2*i/columns-1,x=offset+u*halfWidth,v=j/rows;
   const [bottom,top]=heightAt(u),y=T.MathUtils.lerp(bottom,top,v);
   xyz.push(x,y,frontAt(x,y)+depth);uv.push(i/columns,v);
   const k=j*(columns+1)+i;
   if(i&&j)indices.push(k-columns-2,k-columns-1,k,k-columns-2,k,k-1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();const mesh=put(head,g,material);mesh.castShadow=false;
}
function nestEye(lid,head){
 head.updateMatrixWorld(true);
 lid.traverse(m=>{
  if(!m.isMesh)return;const m2lid=lid.matrixWorld.clone().invert().multiply(m.matrixWorld),lid2head=head.matrixWorld.clone().invert().multiply(lid.matrixWorld);
  const head2m=head.matrixWorld.clone().invert().multiply(m.matrixWorld).invert(),geo=m.geometry.clone(),attr=geo.attributes.position;
  const v=vec();for(let i=0;i<attr.count;i++){
   v.fromBufferAttribute(attr,i).applyMatrix4(m2lid);const depth=v.z;v.applyMatrix4(lid2head);
   v.z=frontAt(v.x,v.y)+depth*.76+.003;v.applyMatrix4(head2m);attr.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeVertexNormals();m.geometry=geo;
 });
}
// Curved guard hairs rise through the undercoat and comb back along the surface.
const guardHair = new T.MeshStandardMaterial({
 vertexColors:true,side:T.DoubleSide,roughness:.96,transparent:true,opacity:.49,depthWrite:false,forceSinglePass:true
});
guardHair.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
   '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
};
function fuzz(group,fn,color,seed,count,densityGate,length,kind){
 const rng=seeded(seed),verts=[],normals=[],colors=[],indices=[];
 for(let i=0;i<count;i++){
   const y=rng()*2-1,a=tau*rng(),rad=Math.sqrt(1-y*y),n=vec(rad*Math.sin(a),y,rad*Math.cos(a));
   if(!densityGate(n))continue;
   const p=fn(n),coat=color(n,p);
   const flow=kind==='ear'?vec(n.x*.14,.85,-.23):vec(n.x*.40,-.78,-.36);
   flow.addScaledVector(n,-flow.dot(n)).normalize();
   const side=n.clone().cross(flow).normalize();
   flow.addScaledVector(side,(rng()-.5)*.58).normalize();
   const h=length*(.48+rng()*.92)*(kind==='head'&&n.z>.67?.53:1);
   const width=.00075+rng()*.00085,shade=.83+rng()*.17;
   const base=p.clone().addScaledVector(n,-.0004),start=verts.length/3;
   for(const [t,w] of [[0,-1],[0,1],[.48,-.63],[.48,.63],[1,0]]){
     const v=base.clone().addScaledVector(n,h*(t*.97-.44*t*t))
       .addScaledVector(flow,h*(.19*t+.74*t*t)).addScaledVector(side,w*width);
     verts.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);
     const brightness=shade+.16*t;
     colors.push(coat.r*brightness,coat.g*brightness,coat.b*brightness);
   }
   indices.push(start,start+1,start+2,start+2,start+1,start+3,start+2,start+3,start+4);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);
 const mesh=put(group,geo,guardHair);mesh.castShadow=false;
}
function eye(side){
 const eye=point('眼睑'),irisRoot=point('虹膜'),white=surface(0xffedda,.38),r=.065;
 oval(eye,white,[0,-.001,0],[.079,.088,.029],[0,0,-side*.07],32);
 const pts=[],norm=[],uv=[],idx=[];
 for(let j=0;j<=8;j++)for(let i=0;i<=48;i++){
  const u=j/8,a=i/48*tau,x=Math.cos(a)*r*u,y=Math.sin(a)*.076*u,z=.032+.012*(1-u*u);
  pts.push(x,y,z);norm.push(0,0,1);uv.push(.5+.5*u*Math.cos(a),.5+.5*u*Math.sin(a));
  const k=j*49+i;if(j&&i)idx.push(k-50,k-1,k,k-50,k,k-49);
 }
 const disk=new T.BufferGeometry();disk.setAttribute('position',new T.Float32BufferAttribute(pts,3));disk.setAttribute('normal',new T.Float32BufferAttribute(norm,3));disk.setAttribute('uv',new T.Float32BufferAttribute(uv,2));disk.setIndex(idx);
 put(irisRoot,disk,new T.MeshPhysicalMaterial({map:irisTexture(),roughness:.24,clearcoat:.9,clearcoatRoughness:.135}));
 oval(irisRoot,sheen,[-.018,.030,.043],[.016,.019,.004],undefined,16);
 oval(irisRoot,sheen,[.018,-.016,.044],[.0063,.0075,.0025],undefined,10);
 oval(irisRoot,surface(0xdcae88,.38),[.027,-.047,.039],[.007,.003,.002],undefined,9);
 irisRoot.position.x=-side*.008;eye.add(irisRoot);
 const corner=.073*side;
 tapered(eye,lashes,[[corner*.94,-.023,.012],[corner,.034,.020],[corner*.58,.074,.017],[0,.085,.013],[-corner*.63,.062,.011],[-corner,.013,.006]],
   [.0012,.0051,.0068,.0062,.0034,.0005],7,23);
 for(let i=0;i<2;i++)tapered(eye,lashes,[[side*(.065-i*.007),.045+i*.012,.017],[side*(.082-i*.003),.052+i*.013,.014],[side*(.087-i*.003),.064+i*.015,.01]],[.002,.0019,.00015],5,7);
 return {eye,iris:irisRoot};
}
function makeFace(base,detail){
 const head=point('脸颊与后脑'),cheek=new T.Color('#eaa397'),baseShadow=base.clone().multiplyScalar(.89);
 const pigment=(n,p)=>{
  const face=base.clone().lerp(baseShadow,Math.max(0,-n.y)*.38);
  const blush=n.z>0?.78*Math.exp(-((Math.abs(p.x)-.175)**2/.0035+(p.y+.074)**2/.0014)):0;
  const muzzle=n.z>0?Math.exp(-((Math.abs(p.x)-.055)**2/.004+(p.y+.086)**2/.0021)):0;
  return face.lerp(cheek,blush).lerp(parchment.color,muzzle*.29);
 };
 shapeBody(head,furMat,headSurface,pigment,detail?64:38,detail?44:26);
 if(detail)fuzz(head,headSurface,pigment,724,18800,n=>n.z<.67||n.y>.36||Math.abs(n.x)>.57,.012,'head');
 if(detail){
   // Three overlapping, swept locks follow the parting between the ears.
   for(const [x,angle,size] of [[-.045,-.55,.78],[-.018,-.29,1],[.014,.13,.65]]){
     shapeBody(head,furMat,n=>{
       const t=(n.y+1)*.5,narrow=1-.70*t;
       return vec(x+.030*size*n.x*narrow+angle*.08*t*t,
         .246+size*.046*t,.074+.022*n.z*narrow-.053*t*t);
     },()=>base,19,14);
   }
 }
 const eyes=[],ears=[];
 for(const sign of [-1,1]){
  const {eye:lid,iris}=eye(sign);lid.position.set(sign*.129,.021,.232);lid.rotation.y=sign*.42;lid.rotation.z=-sign*.048;
  lid.scale.set(.90,.84,1);head.add(lid);nestEye(lid,head);eyes.push({lid,iris,sign});
  const brow=[[.084,.119],[.108,.131],[.134,.135],[.149,.128]].map(([x,y])=>[sign*x,y,frontAt(sign*x,y)+.003]);
  tapered(head,surface(0x98786b,.91),brow,[.0007,.0035,.0031,.0003],7,14);
  const e=point('绒耳');e.position.set(sign*.108,.201,-.017);head.add(e);ears.push(e);
  const inner=new T.Color(0xe9a6a4),soft=new T.Color(0xf8cfc5),shadow=new T.Color(0xdb9b97);
  const region=n=>Math.sqrt((n.x/.68)**2+((n.y-.075)/.81)**2);
  const earSurface=n=>{
    const innerDepth=n.z>0?(1-smooth(region(n),.43,1.13))*.028:0;
    const t=(n.y+1)*.5,cup=smooth(t,.14,.9);
    return vec(n.x*.085*(.82+.32*t)+sign*(.018*cup+.012*t*t),(n.y+1)*(sign>0?.220:.209),n.z*.06-innerDepth-.040*t*t+sign*.007*n.x*cup);

  };
  const earTint=n=>{
    const border=region(n);
    return n.z>0?base.clone().lerp(soft,(1-smooth(border,.86,1.10))*.91).lerp(inner,(1-smooth(border,.50,.9))*.95).lerp(shadow,(1-smooth(border,.18,.60))*.34):base.clone();
  };
  shapeBody(e,furMat,earSurface,earTint,detail?42:27,detail?36:22);
  if(detail)fuzz(e,earSurface,earTint,770+sign,3000,n=>!(n.z>.68&&region(n)<.86),.008,'ear');
  e.rotation.z=-sign*(sign===1?.24:.164);e.rotation.x=-.10;
 }
 const noseGeo=new T.SphereGeometry(1,28,20),np=noseGeo.attributes.position;
 for(let i=0;i<np.count;i++){const x=np.getX(i),y=np.getY(i),z=np.getZ(i);np.setXYZ(i,x*(.030+.010*y),.021*y+.005*x*x,.014*z);}
 noseGeo.computeVertexNormals();put(head,noseGeo,noseLeather,[0,-.055,frontAt(0,-.055)+.003]);
 const smileTop=u=>-.091+.010*u*u;
 muzzlePatch(head,mouth,.039,u=>[smileTop(u)-.023*(1-u*u),smileTop(u)],.003);
 for(const s of [-1,1]){
   muzzlePatch(head,parchment,.0067,u=>{
     const top=smileTop((s*.0071+u*.0067)/.039)-.0004;
     return [top-.0064+.0016*u*u,top];
   },.0046,s*.0071);
 }
 muzzlePatch(head,tongue,.014,u=>[-.112+.004*u*u,-.106+.0005*u*u],.0044);
 const cleft=[-.071,-.079,-.085,-.091].map(y=>[0,y,frontAt(0,y)+.0035]);
 stroke(head,surface(0xbe927f,.84),cleft,.0013,8,5);
 if(detail)for(const s of [-1,1])for(const [dx,dy] of [[.136,-.062],[.149,-.067],[.142,-.074]]){
   const x=s*dx,y=dy,p=vec(x,y,frontAt(x,y));
   oval(head,surface(0xca9a87,.9),[x,y,p.z+.00045],[.002,.0017,.001],undefined,7);
 }
 if(detail)for(const side of [-1,1]){
   // Two tapered guard hairs catch the light at the silhouette of the cheek.
   for(const [y,lift] of [[-.080,.005],[-.094,-.008]]){
     const x=side*.155,z=frontAt(x,y);
     tapered(head,surface(0xe0c8af,.88),[[x,y,z+.002],[side*.209,y+lift+.003,z+.014],[side*.255,y+lift*1.8+.009,z+.011]],[.00105,.00072,.00012],5,12);
   }
 }
 weld(head);return {head,eyes,ears};
}

const coats=new Map();
function textiles(tone){
 const key=new T.Color(tone).getHex();if(coats.has(key))return coats.get(key);
 const map=tactileMap(),tint=new T.Color(tone),hsl={};tint.getHSL(hsl);
 const cloth=new T.MeshPhysicalMaterial({color:tint,roughness:.91,sheen:.81,sheenColor:tint.clone().lerp(new T.Color(0xffffff),.31),sheenRoughness:.76,bumpMap:map,bumpScale:.00075});
 const edge=surface(tint.clone().offsetHSL(.006,-.02,.053).getHex(),.83),dark=surface(tint.clone().offsetHSL(0,.02,-.086).getHex(),.87);
 const set={cloth,edge,dark};coats.set(key,set);return set;
}
const profiles=[[.203,.187,.137],[.212,.212,.144],[.228,.217,.148],[.262,.209,.149],[.314,.190,.143],[.369,.165,.133],[.396,.161,.13],[.457,.169,.142],[.526,.177,.145],[.567,.169,.132],[.596,.142,.101],[.611,.118,.084]];
function coatXYZ(y,angle){
 let j=0;while(j+2<profiles.length&&y>profiles[j+1][0])j++;
 const u=clamp((y-profiles[j][0])/(profiles[j+1][0]-profiles[j][0]),0,1);
 const rx=T.MathUtils.lerp(profiles[j][1],profiles[j+1][1],u),rz=T.MathUtils.lerp(profiles[j][2],profiles[j+1][2],u);
 const folds=(.004+.008*(1-smooth(y,.25,.431)))*Math.cos(angle*9+(y-.2)*3.6)+.0035*Math.sin(angle*5-y*13);
 return vec(Math.sin(angle)*(rx+folds),y+.0038*(1-smooth(y,.24,.38))*Math.cos(angle*5),Math.cos(angle)*(rz+folds)+.008);
}
function tunic(group,fabric,detail){
 const xyz=[],uv=[],colors=[],idx=[],n=detail?80:42,h=detail?30:18;
 for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
  const a=i/n*tau,p=coatXYZ(.203+j/h*(.611-.203),a);xyz.push(...p.toArray());uv.push(i/n,j/h);
  const fold=.5+.5*Math.cos(9*a+(p.y-.20)*3.6),underBelt=Math.exp(-((p.y-.373)**2)/.000105),shade=.88+.12*fold-.088*underBelt;
  colors.push(shade*.99,shade,shade*.99);
  const k=j*(n+1)+i;if(i&&j)idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
 }
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.setIndex(idx);geom.computeVertexNormals();const woven=fabric.cloth.clone();woven.vertexColors=true;put(group,geom,woven);
 for(const y of [.216,.231,.383]){
  const pts=Array.from({length:65},(_,i)=>coatXYZ(y,i/64*tau).multiply(vec(1.006,1,1.008)));
  stroke(group,y===.383?cocoa:fabric.edge,pts,y===.383?.0075:.0031,64,6);
 }
 for(const s of [-1,1]){
  const pos=[],idx=[],uv=[];
  for(let r=0;r<=6;r++)for(let k=0;k<=16;k++){
   const u=k/16,v=r/6,upper=.568+.025*u+.011*Math.sin(u*Math.PI),lower=.564+.018*u-.061*Math.sin(u*Math.PI);
   const y=T.MathUtils.lerp(lower,upper,v),angle=s*(.024+.79*u),q=coatXYZ(y,angle);
   q.x*=1.028;q.z+=.0065+.0025*Math.sin(v*Math.PI);pos.push(...q.toArray());uv.push(u,v);
   const index=r*17+k;if(r&&k)idx.push(index-18,index-17,index,index-18,index,index-1);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  parchment.side=T.DoubleSide;put(group,geo,parchment);
 }
 const seam=[];
 for(let j=0;j<15;j++){const y=.254+j/14*.304,p=coatXYZ(y,.045);p.z+=.0045;seam.push(p);}
 stroke(group,fabric.dark,seam,.0026,18,5);
 for(const y of [.547,.498,.448]){const p=coatXYZ(y,.056);oval(group,ochre,[p.x,y,p.z+.007],[.010,.011,.004],undefined,10);}
 if(detail)for(let i=0;i<62;i++){
  const a=i/62*tau,b=a+.032,pa=coatXYZ(.237,a),pb=coatXYZ(.237,b);
  pa.x*=1.005;pa.z*=1.005;pb.x*=1.005;pb.z*=1.005;stroke(group,thread,[pa,pa.clone().lerp(pb,.5),pb],.00085,3,4);
 }
}
function softBox(g,mat,p,size,r=.02){
 const geo=new RoundedBoxGeometry(...size,3,r);return put(g,geo,mat,p);
}
const leather=surface(0x91664f,.66),warmLeather=surface(0xa97451,.71),leatherEdge=surface(0x694b3d,.72);
for(const hide of [leather,warmLeather,leatherEdge]){hide.bumpMap=tactileMap();hide.bumpScale=.0015;}
function strap(group,points,width,color){
 const curve=new T.CatmullRomCurve3(points.map(p=>vec(...p)));
 const xyz=[],idx=[],uv=[];
 for(let i=0;i<=28;i++){
  const p=curve.getPoint(i/28),d=curve.getTangent(i/28);
  const outward=vec(p.x/.18,0,(p.z-.005)/.14).normalize();if(outward.lengthSq()<.1)outward.z=1;
  const side=vec().crossVectors(d,outward).normalize();
  xyz.push(...p.clone().addScaledVector(side,-width/2).toArray(),...p.clone().addScaledVector(side,width/2).toArray());
  uv.push(0,i/28,1,i/28);if(i){const k=2*i;idx.push(k-2,k-1,k,k-1,k+1,k);}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
 color.side=T.DoubleSide;put(group,geo,color);
}
function packModel(group,detail){
 for(const s of [-1,1]){
  const track=[[s*.081,.505,-.169],[s*.115,.578,-.102],[s*.12,.600,-.012],[s*.122,.573,.076],[s*.124,.515,.114],[s*.143,.448,.100],[s*.154,.392,.059],[s*.166,.372,-.032],[s*.136,.363,-.138],[s*.103,.373,-.176]];
  strap(group,track,.027,leather);
  if(detail)for(let j=2;j<7;j++)stroke(group,thread,[track[j],vec(...track[j]).lerp(vec(...track[j+1]),.26)],.0009,3,4);
 }
 const p=point('双扣皮书包',[0,.416,-.165]);p.rotation.x=-.105;group.add(p);
 softBox(p,leatherEdge,[0,0,0],[.263,.197,.082],.040);
 softBox(p,warmLeather,[0,.003,-.025],[.251,.184,.066],.032);
 const flap=new T.Shape();flap.moveTo(-.126,.059);flap.bezierCurveTo(-.114,.108,.114,.108,.126,.059);flap.lineTo(.122,-.010);flap.bezierCurveTo(.122,-.044,.087,-.055,.066,-.055);flap.lineTo(-.072,-.055);flap.bezierCurveTo(-.105,-.051,-.122,-.041,-.125,-.017);flap.closePath();
 plaque(p,leather,flap,.009,[0,.012,-.057],[1,1,1],[0,Math.PI,0],.005);
 const edging=[[-.111,.065,-.071],[-.114,.004,-.074],[-.095,-.026,-.075],[0,-.036,-.076],[.095,-.026,-.075],[.114,.004,-.074],[.111,.065,-.071]];
 stroke(p,leatherEdge,edging,.0033,22,5);
 for(const s of [-1,1]){
  softBox(p,warmLeather,[s*.069,-.032,-.071],[.027,.079,.012],.006);
  const x=s*.069,zz=-.081;stroke(p,ochre,[[x-.016,-.027,zz],[x+.016,-.027,zz],[x+.016,-.045,zz],[x-.016,-.045,zz],[x-.016,-.027,zz]],.0033,12,6);
  oval(p,ochre,[x,-.063,-.079],[.005,.005,.0025],undefined,8);
 }
 stroke(p,leather,[[ -.047,.09,-.016],[-.042,.127,-.019],[0,.139,-.021],[.043,.128,-.018],[.047,.09,-.016]],.009,20,7);
 if(detail)for(let j=0;j<24;j++){
  const spline=new T.CatmullRomCurve3(edging.map(q=>vec(...q))),a=spline.getPointAt(j/24),b=spline.getPointAt((j+.42)/24);
  a.z-=.001;b.z-=.001;stroke(p,thread,[a,a.clone().lerp(b,.5),b],.0009,3,4);
 }
 weld(p);return p;
}
const pawFurs=new Map();
function limbTint(base){
 const key=base.getHex();
 if(!pawFurs.has(key)){
   const mat=furMat.clone();mat.vertexColors=false;mat.color.copy(base);pawFurs.set(key,mat);
 }
 return pawFurs.get(key);
}
function armJoint(side,base,fabric,detail,adult){
 const a=point('肩'),elbow=point('肘',[0,-.100,.005]);a.position.set(side*.154,.548,.001);a.add(elbow);
 oval(a,fabric.cloth,[-side*.024,.002,0],[.053,.048,.051],undefined,16);
 const sleevePoints=[[0,.024,0],[side*.021,-.019,.002],[side*.030,-.063,.005],[side*.028,-.106,.009]];
 tapered(a,fabric.cloth,sleevePoints,[.042,.069,.066,.051],detail?21:14,17);
 oval(a,fabric.edge,[side*.027,-.096,.008],[.054,.018,.050],undefined,16);
 const soft=limbTint(base);
 tapered(elbow,soft,[[side*.028,-.004,.008],[side*.022,-.045,.012],[side*.014,-.083,.020]],[.043,.045,.039],16,14);
 const palm=point('手掌',[side*.014,-.100,.022]);elbow.add(palm);
 oval(palm,soft,[0,0,0],[.051,.054,.043],[0,0,side*.12],20);
 oval(palm,soft,[-side*.033,-.004,.025],[.017,.035,.016],[0,0,-side*.45],16);
 oval(palm,soft,[0,-.033,.012],[.045,.030,.034],undefined,18);
 if(detail)for(const xx of [-.012,.012])stroke(palm,surface(0xd8b9a4,.89),[[xx,-.038,.034],[xx,-.042,.032],[xx,-.048,.028]],.0012,5,5);
 if(adult){for(const joint of [a,elbow])for(const o of joint.children){o.position.y*=1.30;if(o.isMesh)o.scale.y*=1.30;}}
 weld(palm);weld(elbow);weld(a);return {shoulder:a,elbow,palm};
}
function footJoint(side,base,detail,adult){
 const hip=point('髋',[side*.081,.243,-.010]),knee=point('膝',[0,adult?-.15:-.059,0]),foot=point('跗',[0,adult?-.16:-.049,0]);hip.add(knee);knee.add(foot);
 const soft=limbTint(base);
 oval(hip,soft,[0,knee.position.y*.51,.003],[.065,adult?.111:.079,.066],[.13,0,side*.05],19);
 oval(knee,soft,[0,foot.position.y*.47,.002],[.048,adult?.108:.047,.051],undefined,16);
 oval(foot,soft,[0,-.047,.024],[.067,.071,.098],[-.15,side*.06,0],detail?24:17);
 for(let j=-1;j<=1;j++)oval(foot,soft,[j*.023,-.063,.084],[.025,.034,.033],undefined,13);
 if(detail)for(const xx of [-.012,.012])stroke(foot,surface(0xcfaf98,.89),[[xx,-.049,.112],[xx,-.055,.117],[xx,-.064,.119]],.0012,5,4);
 if(detail){
   const pink=surface(0xe7b4a5,.91);oval(foot,pink,[0,-.108,.038],[.038,.006,.046],undefined,16);
 }
 weld(hip);weld(foot);return {hip,knee,foot};
}
export function makeHeroRabbit(options={}){
 if(typeof options==='string'||typeof options==='number'||options?.isColor)options={coat:options,detail:'npc'};
 const detail=options.detail!=='npc'&&options.detail!=='low',base=new T.Color(options.fur??0xffedda);
 const requestedRole=options.character??(detail&&!options.adult&&options.coat===undefined?'child':null);
 const role=hasDesignedRabbit(requestedRole)?requestedRole:null;
 const root=point('兔芽');
 let body,head,eyes,ears,arms,feet,tail,pack;
 if(role){
   ({body,head,eyes,ears,arms,feet,tail,pack}=designedRabbit(role,furMat,tailMat));
 }else{
   const fabric=textiles(options.coat??0x3c7975);
   body=point('躯干');({head,eyes,ears}=makeFace(base,detail));
   head.position.set(0,.853,.003);body.add(head);
   oval(body,limbTint(base),[0,.535,0],[.124,.124,.098],undefined,20);
   tunic(body,fabric,detail);pack=packModel(body,detail);arms=[];feet=[];
   for(const s of [-1,1]){const arm=armJoint(s,base,fabric,detail,options.adult),foot=footJoint(s,base,detail,options.adult);body.add(arm.shoulder,foot.hip);arms.push(arm);feet.push(foot);}
   tail=point('棉尾',[.02,.242,-.117]);body.add(tail);
   const tailShape=n=>vec(n.x*.071*(1+.045*Math.cos(n.z*6)),n.y*.072,n.z*.066);
   shapeBody(tail,tailMat,tailShape,()=>base,25,17);if(detail)fuzz(tail,tailShape,()=>base,217,2100,()=>true,.015,'tail');
   weld(body);
 }
 const presentation=point('上下车重心');root.add(presentation);presentation.add(body);
 const travelOffset=vec();let boardingTime=0;
 root.userData.stepAcross=from=>{
   root.worldToLocal(travelOffset.copy(from));boardingTime=.42;
 };
 let clock=0,sitting=!!options.adult,seat=Number(sitting),pose='',until=0,started=0,motion=0,stride=0;
 let wrists=null,pedals=null,carried=null;
 root.userData.carryInPaw=target=>{carried=target;};
 root.userData.bootAnchors=()=>feet.map(leg=>leg.foot);
 root.userData.pedals=targets=>{pedals=targets;};
 root.userData.grip=targets=>{wrists=targets;};
 root.userData.fitFlotationVest=vest=>{
   body.updateWorldMatrix(true,true);
   const shoulder=body.worldToLocal(arms[0].shoulder.getWorldPosition(vec()));
   const other=body.worldToLocal(arms[1].shoulder.getWorldPosition(vec()));
   const hip=body.worldToLocal(feet[0].hip.getWorldPosition(vec()));
   const w=Math.max(.19,Math.abs(other.x-shoulder.x)),h=Math.max(.15,shoulder.y-hip.y);
   body.add(vest);vest.position.set((shoulder.x+other.x)/2,hip.y+h*.60,(hip.z+shoulder.z)*.5);
   vest.scale.set(w*1.15,h*.85,w*.77);
 };
 root.userData.wearHeadwear=part=>head.attach(part);
 root.userData.fitRidingHelmet=part=>{
   head.add(part);
   if(!role){part.position.set(0,-.165,-.008);part.scale.set(1.13,1.11,1.13);}
   const clips=["felt-leaf-inner","felt-leaf-outer","wooden-clip-button"].map(n=>head.getObjectByName(n)).filter(Boolean).map(o=>[o,o.visible]);
   return on=>{part.visible=on;for(const [o,visible] of clips)o.visible=visible&&!on;};
 };
 root.userData.gesture=(name,seconds=1.7)=>{pose=name;started=clock;until=clock+Math.max(.2,seconds);};
 root.userData.sit=on=>{sitting=!!on;};
 const goal=vec(),axis=vec(),pole=vec(),elbowAim=vec(),wristAim=vec(),q=new T.Quaternion();
 function reachTarget(joint,bend,end,target){
   target.getWorldPosition(goal);body.worldToLocal(goal);goal.sub(joint.position);
   const upper=bend.position.length(),lower=end.position.length(),length=goal.length();
   if(length<.0001)return;
   axis.copy(goal).divideScalar(length);
   const reach=clamp(length,Math.abs(upper-lower)+.0001,upper+lower-.0001);
   const along=(reach*reach+upper*upper-lower*lower)/(2*reach);
   pole.addScaledVector(axis,-pole.dot(axis)).normalize();
   elbowAim.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-along*along)));
   joint.quaternion.setFromUnitVectors(wristAim.copy(bend.position).normalize(),axis.copy(elbowAim).normalize());
   wristAim.copy(goal).multiplyScalar(reach/length).sub(elbowAim).normalize().applyQuaternion(q.copy(joint.quaternion).invert());
   bend.quaternion.setFromUnitVectors(elbowAim.copy(end.position).normalize(),wristAim);
 }
 const pedalRotation=new T.Quaternion();
 root.userData.update=(t,movement=0,seated=sitting)=>{
  const dt=clamp(t-clock,0,1),damp=(a,b,k)=>T.MathUtils.damp(a,b,k,dt);
  clock=t;sitting=!!seated;seat=damp(seat,Number(sitting),12);
  motion=damp(motion,sitting?0:clamp(movement,0,1.6),movement?10:14);
  stride+=dt*(6.6+motion*3.1);
  const step=Math.sin(stride),idle=Math.sin(t*2.05),jump=root.userData.jumpPhase??0;
  const airborne=Math.sin(Math.PI*jump),rowing=root.userData.rowingPhase;
  const gestureTime=t-started;
  const beat=smooth(gestureTime,0,.19)*smooth(until-t,0,.24);
  const gesture=name=>pose===name?beat:0,wave=gesture('wave'),reach=gesture('reach'),cheer=gesture('cheer'),listen=gesture('listen');
  if(boardingTime>0){
    boardingTime=Math.max(0,boardingTime-dt);const u=1-boardingTime/.42;
    presentation.position.copy(travelOffset).multiplyScalar(1-smooth(u,0,1));
    presentation.position.y+=.14*Math.sin(Math.PI*u);
  }
  const skate=root.userData.skatePose;
  const passenger=root.userData.passenger,lean=passenger==='motor'?.13:passenger==='bicycle'?-.05:0;
  body.position.set(step*.012*motion,.005-(role?feet[0].rest.y-.08:.16)*seat+.0027*idle+.021*(1-Math.cos(2*stride))*motion,0);
  body.rotation.set((-.055+lean)*seat+.088*motion+.05*airborne,.045*step*motion,.029*step*motion);
  if(rowing!==undefined)body.rotation.x=-.065+.115*Math.sin(rowing);
  if(skate){body.rotation.z=-skate.turn*.11;body.rotation.x=.055*skate.glide;body.position.y-=.015*skate.glide;}
  head.rotation.set(.022*idle-.07*motion-.11*listen-.075*airborne,Math.sin(t*.77)*(.046+.07*seat)+.085*wave,-.11*listen+.018*Math.sin(t*.97)-body.rotation.z*.40);
  const blink=(t+.71)%4.63,openness=blink<.17?.045+.955*smooth(Math.abs(blink-.085)/.085,0,1):1;
  for(let j=0;j<2;j++){
   const side=j?1:-1,{lid,iris}=eyes[j],arm=arms[j],leg=feet[j];
   lid.scale.y=(role?1:.84)*openness;if(iris)iris.position.x=-side*.008+.0022*Math.sin(t*.79);
   const earBeat=Math.sin(stride-.45-j*.37);
   ears[j].rotation.z=(role?0:-side*(j?.25:.155))+.036*Math.sin(t*1.31+j)+.057*earBeat*motion+listen*(j?.16:-.09);
   ears[j].rotation.x=(role?0:-.105)-motion*.18+earBeat*.13*motion+.042*Math.sin(t*1.2+j)-.23*airborne;
   const swing=side*step*motion;
   const forearmLag=side*Math.sin(stride-.38)*motion;
   arm.shoulder.rotation.set(-.14-.42*seat+swing*.44-.31*airborne,0,side*(.20-.06*seat+.08*airborne));
   arm.elbow.rotation.set(-.42-.23*seat-.14*motion+.12*forearmLag,0,0);
   arm.palm.rotation.set(.075*forearmLag,0,0);
   const greeting=j===1?wave:0;
   if(greeting){
     // Raise the upper arm once, then wave with the forearm and wrist.
     const sweep=Math.sin((gestureTime-.16)*12);
     arm.shoulder.rotation.x=T.MathUtils.lerp(arm.shoulder.rotation.x,-.53,greeting);
     arm.shoulder.rotation.z=T.MathUtils.lerp(arm.shoulder.rotation.z,side*1.30,greeting);
     arm.elbow.rotation.x=T.MathUtils.lerp(arm.elbow.rotation.x,-.69,greeting);
     arm.elbow.rotation.z=side*(1.12+.21*sweep)*greeting;
     arm.palm.rotation.set(.14*greeting,side*.24*greeting,side*.28*Math.sin((gestureTime-.21)*12)*greeting);
   }
   if(cheer){
     const lift=Math.sin(gestureTime*10-j*.54);
     arm.shoulder.rotation.x=T.MathUtils.lerp(arm.shoulder.rotation.x,-.72-.12*lift,cheer);
     arm.shoulder.rotation.z=T.MathUtils.lerp(arm.shoulder.rotation.z,side*(2.10+.15*lift),cheer);
     arm.elbow.rotation.x=T.MathUtils.lerp(arm.elbow.rotation.x,-.36+.15*lift,cheer);
     arm.elbow.rotation.z=side*.28*cheer;
     arm.palm.rotation.set(-.19*cheer,side*.10*cheer,side*.07*lift*cheer);
   }
   arm.shoulder.rotation.x-=reach*(.94+.12*j);
   arm.elbow.rotation.x+=reach*.23;
   if(role)leg.hip.position.set(leg.rest.x+side*.015*seat,leg.rest.y-.006*seat,leg.rest.z+.025*seat);
   else leg.hip.position.set(side*(.082+.032*seat),.243-.006*seat,-.01+.035*seat);
   leg.hip.rotation.set(-1.02*seat-side*step*.68*motion-.63*airborne,0,side*(.02+.19*seat));
   leg.foot.rotation.x=.43*seat+Math.max(0,side*step)*.36*motion+.39*airborne;
   if(root.userData.scooting){
     arm.shoulder.rotation.x=-1.17;arm.elbow.rotation.x=-.46;
     leg.hip.rotation.x=j===0?-.19:Math.sin(stride)*motion*.84;
     leg.foot.rotation.x=j===0?.16:.25*Math.max(0,Math.sin(stride))*motion;
   }
   if(root.userData.cycling){
     const pedal=root.userData.cycling==='bicycle',phase=(root.userData.crankAngle||0)+j*Math.PI;
     arm.shoulder.rotation.x=-1.34;arm.shoulder.rotation.z=side*.19;arm.elbow.rotation.x=-.31;
     leg.hip.rotation.x=pedal?-.56-.57*Math.cos(phase):-.64;
     leg.foot.rotation.x=pedal?.37+.39*Math.cos(phase-.6):.50;
   }
   if(passenger==='motor'){
     arm.shoulder.rotation.x=-1.05;arm.elbow.rotation.x=-.50;
     leg.hip.rotation.x=-1.44*seat;leg.hip.rotation.z=side*.42*seat;
   }
   if(passenger==='bicycle'){arm.shoulder.rotation.z=side*.59;leg.hip.rotation.x=-1.13;}
   if(role==='child'){
     const fold=passenger==='motor'?1.17:passenger==='bicycle'?.78:.59;
     leg.knee.rotation.x=fold*seat+.20*Math.max(0,side*step)*motion;
     leg.foot.rotation.x-=fold*seat*.66;
   }
   if(skate){
     const stroke=Math.max(0,side*Math.sin(skate.phase))*skate.glide;
     arm.shoulder.rotation.set(-.13-stroke*.17,0,side*(.62+.41*skate.glide));
     arm.elbow.rotation.x=-.25-stroke*.10;
     leg.hip.rotation.set(stroke*.26,side*.10*stroke,side*(.047+.28*stroke));
     leg.knee.rotation.x=.10+.19*stroke;leg.foot.rotation.set(-leg.hip.rotation.x-leg.knee.rotation.x,0,-leg.hip.rotation.z);
   }
   const grip=wrists?.[j]??(j===1?carried:null);
   if(grip){
     pole.set(side*.85,-.90,-.38);
     reachTarget(arm.shoulder,arm.elbow,arm.palm,grip);
     arm.palm.rotation.set(0,0,0);
   }
   if(pedals){
     // Keep the high knee on its side of the bicycle frame.
     pole.set(side*(root.userData.cycling === "bicycle" ? .49 : .16),0,1);
     reachTarget(leg.hip,leg.knee,leg.foot,pedals[j]);
     leg.knee.getWorldQuaternion(q).invert();
     leg.foot.quaternion.multiplyQuaternions(q,pedals[j].getWorldQuaternion(pedalRotation));
   }
  }
  if(pack){pack.rotation.z=.043*step*motion;pack.rotation.x=(role?0:-.105)+.031*Math.cos(2*stride-.4)*motion;}
  if(tail)tail.rotation.x=motion*.19*Math.cos(stride-.5);
 };
 root.userData.update(0);return root;
}
