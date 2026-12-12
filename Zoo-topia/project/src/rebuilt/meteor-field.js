import { Vector3, Vector4 } from "three";
// On the dome the parallel incoming paths appear to diverge from one radiant.
export const meteorRadiant = new Vector3(0.21, 0.53, 0.82).normalize();
const east = new Vector3()
  .crossVectors(meteorRadiant, new Vector3(0, 1, 0))
  .normalize();
const high = new Vector3().crossVectors(east, meteorRadiant).normalize();
const spacing = 0.89;
function variable(event, salt) {
  let x =
    Math.imul(event + 413, 1597334677) ^ Math.imul(salt + 719, 3812015801);
  x = Math.imul(x ^ (x >>> 16), 2246822507);
  return ((x ^ (x >>> 13)) >>> 0) / 4294967296;
}
export function meteorField() {
  const stars = Array.from({ length: 3 }, () => ({
    id: null,
    tangent: new Vector3(),
    head: new Vector4(),
    tail: new Vector4(),
  }));
  function orient(out, tangent, a, intensity) {
    const c = Math.cos(a),
      s = Math.sin(a);
    out.set(
      c * meteorRadiant.x + s * tangent.x,
      c * meteorRadiant.y + s * tangent.y,
      c * meteorRadiant.z + s * tangent.z,
      intensity,
    );
  }
  function update(t) {
    const latest = Math.floor(t / spacing);
    for (let i = 0; i < stars.length; i++) {
      const m = stars[i],
        id = latest - i;
      if (m.id !== id) {
        m.id = id;
        const phi = variable(id, 1) * Math.PI * 2;
        m.tangent
          .copy(east)
          .multiplyScalar(Math.cos(phi))
          .addScaledVector(high, Math.sin(phi));
        m.start = 0.045 + variable(id, 2) * (id % 3 === 0 ? 0.79 : 0.22);
        m.travel = (.14 + .20 * variable(id,3)) * (.52 + .80 * Math.sin(m.start));
        m.life = 0.66 + 0.41 * variable(id, 4);
        m.offset = spacing * (0.07 + 0.22 * variable(id, 5));
        m.power = 0.94 + 1.1 * variable(id, 6);
        m.width = .00064 + .00052 * variable(id,7);
      }
      const f = (t - id * spacing - m.offset) / m.life;
      if (f <= 0 || f >= 1) {
        m.head.w = 0;
        continue;
      }
      const bright = Math.sin(Math.PI*f)**.68 * m.power;
      orient(m.head, m.tangent, m.start + f * m.travel, bright);
      orient(
        m.tail,
        m.tangent,
        m.start + Math.max(0, f - 0.4) * m.travel,
        m.width,
      );
    }
  }
  return {
    heads: stars.map((m) => m.head),
    tails: stars.map((m) => m.tail),
    update,
  };
}
export const meteorLight = `
 if(meteorOn>.5 && d.y>.045){
   for(int i=0;i<3;i++){
     vec4 head=meteorHead[i],tail=meteorTail[i];
     if(head.w<=0.)continue;
     vec3 delta=tail.xyz-head.xyz;
     float u=clamp(dot(d-head.xyz,delta)/max(.000001,dot(delta,delta)),0.,1.);
     vec3 nearPoint=normalize(head.xyz+u*delta);
     float distance=length(d-nearPoint),width=max(tail.w,fwidth(d.y)*.55);
     float core=1.-smoothstep(width*.38,width*1.70,distance);
     float glow=exp(-distance*distance/(width*width*15.));
     float taper=(1.-u)*(1.-u*.55);
     col+=head.w*taper*(.96*core+.18*glow)*mix(vec3(1.55,1.67,1.78),vec3(.59,.83,1.17),u)*(1.-bank*.83);
   }
 }`;
