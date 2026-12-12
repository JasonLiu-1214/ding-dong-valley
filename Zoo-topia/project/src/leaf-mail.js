import * as T from "three";
import { box, oval, lathe } from "./rebuilt/craft.js";
import { redSquirrel } from "./rebuilt/red-squirrel.js";
import { leaves } from "./leaf-specimens.js";

const key = "zoo-topia.leaf-mail.v1";
export const leafHomes = [
  {id:"leafhome-squirrel", recipient:"squirrel", animal:"松鼠", name:"松鼠的树洞", p:[-14.4,-4.8], wish:"用叶子给我画一条大尾巴吧。", icon:"mail"},
  {id:"leafhome-robin", recipient:"robin", animal:"知更鸟", name:"知更鸟的小屋", p:[-12.2,6.9], wish:"我想要一只叶子翅膀！", icon:"mail"},
];

function read() {
  let data;
  try { data = JSON.parse(localStorage.getItem(key)); } catch {}
  const valid = (letter, home) => letter?.recipient === home.recipient &&
    Object.hasOwn(leaves, letter.kind) && letter.image?.startsWith("data:image/jpeg;base64,");
  const delivered = {};
  for (const home of leafHomes)
    if (valid(data?.delivered?.[home.recipient], home)) delivered[home.recipient] = data.delivered[home.recipient];
  return {pending:leafHomes.some(home => valid(data?.pending, home)) ? data.pending : null, delivered};
}

function buildHome(parent, groundY, home) {
  const g = new T.Group();
  const [x,z] = home.p;
  g.position.set(x, groundY(x,z-1.3), z-1.3);
  parent.add(g);
  if (home.recipient === "squirrel") {
    lathe(g, 0x976340, 0,0,0, [[.78,0],[.62,.25],[.57,1.35],[.5,1.42],[0,1.42]]);
    oval(g, 0x48382d, -.18,.52,.51,.31,.42,.11);
    const pet = redSquirrel().root;
    pet.position.set(-.67,0,.57);
    pet.rotation.y = .3;
    g.add(pet);
  } else {
    box(g,0x967451,0,.53,0,.14,1.06,.14);
    box(g,0xe8bd88,0,1.26,0,.86,.75,.62);
    for (const k of [-1,1]) box(g,0x688575,k*.25,1.74,0,.6,.09,.82).rotation.z = -k*.44;
    oval(g,0x574236,0,1.36,.31,.15,.15,.03);
    box(g,0xa27549,0,1.01,.43,.66,.06,.32);
    oval(g,0x8c7054,-.21,1.14,.51,.14,.13,.11);
    oval(g,0xcc8156,-.19,1.26,.54,.11,.11,.11);
    oval(g,0x42382d,-.15,1.28,.63,.02,.02,.016);
    oval(g,0xdfac60,-.12,1.23,.62,.06,.027,.035);
  }
  box(g,0x8e6d4e,.84,.43,.29,.1,.86,.1);
  box(g,0xb98956,.84,.91,.29,.85,.57,.075);
  const art = new T.Mesh(new T.PlaneGeometry(.79,.51),new T.MeshBasicMaterial({color:0xf3dfae}));
  art.position.set(.84,.91,.332);
  g.add(art);
  return art;
}

export function makeLeafMail(parent, groundY) {
  let state = read();
  const art = new Map(leafHomes.map(h => [h.recipient,buildHome(parent,groundY,h)]));
  const loader = new T.TextureLoader();
  function display(letter) {
    const surface = art.get(letter.recipient);
    loader.load(letter.image, texture => {
      if (state.delivered[letter.recipient]?.image !== letter.image) return texture.dispose();
      texture.colorSpace = T.SRGBColorSpace;
      surface.material.map?.dispose();
      surface.material.map = texture;
      surface.material.color.set(0xffffff);
      surface.material.needsUpdate = true;
    });
  }
  Object.values(state.delivered).forEach(display);
  function save(next) {
    localStorage.setItem(key, JSON.stringify(next));
    state = next;
  }
  return {
    get pending() { return state.pending; },
    picture: home => state.delivered[home.recipient],
    seal(home, kind, image) {
      const current = read();
      if (current.pending) throw new Error("已有待送的画信");
      save({...current, pending:{recipient:home.recipient,kind,image}});
    },
    deliver(home) {
      const current = read();
      const letter = current.pending;
      if (letter?.recipient !== home.recipient) return;
      save({pending:null, delivered:{...current.delivered,[home.recipient]:letter}});
      display(letter);
    }
  };
}
