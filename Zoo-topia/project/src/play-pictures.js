// Each pair is a picture and the short, visible action beneath it.
export const playSteps = {
  starslide: [["👣","爬楼梯"],["⭐","坐下滑"],["bell","穿过星铃"]],
  butterflies: [["monarchlarva","找幼虫"],["camera","拍下来"],["book","排一排"]],
  iceskate: [["⛸️","穿冰鞋"],["⭐","沿星星滑"]],
  picnic: [["water","浇花"],["carrot","拔萝卜"],["camera","一起拍照"]],
  flowercart: [["sunflower","选朵花"],["sow","种下去"],["water","浇水"]],
  snowsled: [["🛷","推雪橇"],["wheel","转方向"],["bell","碰风铃"]],
  snow: [["⚪","滚雪球"],["🧣","戴围巾"]],
  paperglider: [["plane","选飞机"],["🎯","对准圈"],["plane","放飞"]],
  plane: [["plane","上飞机"],["camera","拍风景"]],
  fireduet: [["🥁","敲小鼓"],["bell","摇铃铛"]],
  skywriter: [["🖍️","画条线"],["plane","飞一遍"]],
  motorferry: [["🏍️","骑上船"],["🔗","扣两条绑带"],["boat","出港"]],
  sailplane: [["plane","起飞"],["🌀","盘一圈"],["🛬","降落"]],
  weatherflight: [["plane","起飞"],["map","选地点"],["snow","找雪晶"]],
  flightlesson: [["wheel","调方向"],["⭕","穿彩环"]],
  pond: [["🐠","找小鱼"],["camera","拍下来"]],
  shellcove: [["boat","坐渡船"],["🐚","捡贝壳"]],
  post: [["💮","盖邮戳"],["boat","坐船送信"]],
  kite: [["🪁","拖风筝"],["bell","碰风铃"]],
  stargaze: [["binoculars","转镜筒"],["⭐","找星星"]],
  composer: [["hand","点格子"],["note","听一听"]],
  orchardtrain: [["train","开火车"],["🍎","装水果"],["train","送回站"]],
  woodrail: [["🛤️","接轨道"],["train","跑一圈"]],
  leafletter: [["leaf","捡叶子"],["🖍️","拓画信"],["✉️","去送信"]],
  leaf: [["leaf","找叶子"],["🖍️","来回擦"],["book","收起来"]],
  cablecar: [["🚡","坐缆车"],["camera","拍风景"]],
  promenade: [["🚩","升旗"],["bell","摇船钟"],["binoculars","望灯塔"]],
  sailboat: [["boat","升帆"],["wheel","绕浮标"]],
  flotilla: [["boat","选花船"],["🪷","放花灯"]],
  beacon: [["🪟","开灯窗"],["paint","选灯色"]],
  seaplane: [["📦","选邮包"],["plane","起飞"],["🛬","落水面"]],
  whalewatch: [["boat","到浮标"],["binoculars","找鲸鱼"],["camera","拍下来"]],
  canallock: [["🚪","开闸门"],["💧","调水位"],["boat","过船闸"]],
  cruise: [["🚢","上游轮"],["bell","鸣汽笛"]],
  clouds: [["☁️","找动物云"],["hand","点一点"]],
  teatune: [["🎵","听杯声"],["☕","照着敲"]],
  regatta: [["➡️","选航道"],["🛶","划过花门"]],
  squirrel: [["🌰","藏榛子"],["snow","雪里找"]],
  sandcastle: [["🥄","挖水沟"],["🪣","扣沙塔"],["🌊","涨潮"]],
  harbourpilot: [["wheel","掌舵"],["⚓","靠码头"],["🪢","系绳子"]],
  reefsub: [["🔎","找海龟"],["🪟","开观察窗"],["camera","拍下来"]],
  millgarden: [["🔄","转水槽"],["💧","引水"],["sunflower","看花开"]],
  papersnow: [["scissors","剪花口"],["snow","展开看"],["book","收起来"]],
  mirrors: [["💎","放彩片"],["🔄","转一转"],["book","收花窗"]],
  vitrail: [["🪟","选玻璃"],["🔄","转花纹"]],
  balloonride: [["🎈","坐吊篮"],["☁️","升高看看"]],
  helmetpaint: [["paint","选颜色"],["⭐","贴图案"],["🏍️","去骑车"]],
  motortrail: [["🏍️","骑到路牌"],["camera","拍风景"],["book","做路书"]],
  motor: [["🏍️","坐后座"],["wheel","转方向"]],
  scooter: [["🛴","蹬一脚"],["bell","找风铃"]],
};

const garden = new Set(["camera","sunflower","sow","water","house","trail"]);
export function picturePath(key) {
  if (!/^[a-z]+$/.test(key)) return "";
  return "/rebuilt/" + (garden.has(key) ? "flower-tools/" : "play-guide/") + key + ".webp";
}
export function pictureMarkup(key) {
  const path = picturePath(key);
  return path ? '<img class="play-picture" src="'+path+'" alt="" draggable="false">' :
    '<span class="play-symbol" aria-hidden="true" data-symbol="'+key+'"></span>';
}

const actionArt = {camera:"camera", plane:"plane", rail:"train", sailboat:"boat",
  map:"map", "book-open":"book", "music-2":"note", music:"note", bell:"bell",
  snowflake:"snow", leaf:"leaf", carrot:"carrot", "flower-2":"sunflower",
  footprints:"trail", eye:"binoculars", "gamepad-2":"gamepad", hand:"hand", "watering-can":"water",
  ship:"🚢", waves:"🌊", droplet:"💧", mountain:"⛰️", stamp:"💮",
  flag:"🚩", rabbit:"🐇", star:"⭐", wind:"💨", balloon:"🎈", sun:"☀️"};
const actionSymbols = [
  [/坐下滑出去/, "🛝"], [/爬上去|登上滑梯/, "🪜"], [/沿楼梯下去|回到地面/, "⬇️"],
  [/停一停|暂停|停车|慢慢停/, "⏸️"], [/继续回放|继续巡游|继续骑行/, "▶️"],
  [/起飞|再飞一次/, "🛫"], [/落地|落回|返航/, "🛬"], [/剪/, "scissors"],
  [/浇水|浇花/, "water"], [/划桨|划回|掌舵/, "wheel"], [/鸣笛|汽笛/, "📣"],
  [/撤|重来|再试/, "↶"], [/关门|开门|打开.+大门/, "🚪"], [/邮包|邮袋/, "📮"],
  [/绑带|系绳/, "🪢"], [/减速|刹车/, "➖"], [/加速|加快/, "➕"],
];
export function actionPicture(symbol, label = "") {
  if (symbol === "jump") return null;
  return actionSymbols.find(([pattern]) => pattern.test(label))?.[1] || actionArt[symbol];
}

// In the same order as the station's controls. Dynamic captions stay on the native buttons.
const stationPictures = {
  motorferry:["⛓️","🪢","camera","📮"], squirrel:["book","🐿️","camera"],
  sailplane:["map","🌿","🍁","🛑"], sandcastle:["🥄","🪣","🐚","✋","↶","💧","map","leaf"],
  harbourpilot:["map","⚙️","⬅️","➡️","wheel","📣"], reefsub:["map","⚙️","🪟","wheel"],
  millgarden:["🪵","💧","🧩","map","camera","sunflower"],
  papersnow:["●","▲","🌙","leaf","scissors","↶","paint","book","snow"],
  promenade:["⚓","bell","binoculars","🚢","camera","🔎","🕊️","🐠","wheel"],
  mirrors:["✤","✶","✴","🍁","snow","🌸","💎","➖","🔄","✋","book","🌈"],
  sailboat:["bell","💨","🟠","🔵","🟣","➖","➕","wheel","map","camera","🔄"],
  butterflies:["monarchadult","swallowadult","monarchegg","monarchlarva","monarchpupa","monarchadult","🪴","book","⏸","🔎"],
  orchardtrain:["🍎","🍐","↶","⏩","📣","🛤️","camera"],
  iceskate:["⛸️","⭕","♾️","book","📥","camera","🔄","map"],
  cablecar:["🌅","🍁","snow","camera"], flotilla:["🐟","🕊️","🐇","✉️","camera","boat"],
  seaplane:["📦","📮","➖","➕","🪟","book","map","binoculars","camera"],
  whalewatch:["🌁","🌙","🗼","book"], fireduet:["🥁","bell","note","🎼"],
  skywriter:["🖍️"], canallock:["⬇️","⬆️","💧","🌊","🚢"],
  snowsled:["🌲","🧊","☕","⛸️"], paperglider:["🐦","🕊️","plane"],
  woodrail:["🔄","┃","╭","➖","🧩","train"], pond:["🌿","🪵","🪨"],
  shellcove:["💡","boat","🚢","🪣"], teatune:["🌸","leaf","🔔","🌼"],
  vitrail:["↖","↗","↙","↘"], regatta:["⬅","⬆","➡","🛶"],
};
export function markChoice(button, id, index, label) {
  let key = stationPictures[id]?.[index];
  if (id === "snowfriend") key = ({"帮我滚一段":"⚪","换帽子":"🎩","换围巾":"🧣","摆好雪人":"⛄"})[label];
  // The six shutters already show their own illuminated state and number.
  key ||= actionPicture(null, label);
  button.title = label;
  if (!key || /^\d+$/.test(label)) return;
  const path = picturePath(key);
  button.dataset.playChoice = path ? "" : key;
  if (path) button.style.setProperty("--tool-art", 'url("' + path + '")');
}
