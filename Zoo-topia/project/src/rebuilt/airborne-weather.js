import * as T from "three";
import { bake, box, finish, lathe, oval, piece, ring, wire } from "./craft.js";
import { seeded } from "./sculpt.js";

const pigments = [0x8dbdb1, 0xd59563, 0xa0afd9],
  brass = finish(0xd6ad69, 0.52, 0.38);
function samplerIcon(index) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  ctx.translate(64, 64);
  if (index === 0) {
    const gradient = ctx.createRadialGradient(0, 0, 1, 0, 0, 59);
    gradient.addColorStop(0, "rgba(246,240,207,.94)");
    gradient.addColorStop(0.34, "rgba(243,238,214,.67)");
    gradient.addColorStop(1, "rgba(244,233,212,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(-64, -64, 128, 128);
  } else if (index === 1) {
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.bezierCurveTo(13, -13, 44, -51, 52, -38);
      ctx.bezierCurveTo(57, -20, 36, 5, 4, 21);
      ctx.closePath();
      const wash = ctx.createLinearGradient(0, 20, 46, -30);
      wash.addColorStop(0, "#965e40");
      wash.addColorStop(0.42, "#ca834f");
      wash.addColorStop(1, "#ecc083");
      ctx.fillStyle = wash;
      ctx.fill();
      ctx.strokeStyle = "#a67049";
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let j = 0; j < 4; j++) {
        ctx.beginPath();
        ctx.moveTo(4, 16);
        ctx.quadraticCurveTo(27, -1, 48 - j * 3, -29 - j * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = "#844f2e";
    ctx.beginPath();
    ctx.ellipse(0, 18, 7, 10, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = "#e7f7ff";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 50);
      for (const h of [17, 32]) {
        ctx.moveTo(-11, h + 10);
        ctx.lineTo(0, h);
        ctx.lineTo(11, h + 10);
      }
      ctx.stroke();
    }
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
function airSamples(scene, index, loc) {
  const rng = seeded(731 + index),
    count = index === 0 ? 32 : 95,
    xyz = [],
    seed = [];
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2,
      r = Math.sqrt(rng()) * 6.6;
    xyz.push(Math.sin(angle) * r, (rng() - 0.5) * 7, Math.cos(angle) * r);
    seed.push(rng(), rng());
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("grain", new T.Float32BufferAttribute(seed, 2));
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 11);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      art: { value: samplerIcon(index) },
      t: { value: 0 },
      mode: { value: index },
      scale: { value: 480 },
    },
    vertexShader: `
 attribute vec2 grain;uniform float t,mode,scale;varying float spin,fade;
 void main(){vec3 p=position;float a=t*(.32+grain.x*.24)+grain.y*6.283;
 if(mode<.5){p.x+=sin(a)*1.65;p.z+=cos(a*.61);p.y+=sin(a*.77)*.45;}
 else {float turning=a*(mode<1.5?1.:.32);p.xz=mat2(cos(turning),sin(turning),-sin(turning),cos(turning))*p.xz;p.y=mod(p.y+(mode<1.5?.53:-.58)*t+24.,8.)-4.;}
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float meters=mode<.5?3.8+grain.x*2.4:mode<1.5?.31+grain.x*.21:.23+grain.x*.22;
 gl_PointSize=clamp(scale*meters*projectionMatrix[1][1]/max(.2,-mv.z),1.,mode<.5?150.:53.);
 spin=mode<.5?0.:a*(mode<1.5?2.3:.69);fade=smoothstep(.8,3.0,-mv.z)*(mode<.5?.19:.90);
 if(mode>.5)fade*=smoothstep(0.,.8,4.-abs(p.y));}`,
    fragmentShader: `uniform sampler2D art;varying float spin,fade;
 void main(){vec2 p=gl_PointCoord-.5;vec2 uv=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p+.5;
 if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)discard;
 vec4 c=texture2D(art,uv);if(c.a*fade<.007)discard;gl_FragColor=vec4(c.rgb,c.a*fade);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const points = new T.Points(geo, material);
  points.position.set(loc.x, loc.y, loc.z);
  points.renderOrder = 2;
  scene.add(points);
  return material;
}
function weatherBuoy(i) {
  const g = new T.Group(),
    profile = [
      [0.085, 0],
      [0.18, 0.092],
      [0.35, 0.27],
      [0.67, 0.69],
      [0.81, 1.04],
      [0.78, 1.35],
      [0.64, 1.62],
      [0.36, 1.85],
      [0.07, 1.92],
      [0, 1.94],
    ];
  for (let j = 0; j < 12; j++)
    piece(
      g,
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        4,
        (j * Math.PI) / 6,
        Math.PI / 6,
      ),
      j % 3 === 0 ? 0xf6dda4 : pigments[i],
    );
  for (const s of [-1, 1])
    for (const k of [-1, 1])
      wire(
        g,
        0xc3a57b,
        [
          [s * 0.42, 0.45, k * 0.4],
          [s * 0.21, -0.3, k * 0.2],
        ],
        0.013,
      );
  box(g, 0xb98958, 0, -0.39, 0, 0.49, 0.23, 0.48);
  ring(g, brass, 0, -0.26, 0, 0.28, 0.022, true);
  lathe(
    g,
    brass,
    0,
    -0.7,
    0,
    [
      [0.065, 0],
      [0.065, 0.22],
      [0.033, 0.26],
    ],
    12,
  );
  return bake(g);
}
function instruments() {
  const g = new T.Group(),
    wheel = new T.Group();
  const glass = new T.MeshStandardMaterial({
    color: 0xafcbd0,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
    roughness: 0.23,
  });
  box(g, 0x95694a, 0, 0, 0, 0.66, 0.09, 0.24);
  for (let i = 0; i < 3; i++) {
    const x = -0.23 + i * 0.23;
    lathe(
      g,
      0xe1c78d,
      x,
      0.035,
      0,
      [
        [0.076, 0],
        [0.074, 0.031],
        [0.06, 0.038],
      ],
      14,
    );
    lathe(
      g,
      glass,
      x,
      0.07,
      0,
      [
        [0.047, 0],
        [0.049, 0.12],
        [0.038, 0.142],
      ],
      14,
    );
    ring(g, brass, x, 0.179, 0, 0.045, 0.008, true);
  }
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3,
      x = 0.152 * Math.cos(a),
      z = 0.152 * Math.sin(a);
    wire(
      wheel,
      brass,
      [
        [0, 0, 0],
        [x, 0, z],
      ],
      0.008,
    );
    oval(wheel, 0xc3a677, x, 0.01, z, 0.064, 0.039, 0.049).rotation.y = -a;
  }
  const vane = bake(wheel),
    panel = bake(g);
  vane.position.set(-0.73, 1.42, 0.4);
  const mast = new T.Group();
  lathe(
    mast,
    brass,
    -0.73,
    0.86,
    0.4,
    [
      [0.026, 0],
      [0.019, 0.55],
      [0.027, 0.56],
    ],
    12,
  );
  panel.position.set(-0.075, 1.1, 0.72);
  panel.scale.setScalar(0.73);
  const root = new T.Group();
  root.add(panel, vane, bake(mast));
  const beads = pigments.map((color, i) =>
    oval(panel, color, -0.23 + i * 0.23, 0.129, 0, 0.039, 0.048, 0.039),
  );
  return { root, vane, beads };
}
export function makeWeatherSky(parent, plane, sites) {
  const field = new T.Group(),
    balloons = [],
    clouds = [];
  for (const [i, site] of sites.entries()) {
    const b = weatherBuoy(i);
    field.add(b);
    balloons.push(b);
    clouds.push(airSamples(field, i, site));
  }
  const kit = instruments();
  plane.add(kit.root);
  parent.add(field);
  field.visible = kit.root.visible = false;
  return {
    visible(on) {
      field.visible = kit.root.visible = on;
    },
    update(time, s, dt) {
      for (const [i, loc] of sites.entries()) {
        balloons[i].position.set(
          loc.x + 7.5 + 0.35 * Math.sin(time * 0.4 + i),
          loc.y + 2.1 + 0.31 * Math.sin(time * 0.64 + i),
          loc.z,
        );
        balloons[i].rotation.z = 0.059 * Math.sin(time * 0.63 + i);
        clouds[i].uniforms.t.value = time;
        clouds[i].uniforms.scale.value = Math.min(850, innerHeight * 0.58);
        kit.beads[i].visible = s.sampled.includes(i);
      }
      kit.vane.rotation.y += dt * s.speed * 0.64;
    },
  };
}
