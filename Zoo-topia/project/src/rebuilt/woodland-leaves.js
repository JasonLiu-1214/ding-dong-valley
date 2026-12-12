import * as T from "three";
import { leaves, paintLeaf } from "../leaf-specimens.js";

// West woodland paths, the creek bank and the flower walk by the treehouse.
const sites = [
  [[-15.05, -.3], [-16.42, -1.8], [-16.03, -4.55], [-16.35, -6.55], [-17.32, -8.7],
   [-18.85, -11], [-17.6, -13.25], [-18.55, -15.15], [-16.45, -17.18], [-15.72, -19.45]],
  [[-20.4, 17], [-22.9, 18.3], [-21.85, 20.2], [-22.34, 22.2], [-23.24, 24.45],
   [-19.55, 19.1], [-17.05, 19.45], [-14.65, 19.05], [-12.18, 21.65], [-9.72, 21.75]],
  [[-13.9, 4.45], [-13.6, 7.05], [-13.75, 9.5], [-14.15, 12.3], [-16.5, 13.65],
   [-15.07, 11.4], [-12.96, 10.81], [-10.55, 10.06], [-8.31, 10.31], [-6.02, 10.43]],
];
const pickupDistance = 1.32;
const leafSize = .91;

export function makeWoodlandLeaves(parent, groundY, bag) {
  const group = new T.Group();
  group.name = "森林里的落叶";
  parent.add(group);
  const geometry = new T.PlaneGeometry(leafSize, leafSize);
  const patches = Object.values(leaves).map((leaf, i) => {
    const [x, z] = sites[leaf.habitat][i % 10];
    const position = new T.Vector3(x, groundY(x, z) + .23, z);
    return { id: "fallen-" + leaf.id, leaf, p: [x, z], position, mesh: null };
  });
  const byId = new Map(patches.map(site => [site.id, site]));

  function build(site, index) {
    const canvas = document.createElement("canvas");
    paintLeaf(canvas, site.leaf.id, 128);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const material = new T.MeshStandardMaterial({
      map, alphaTest: .45, side: T.DoubleSide, roughness: .95,
      emissive: 0x918054, emissiveMap: map, emissiveIntensity: .42,
    });
    const mesh = new T.Mesh(geometry, material);
    mesh.name = site.leaf.name;
    mesh.position.copy(site.position);
    mesh.rotation.set(-1.04, 0, Math.sin(index * 2.4) * .58);
    mesh.userData.site = site;
    group.add(mesh);
    site.mesh = mesh;
  }

  function update() {
    patches.forEach((site, i) => {
      if (bag.has(site.leaf.id)) {
        if (site.mesh) {
          group.remove(site.mesh);
          site.mesh.material.map.dispose();
          site.mesh.material.dispose();
          site.mesh = null;
        }
      } else if (!site.mesh) build(site, i);
    });
  }

  const distance = (site, player) => Math.hypot(player.x - site.p[0], player.z - site.p[1]);
  function nearby(player) {
    let best = null, reach = pickupDistance;
    for (const site of patches) {
      if (bag.has(site.leaf.id)) continue;
      const d = distance(site, player);
      if (d < reach) { best = site; reach = d; }
    }
    return best;
  }
  function collect(id, player) {
    const site = byId.get(id);
    if (!site || distance(site, player) >= pickupDistance) return null;
    const result = bag.pick(site.leaf.id);
    if (!result) return null;
    update();
    return { ...site, ...result };
  }
  function hit(ray, player) {
    return ray.intersectObjects(group.children, false)
      .find(({object}) => distance(object.userData.site, player) < 11)?.object.userData.site ?? null;
  }
  return { update, nearby, collect, hit, get: id => byId.get(id), read(camera, player) {
    const point = new T.Vector3();
    return patches.map(({leaf, p, mesh, position}) => {
      const projected = mesh ? point.copy(position).project(camera) : null;
      return { id: leaf.id, position: p, collected: bag.has(leaf.id),
        nearby: !bag.has(leaf.id) && Math.hypot(player.x - p[0], player.z - p[1]) < pickupDistance,
        screen: projected && projected.z > -1 && projected.z < 1 && Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1
          ? [(projected.x + 1) * innerWidth / 2, (1 - projected.y) * innerHeight / 2] : null };
    });
  }};
}
