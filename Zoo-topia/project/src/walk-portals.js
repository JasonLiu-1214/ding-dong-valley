import * as T from "three";

function ring(inner, outer, color, opacity) {
  const mesh = new T.Mesh(new T.RingGeometry(inner, outer, 48).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color, transparent:true, opacity, depthWrite:false,
      polygonOffset:true, polygonOffsetFactor:-2}));
  mesh.renderOrder = 2;
  return mesh;
}

export function makeWalkPortals(scene, groundY) {
  const doors = [
    ["out","castle",2.82,9.12,0], ["out","museum",0,-20.64,0],
    ["house","castle",-5.30,3.34,.753*Math.PI], ["museum","museum",-4.45,4.95,Math.PI],
  ].map(([zone,id,x,z,angle])=>{
    const marker = new T.Group();
    marker.position.set(x,zone==="out"?groundY(x,z):.035,z);
    marker.rotation.y=angle;
    const wash=ring(0,1,0x96f3df,.19), rim=ring(.90,1,0xd6fff4,.72);
    marker.add(wash,rim);
    marker.scale.set(1.03,1,.47);
    marker.updateMatrixWorld();
    for(const mesh of marker.children){
      const vertices=mesh.geometry.attributes.position, point=new T.Vector3();
      for(let i=0;i<vertices.count;i++){
        marker.localToWorld(point.fromBufferAttribute(vertices,i));
        const height=zone==="out"?groundY(point.x,point.z):.035;
        vertices.setY(i,height-marker.position.y+.06);
      }
      vertices.needsUpdate=true;
    }
    scene.add(marker);
    return {zone,id,marker,rim};
  });
  const ripple=ring(.83,1,0xffedac,1);
  scene.add(ripple);
  let remaining=0, clickZone=null;
  ripple.visible=false;
  return {
    draw(zone,active,time,dt){
      for(const door of doors){
        door.marker.visible=active&&door.zone===zone;
        if(door.marker.visible)door.rim.material.opacity=.54+.24*Math.sin(time*2.8);
      }
      remaining=Math.max(0,remaining-dt);
      ripple.visible=remaining>0&&active&&zone===clickZone;
      if(ripple.visible){
        const f=remaining/.68;
        ripple.scale.setScalar(.19+.57*(1-f));ripple.material.opacity=f;
      }
    },
    mark(p,zone,height){
      ripple.position.set(p.x,height+.085,p.z);remaining=.68;clickZone=zone;
    },
    crossing(zone,p){
      for(const door of doors){
        if(door.zone!==zone)continue;
        const {position,rotation}=door.marker, dx=p.x-position.x,dz=p.z-position.z;
        const c=Math.cos(rotation.y),s=Math.sin(rotation.y);
        if(((dx*c-dz*s)/1.03)**2+((dx*s+dz*c)/.47)**2<1)return door.id;
      }
    },
    pick(ray){
      for(const door of doors)
        if(door.marker.visible&&ray.intersectObject(door.marker,true).length)return door.marker.position.clone();
      return null;
    }
  };
}

// Intersect the same terrain height used by walking, including bridge decks.
export function pickWalkingGround(ray, heightAt, reach) {
  const point=new T.Vector3();
  let previous=0;
  for(let t=.2;t<=reach;t+=.25){
    ray.at(t,point);
    if(point.y<=heightAt(point.x,point.z)){
      let low=previous,high=t;
      for(let i=0;i<8;i++){
        const mid=(low+high)/2;
        ray.at(mid,point);
        if(point.y>heightAt(point.x,point.z))low=mid;
        else high=mid;
      }
      return ray.at(high,point);
    }
    previous=t;
  }
  return null;
}
