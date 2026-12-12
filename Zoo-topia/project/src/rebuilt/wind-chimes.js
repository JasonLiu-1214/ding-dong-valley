import { Shape } from "three";
import { brass, cedar, enamel, honey, ivory, rose, walnut } from "./fairground.js";
import { bakeAssembly, box, oval, plaque, point, revolve, rod, toroid } from "./sculpt.js";

function rabbitBell() {
  const shape = new Shape();
  shape.moveTo(-.23, -.12);
  shape.quadraticCurveTo(-.16, -.05, -.17, .05);
  shape.quadraticCurveTo(-.17, .16, -.09, .19);
  shape.bezierCurveTo(-.16, .49, -.04, .52, -.01, .22);
  shape.lineTo(.03, .22);
  shape.bezierCurveTo(.065, .47, .19, .43, .10, .18);
  shape.quadraticCurveTo(.17, .14, .17, .05);
  shape.quadraticCurveTo(.16, -.05, .23, -.12);
  shape.quadraticCurveTo(0, -.20, -.23, -.12);
  return shape;
}

export function makeWindChimes(groundY) {
  const root = point("风铃谷的风铃");
  const bell = rabbitBell();
  const sites = [
    { name:"石桥入口风铃", x:6.65, z:22.3, angle:.1, coat:enamel, notes:[587,740,880] },
    { name:"风铃树屋小径风铃", x:-18.95, z:.35, angle:.65, coat:enamel, notes:[523,659,784] },
  ];

  function place({name, x, z, angle, coat, notes}, index) {
    const post = point(name, [x,groundY(x,z),z]);
    post.rotation.y = angle;
    root.add(post);
    revolve(post, walnut, [[.21,0],[.23,.075],[.16,.19],[.125,.26]], 12);
    box(post, cedar, [0,1.38,0], [.19,2.7,.20]);
    box(post, coat, [.49,2.66,0], [1.18,.18,.24]);
    box(post, honey, [.49,2.77,0], [1.22,.055,.28]);
    rod(post, walnut, [0,2.14,0], [.56,2.56,0], .048);
    for (const zSide of [-.121,.121]) {
      plaque(post, honey, bell, .023, [0,2.03,zSide]);
      for (const xEye of [-.055,.055])
        oval(post, walnut, [xEye,2.075,zSide*1.25],[.018,.018,.013],undefined,8);
    }

    const pendulum = point("悬挂架", [.70,2.54,0]);
    post.add(pendulum);
    rod(pendulum, brass, [0,0,0], [0,-.17,0], .012);
    revolve(pendulum, coat, [[.22,-.20],[.22,-.16],[.10,-.07]], 16);
    const tubes = [[-.15,0,.38],[.14,-.08,.30],[.04,.14,.43]].map(([tx,tz,length], n) => {
      const tube = point("风铃铜管", [tx,-.18,tz]);
      pendulum.add(tube);
      rod(tube, walnut, [0,0,0], [0,-.12,0], .008);
      const finish = n === 1 ? ivory : brass;
      const bottom = -.12-length;
      revolve(tube, finish, [[.035,bottom],[.051,bottom],[.051,-.12],[.035,-.12],[.035,bottom]], 12);
      for (const y of [bottom+.035,-.15])
        toroid(tube, honey, .051,.008,[0,y,0],[Math.PI/2,0,0],12);
      return tube;
    });
    const sail = point("风摆", [0,-.16,0]);
    pendulum.add(sail);
    rod(sail, brass, [0,0,0], [0,-.71,0], .009);
    oval(sail, walnut, [0,-.39,0], [.054,.042,.054],undefined,10);
    plaque(sail, coat, bell, .02, [0,-.77,0], [.38,.38,1]);
    bakeAssembly(sail);
    bakeAssembly(pendulum,[...tubes,sail]);
    bakeAssembly(post,[pendulum]);
    return {post, pendulum, tubes, sail, notes, index, nextRing:0};
  }

  const chimes = sites.map(place);
  return {
    root,
    addSlide(x,z) {
      chimes.push(place({name:"星糖滑梯风铃", x,z, angle:-.1, coat:rose, notes:[659,831,988]}, chimes.length));
    },
    update(clock, listener, note) {
      for (const chime of chimes) {
        const {post,pendulum,tubes,sail,index} = chime;
        const phase = clock * 1.45 + index * 2.13;
        const gust = .45 + .55 * Math.sin(phase*.29)**2;
        pendulum.rotation.set(Math.sin(phase*.63)*.09*gust,.04*Math.sin(phase*.42),Math.sin(phase)*.13*gust);
        tubes.forEach((tube,n) => {
          tube.rotation.z = Math.sin(phase*1.6+n)*.11*gust;
          tube.rotation.x = Math.cos(phase*1.35+n)*.08*gust;
        });
        sail.rotation.z = Math.sin(phase*1.27+.7)*.32*gust;
        if (!listener || clock < chime.nextRing) continue;
        const distance = Math.hypot(listener.x-post.position.x, listener.y-post.position.y-1.5, listener.z-post.position.z);
        if (distance >= 8) continue;
        const volume = .33*(1-distance/8)**1.5;
        const tone = Math.floor(clock*.67+index)%chime.notes.length;
        note(chime.notes[tone],0,.94,volume);
        note(chime.notes[(tone+1)%chime.notes.length],.13,.81,volume*.55);
        chime.nextRing = clock+3.2+gust*2.5;
      }
    },
  };
}
