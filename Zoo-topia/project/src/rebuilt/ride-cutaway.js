// A camera-facing cutaway in foreground scenery keeps narrow lanes playable
// without changing the rider's selected bearing or pulling the lens into the bike.
export function makeRideCutaway(landmarks, planting) {
  const focus = { value: 0 },
    variants = new Map(),
    assignments = [];
  let active = false,
    installed = false;
  function variant(source) {
    if (
      !(
        source?.isMeshStandardMaterial ||
        source?.isMeshLambertMaterial ||
        source?.isMeshPhongMaterial ||
        source?.isMeshBasicMaterial
      )
    )
      return source;
    if (variants.has(source)) return variants.get(source);
    const material = source.clone(),
      baseKey = source.customProgramCacheKey();
    // The park updates foliage colors and window lights as the weather changes
    // while riding. Keep those values tied to the original scene finishes.
    material.color = source.color;
    if (source.emissive) material.emissive = source.emissive;
    material.onBeforeRender = function (
      renderer,
      scene,
      camera,
      geometry,
      object,
      group,
    ) {
      source.onBeforeRender.call(
        this,
        renderer,
        scene,
        camera,
        geometry,
        object,
        group,
      );
      this.opacity = source.opacity;
      if (source.emissive) this.emissiveIntensity = source.emissiveIntensity;
    };
    material.customProgramCacheKey = () => baseKey + "/motor-cutaway-v1";
    material.onBeforeCompile = (shader, renderer) => {
      source.onBeforeCompile.call(material, shader, renderer);
      shader.uniforms.rideDepth = focus;
      shader.vertexShader =
        "varying vec3 rideEye;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\n rideEye=mvPosition.xyz;",
        );
      shader.fragmentShader =
        "uniform float rideDepth; varying vec3 rideEye;\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
        float viewZ=-rideEye.z;
        float section=clamp(viewZ/max(.01,rideDepth),0.,1.);
        vec2 radius=mix(vec2(1.40,1.23),vec2(1.52,1.68),section);
        float edge=length(rideEye.xy/radius);
        float cover=(1.-smoothstep(.92,1.28,edge))*(1.-smoothstep(rideDepth+.13,rideDepth+.78,viewZ));
        if(cover>.001){
          vec2 b4=mod(floor(gl_FragCoord.xy),4.);
          vec2 odd=mod(b4,2.),pair=floor(b4*.5);
          float center=mod(2.*odd.x+3.*odd.y,4.)*4.+mod(2.*pair.x+3.*pair.y,4.);
          if(cover>(center+.5)/16.)discard;
        }`,
        );
    };
    variants.set(source, material);
    return material;
  }
  function collect(root, gardenDetails) {
    root.traverse((node) => {
      if (
        !node.isMesh ||
        (gardenDetails && !node.isInstancedMesh && !node.userData.rideOccluder)
      )
        return;
      const original = node.material,
        clipped = Array.isArray(original)
          ? original.map(variant)
          : variant(original);
      if (original !== clipped) assignments.push({ node, original, clipped });
    });
  }
  return function update(enabled, depth) {
    focus.value = depth;
    if (active === enabled) return;
    active = enabled;
    if (!installed && enabled) {
      landmarks.forEach((root) => collect(root, false));
      collect(planting, true);
      installed = true;
    }
    for (const { node, original, clipped } of assignments)
      node.material = active ? clipped : original;
  };
}
