import { packScenery } from "./rebuilt/packed-scenery.js";
// Keep the park and the three most recently visited excursions ready to draw.
// The station owner decides whether its retired CPU scene can be reconstructed.
function resources(scenes) {
  const geometries = new Set(),
    materials = new Set(),
    textures = new Set(),
    instances = new Set(),
    attributes = new Set();
  const texture = (v) => {
    if (v?.isTexture) textures.add(v);
  };
  for (const scene of scenes) {
    texture(scene.environment);
    texture(scene.background);
    scene.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.isInstancedMesh) instances.add(o);
      if (Array.isArray(o.material))
        for (const m of o.material) materials.add(m);
      else if (o.material) materials.add(o.material);
      texture(o.skeleton?.boneTexture);
    });
  }
  for (const g of geometries) {
    for (const a of [g.index, ...Object.values(g.attributes)])
      if (a) attributes.add(a.data ?? a);
  }
  for (const m of materials) {
    for (const v of Object.values(m)) texture(v);
    for (const u of Object.values(m.uniforms ?? {})) {
      const v = u?.value;
      if (Array.isArray(v)) v.forEach(texture);
      else texture(v);
    }
  }
  return { geometries, materials, textures, instances, attributes };
}
function release(scene, survivors) {
  const old = resources([scene]),
    keep = resources(survivors);
  for (const o of old.instances)
    if (!keep.instances.has(o) && !o.morphTexture) o.dispose();
  for (const g of old.geometries) {
    if (keep.geometries.has(g)) continue;
    // Distinct geometries can share an interleaved buffer, an index or a quad.
    const attrs = [g.index, ...Object.values(g.attributes)];
    if (!attrs.some((a) => a && keep.attributes.has(a.data ?? a))) g.dispose();
  }
  for (const m of old.materials) if (!keep.materials.has(m)) m.dispose();
  for (const t of old.textures)
    if (!keep.textures.has(t) && !t.isVideoTexture && !t.isRenderTargetTexture)
      t.dispose();
}
export function makeSceneResidency(park, onEvict) {
  const recent = [];
  let showing;
  return function visit(scene) {
    if (showing === scene) return;
    showing = scene;
    packScenery(scene);
    if (scene === park) return;
    const at = recent.indexOf(scene);
    if (at >= 0) recent.splice(at, 1);
    recent.push(scene);
    if (recent.length > 3) {
      const cold=recent.shift();release(cold,[park,...recent]);onEvict?.(cold);
    }
  };
}
