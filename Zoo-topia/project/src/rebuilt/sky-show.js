import * as T from "three";
import { inks, smoothInk } from "./sky-pattern.js";
const cloudPoint = ([u, v]) =>
  new T.Vector3(
    (u - 0.5) * 16,
    8 + 0.19 * Math.sin(v * 5.2) + 0.1 * u,
    (v - 0.5) * 10,
  );
function knots(stroke) {
  const input = stroke.points;
  if (input.length > 1) return smoothInk(input).map(cloudPoint);
  const [x, y] = input[0];
  return Array.from({ length: 13 }, (_, i) =>
    cloudPoint([
      x + 0.007 * Math.cos((i * Math.PI) / 6),
      y + 0.011 * Math.sin((i * Math.PI) / 6),
    ]),
  );
}
export function makeFlightLine(drawing) {
  const segments = [],
    puffs = [],
    colors = [],
    born = [],
    radii = [];
  let length = 0,
    tip = new T.Vector3(-10, 9.4, 3.8),
    forward = new T.Vector3(1, -0.03, -0.18).normalize();
  const rgb = inks.map((c) => new T.Color(c.hex));
  function add(to) {
    const a = tip.clone(),
      b = to.clone(),
      distance = a.distanceTo(b);
    if (distance < 0.0003) return;
    segments.push({ a, b, start: length, end: length + distance });
    forward.subVectors(b, a).normalize();
    tip.copy(to);
    length += distance;
  }
  function flyTo(next, dir) {
    const gap = tip.distanceTo(next),
      span = Math.max(0.45, Math.min(2, gap * 0.36));
    const c = new T.CubicBezierCurve3(
      tip.clone(),
      tip
        .clone()
        .addScaledVector(forward, span)
        .add(new T.Vector3(0, 0.4, 0)),
      next
        .clone()
        .addScaledVector(dir, -span)
        .add(new T.Vector3(0, 0.4, 0)),
      next,
    );
    for (const p of c.getPoints(Math.max(12, Math.ceil(gap * 3))).slice(1))
      add(p);
  }
  let inkLength = 0;
  for (const s of drawing)
    for (let i = 1; i < s.points.length; i++) {
      const a = s.points[i - 1],
        b = s.points[i];
      inkLength += Math.hypot((b[0] - a[0]) * 16.1, (b[1] - a[1]) * 10.1);
    }
  const spacing = Math.max(0.084, inkLength / 22000);
  for (const stroke of drawing) {
    const points = knots(stroke),
      dir = points[1].clone().sub(points[0]).normalize();
    flyTo(points[0], dir);
    let next = length;
    for (let i = 1; i < points.length; i++) {
      const a = tip.clone(),
        d = a.distanceTo(points[i]);
      if (d < 0.0003) continue;
      const from = length;
      add(points[i]);
      while (next <= length) {
        const t = (next - from) / d,
          p = a.clone().lerp(points[i], t),
          n = born.length;
        const phase = Math.sin(n * 2.398),
          scatter = 0.052 * Math.cos(n * 1.79);
        puffs.push(p.x + phase * 0.037, p.y + scatter * 0.72, p.z + scatter);
        const c = rgb[stroke.color];
        colors.push(c.r, c.g, c.b);
        born.push(next);
        radii.push(0.225 + 0.045 * (phase + 1));
        next += spacing;
      }
    }
  }
  const final = new T.Vector3(8.6, 9.1, -3.75);
  flyTo(final, new T.Vector3(0.64, 0.04, -0.7).normalize());
  function locate(at, out) {
    let lo = 0,
      hi = segments.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (segments[m].end < at) lo = m + 1;
      else hi = m;
    }
    const s = segments[lo],
      t = T.MathUtils.clamp((at - s.start) / (s.end - s.start), 0, 1);
    return out.lerpVectors(s.a, s.b, t);
  }
  return { length, locate, puffs, colors, born, radii };
}
export function makeSmoke(line) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(line.puffs, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(line.colors, 3));
  g.setAttribute("born", new T.Float32BufferAttribute(line.born, 1));
  g.setAttribute("radius", new T.Float32BufferAttribute(line.radii, 1));
  g.setDrawRange(0, 0);
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    uniforms: { distanceFlown: { value: 0 }, focusPixels: { value: 600 } },
    vertexShader: `attribute float born;attribute float radius;uniform float focusPixels;uniform float distanceFlown;
    varying vec3 tint;varying float seed;void main(){float age=max(0.,distanceFlown-born);seed=born;vec3 p=position;
    p.y+=.075*(1.-exp(-age*.12));vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(focusPixels*radius*(1.+.44*(1.-exp(-age*.20)))/max(.3,-mv.z),1.,95.);tint=color;}`,
    fragmentShader: `varying vec3 tint;varying float seed;void main(){vec2 q=gl_PointCoord*2.-1.;
    float r=length(q)+.044*sin(q.x*11.+seed)*sin(q.y*8.-seed);
    float a=.94*(1.-smoothstep(.42,1.,r));if(a<.012)discard;
    gl_FragColor=vec4(mix(tint*(.71+.18*(1.-r)),vec3(1.),.012+.045*(1.-r)),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
  });
  const cloud = new T.Points(g, mat);
  cloud.frustumCulled = false;
  let count = 0;
  return {
    cloud,
    paint(d, pixels) {
      if (count && line.born[count - 1] > d) count = 0;
      while (count < line.born.length && line.born[count] <= d) count++;
      g.setDrawRange(0, count);
      mat.uniforms.distanceFlown.value = d;
      mat.uniforms.focusPixels.value = pixels;
    },
    get count() {
      return count;
    },
    dispose() {
      cloud.removeFromParent();
      g.dispose();
      mat.dispose();
    },
  };
}
