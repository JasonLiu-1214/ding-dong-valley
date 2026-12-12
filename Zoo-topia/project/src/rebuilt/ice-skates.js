import * as T from "three";
import { bake, box, finish, oval, piece } from "./craft.js";
const alloy = finish(0xb5ced0, 0.51, 0.26),
  edge = finish(0x637d85, 0.51, 0.24),
  sole = finish(0x7c5f53, 0.14, 0.53);
export function fitIceBlades(avatar) {
  const boots = avatar.userData.bootAnchors();
  const blades = boots.map((boot) => {
    boot.updateWorldMatrix(true, true);
    const inv = boot.matrixWorld.clone().invert(),
      bounds = new T.Box3(),
      work = new T.Box3(),
      matrix = new T.Matrix4();
    boot.traverse((n) => {
      if (!n.isMesh) return;
      n.geometry.computeBoundingBox();
      work
        .copy(n.geometry.boundingBox)
        .applyMatrix4(matrix.multiplyMatrices(inv, n.matrixWorld));
      bounds.union(work);
    });
    // The designed rabbit's boots are skinned vertices in a shared mesh.
    // Recover their extents in bind-pose foot space. The procedural rabbit
    // above carries ordinary meshes directly under the ankle instead.
    if (bounds.isEmpty()) {
      const vertex = new T.Vector3();
      avatar.traverse((mesh) => {
        if (!mesh.isSkinnedMesh) return;
        const bone = mesh.skeleton.bones.indexOf(boot);
        if (bone < 0) return;
        const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
        matrix.multiplyMatrices(
          mesh.skeleton.boneInverses[bone],
          mesh.bindMatrix,
        );
        for (let i = 0; i < position.count; i++) {
          for (let j = 0; j < skinWeight.itemSize; j++) {
            if (
              skinIndex.getComponent(i, j) === bone &&
              skinWeight.getComponent(i, j) > 0.5
            ) {
              vertex.fromBufferAttribute(position, i).applyMatrix4(matrix);
              bounds.expandByPoint(vertex);
              break;
            }
          }
        }
      });
    }
    if (bounds.isEmpty())
      bounds.set(
        new T.Vector3(-0.06, -0.09, -0.07),
        new T.Vector3(0.06, 0.04, 0.12),
      );
    const size = bounds.getSize(new T.Vector3()),
      middle = bounds.getCenter(new T.Vector3()),
      length = Math.max(0.13, size.z * 1.08),
      w = Math.max(0.032, size.x * 0.65);
    const base = new T.Group(),
      g = new T.Group();
    base.position.set(middle.x, bounds.min.y, middle.z);
    oval(g, sole, 0, -0.005, 0, w * 0.66, 0.014, length * 0.49);
    for (const z of [-length * 0.28, length * 0.26])
      box(g, alloy, 0, -0.025, z, 0.024, 0.056, length * 0.13);
    const profile = new T.Shape();
    profile.moveTo(-length * 0.57, -0.019);
    profile.quadraticCurveTo(-length * 0.51, -0.067, -length * 0.34, -0.067);
    profile.lineTo(length * 0.29, -0.067);
    profile.quadraticCurveTo(length * 0.54, -0.067, length * 0.59, -0.012);
    profile.lineTo(length * 0.55, -0.008);
    profile.quadraticCurveTo(length * 0.46, -0.04, length * 0.29, -0.04);
    profile.lineTo(-length * 0.38, -0.04);
    profile.lineTo(-length * 0.55, -0.014);
    profile.closePath();
    const m = piece(
      g,
      new T.ExtrudeGeometry(profile, {
        depth: 0.012,
        bevelEnabled: true,
        bevelSize: 0.0018,
        bevelThickness: 0.0018,
        bevelSegments: 1,
      }),
      alloy,
      -0.006,
      0,
      0,
    );
    m.rotation.y = -Math.PI / 2;
    box(g, edge, 0, -0.068, 0, 0.013, 0.006, length * 0.65);
    base.add(bake(g));
    const contact = new T.Object3D();
    contact.position.y = -0.069;
    base.add(contact);
    return { boot, base, contact };
  });
  return {
    wear(on) {
      for (const { boot, base } of blades)
        if (on) boot.add(base);
        else base.removeFromParent();
    },
    contacts: blades.map((s) => s.contact),
  };
}
export function makeIceGrooves(scene) {
  const capacity = 3600,
    quad = new T.PlaneGeometry(1, 1),
    geo = new T.InstancedBufferGeometry();
  geo.setIndex(quad.index);
  for (const [name, data] of Object.entries(quad.attributes))
    geo.setAttribute(name, data);
  const ends = new T.InstancedBufferAttribute(
    new Float32Array(capacity * 4),
    4,
  ).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("ends", ends);
  geo.instanceCount = 0;
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec4 ends;varying float crossEdge;void main(){vec2 d=ends.zw-ends.xy;float l=max(.0001,length(d));vec2 normal=vec2(-d.y,d.x)/l;
   vec2 world=mix(ends.xy,ends.zw,uv.y)+normal*(uv.x-.5)*.048;crossEdge=uv.x;
   gl_Position=projectionMatrix*viewMatrix*vec4(world.x,.076,world.y,1.);}`,
    fragmentShader: `varying float crossEdge;void main(){float a=sin(clamp(crossEdge,0.,1.)*3.14159);vec3 col=mix(vec3(.095,.24,.30),vec3(.85,.95,.94),smoothstep(.26,.70,crossEdge));
   gl_FragColor=vec4(col,a*.87);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  scene.add(mesh);
  const prev = [new T.Vector3(), new T.Vector3()],
    pos = new T.Vector3();
  let head = 0,
    ready = false,
    total = 0;
  return {
    reset() {
      head = geo.instanceCount = total = 0;
      ready = false;
    },
    break() {
      ready = false;
    },
    sample(contacts) {
      if (contacts.length !== 2) return;
      contacts.forEach((point, i) => {
        point.getWorldPosition(pos);
        const p = prev[i];
        const d = Math.hypot(p.x - pos.x, p.z - pos.z);
        if (ready && d < 0.045) return;
        if (ready && d < 1.4) {
          ends.setXYZW(head, p.x, p.z, pos.x, pos.z);
          ends.addUpdateRange(head * 4, 4);
          ends.needsUpdate = true;
          head = (head + 1) % capacity;
          geo.instanceCount = Math.min(capacity, geo.instanceCount + 1);
          total++;
        }
        p.copy(pos);
      });
      ready = true;
    },
    get total() {
      return total;
    },
  };
}
