import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function makeScooter() {
  const root = new T.Group(), fork = new T.Group(), wheels = [];
  const paint = (color, metalness = .15) => new T.MeshStandardMaterial({color, metalness, roughness: .45});
  const jade = paint(0x398980), gold = paint(0xdbaa63,.55), rubber = paint(0x393838), rose = paint(0xcb887b);
  function mesh(parent, geometry, material, x,y,z) {
    const obj = new T.Mesh(geometry, material);
    obj.position.set(x,y,z);obj.castShadow = obj.receiveShadow = true;parent.add(obj);return obj;
  }
  function rod(parent, material, a,b,r) {
    const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start);
    const obj=mesh(parent,new T.CylinderGeometry(r,r,dir.length(),14),material,...start.addScaledVector(dir,.5).toArray());
    obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
  }
  mesh(root,new RoundedBoxGeometry(.26,.076,.68,3,.035),jade,0,.132,-.057);
  mesh(root,new RoundedBoxGeometry(.215,.016,.51,3,.007),rose,0,.177,-.068);
  for(let i=0;i<9;i++) rod(root,gold,[-.082,.187,-.275+i*.050],[.082,.187,-.275+i*.050],.004);
  fork.position.set(0,.104,.315);root.add(fork);
  for(const [parent,y,z] of [[root,.102,-.386],[fork,0,0]]) {
    const wheel=new T.Group();wheel.position.set(0,y,z);parent.add(wheel);wheels.push(wheel);
    mesh(wheel,new T.TorusGeometry(.077,.025,10,32),rubber,0,0,0).rotation.y=Math.PI/2;
    for(let j=0;j<5;j++){const a=j*Math.PI/5;rod(wheel,gold,[0,.074*Math.sin(a),.074*Math.cos(a)],[0,-.074*Math.sin(a),-.074*Math.cos(a)],.008);}
    rod(wheel,jade,[-.046,0,0],[.046,0,0],.022);
  }
  for(const sign of [-1,1]){
    rod(fork,jade,[sign*.046,0,0],[sign*.037,.18,-.014],.016);
    rod(root,jade,[sign*.046,.102,-.386],[sign*.093,.14,-.26],.014);
  }
  rod(fork,gold,[0,.15,-.012],[0,.548,-.118],.022);
  rod(fork,jade,[-.217,.548,-.118],[.217,.548,-.118],.019);
  for(const sign of [-1,1])rod(fork,rubber,[sign*.141,.548,-.118],[sign*.218,.548,-.118],.025);
  root.userData.handles=[-1,1].map(s=>{const p=new T.Object3D();p.position.set(s*.174,.548,-.118);fork.add(p);return p;});
  root.userData.roll=(distance,steer)=>{fork.rotation.y=steer;for(const wheel of wheels)wheel.rotation.x+=distance/.102;};
  return root;
}

// The three arches follow the promenade from the bridge to the castle.
export function makeBellTrail(heightAt) {
  const trail = new T.Group();
  const enamel = new T.MeshStandardMaterial({color:0x528e82,roughness:.44});
  const bronze = new T.MeshStandardMaterial({color:0xe8b964,metalness:.5,roughness:.29,emissive:0x804410,emissiveIntensity:.23});
  const bell = new T.LatheGeometry([[.012,0],[.061,.005],[.074,-.049],[.082,-.136],[.119,-.18],[.121,-.196],[.097,-.191],[.058,-.089]].map(([x,y])=>new T.Vector2(x,y)),28);
  const arches = [[4,20.8],[3.1,17.1],[2.25,13.45]].map(([x,z])=>{
    const gate = new T.Group();gate.position.set(x,heightAt(x,z),z);trail.add(gate);
    const span = 1.13;
    for(const side of [-1,1]){
      const leg=new T.Mesh(new T.CylinderGeometry(.026,.045,.86,12),enamel);
      leg.position.set(side*span,.43,0);gate.add(leg);
    }
    const arch=new T.Mesh(new T.TorusGeometry(span,.028,10,48,Math.PI),enamel);
    arch.position.y=.86;gate.add(arch);
    const hanger=new T.Group();hanger.position.y=.86+span;gate.add(hanger);
    const mint=new T.Mesh(bell,bronze);mint.scale.setScalar(1.4);hanger.add(mint);
    const clapper=new T.Mesh(new T.SphereGeometry(.035,12,8),bronze);clapper.position.y=-.275;hanger.add(clapper);
    return {gate,hanger};
  });
  let next=0;
  trail.visible=false;
  return {trail, get passed(){return next;}, reset(){next=0;arches.forEach(({gate})=>gate.visible=true);},
    update(position,ring){
      const current=arches[next];if(!current)return;
      current.hanger.rotation.z=.17*Math.sin(performance.now()*.003);
      if(Math.hypot(position.x-current.gate.position.x,position.z-current.gate.position.z)>1.15)return;
      current.gate.visible=false;next++;ring(next,current.gate.position);
    }};
}
