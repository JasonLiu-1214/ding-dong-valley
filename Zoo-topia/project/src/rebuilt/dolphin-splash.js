import * as T from "three";
// Store contacts in sea coordinates. The ferry can sail on while each splash
// expands and falls back onto the spot where the dolphin broke the surface.
export function dolphinSplash(pod) {
  const size = 8,
    each = 17,
    bursts = Array.from({ length: size }, () => ({ born: -10, x: 0, z: 0 })),
    m = new T.Object3D();
  const surface = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const ages = new T.InstancedBufferAttribute(new Float32Array(size), 1);
  surface.setAttribute("age", ages);
  const material = new T.ShaderMaterial({
    uniforms: { glow: { value: 0 } },
    vertexShader: `attribute float age; varying vec2 p; varying float life;
    void main(){p=uv*2.-1.;life=age;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p; varying float life; uniform float glow;
    void main(){float r=length(p),a=atan(p.y,p.x),j=.035*sin(a*5.+life*2.)+.022*cos(a*8.);
    float ring=1.-smoothstep(.026,.12,abs(r-.69-j));float inner=1.-smoothstep(.015,.10,abs(r-.47+j));
    float breaks=.5+.5*sin(a*11.+r*19.+3.*sin(a*3.+life));float foam=(ring+.42*inner)*smoothstep(.12,.86,breaks);
    gl_FragColor=vec4(mix(vec3(.76,.88,.86),vec3(.12,.93,.83),glow),foam*(1.-life)*.66);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
    transparent: true,
    depthWrite: false,
  });
  const foam = new T.InstancedMesh(surface, material, size),
    drops = new T.InstancedMesh(
      new T.SphereGeometry(1, 6, 4),
      new T.MeshBasicMaterial({ color: 0xbad9d8 }),
      size * each,
    );
  foam.frustumCulled = drops.frustumCulled = false;
  pod.add(foam, drops);
  const paths = Array.from({ length: each }, (_, i) => {
    const a = i * 2.39996;
    return [
      Math.cos(a) * (0.45 + (0.6 * (i % 4)) / 3),
      1.25 + 0.17 * (i % 7),
      Math.sin(a) * (0.63 + 0.14 * (i % 5)),
    ];
  });
  let index = 0;
  function emit(t, x, z) {
    const b = bursts[index];
    b.born = t;
    b.x = x;
    b.z = z;
    index = (index + 1) % size;
  }
  function update(s, night) {
    let f = 0,
      d = 0;
    for (const [i, b] of bursts.entries()) {
      const age = s.elapsed - b.born;
      if (age < 0 || age > 2.35) continue;
      m.position.set(b.x, 0.039, b.z - s.shipX);
      m.rotation.set(0, i * 0.713, 0);
      m.scale.set(0.36 + age * 0.6, 1, 0.51 + age * 0.79);
      m.updateMatrix();
      ages.setX(f, age / 2.35);
      foam.setMatrixAt(f++, m.matrix);
      if (age > 0.68) continue;
      for (const [j, [vx, vy, vz]] of paths.entries()) {
        const y = (vy - 3.8 * age) * age + 0.018;
        if (y < 0.028) continue;
        const r = 0.021 + 0.008 * (j % 3);
        m.position.set(
          b.x + vx * (age + 0.05),
          y,
          b.z - s.shipX + vz * (age + 0.05),
        );
        m.scale.set(r, r * (1.1 + 0.64 * Math.abs(vy - 7.6 * age)), r);
        m.updateMatrix();
        drops.setMatrixAt(d++, m.matrix);
      }
    }
    foam.count = f;
    drops.count = d;
    ages.needsUpdate =
      foam.instanceMatrix.needsUpdate =
      drops.instanceMatrix.needsUpdate =
        true;
    material.uniforms.glow.value = night ? 0.86 : 0;
    drops.material.color.setHex(night ? 0x70dad2 : 0xbad9d8);
  }
  function clear() {
    for (const b of bursts) b.born = -10;
    foam.count = drops.count = 0;
  }
  clear();
  return { emit, update, clear };
}
