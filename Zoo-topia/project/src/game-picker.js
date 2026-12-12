import {starSlideName} from "./rebuilt/star-slide.js";
import { isFavorite, favorite, favoriteChange } from "./game-favorites.js";
import {gameHint} from "./stamp-guide.js";
import {playSteps, pictureMarkup} from "./play-pictures.js";
const groups = ["全部", "去兜风", "动手做", "玩挑战", "收藏"];
const topics = {
  motorferry:"摩托 骑行 船 渡轮 海岛 码头 跳板 绑带 轮渡 过海 岛邮 邮袋 联运 海豚",
  squirrel:"小动物 松鼠 秋天 枫叶 冬天 下雪 树林 榛子 脚印 藏果",
  sailplane:"滑翔 滑翔机 飞机 机场 缆绳 山风 飞行 驾驶舱 草坪 降落 清晨 雪 枫叶",
  sandcastle:"潮汐 海湾 大海 沙子 沙滩 沙堡 城堡 挖沙 沙桶 涨潮 夜光 贝壳",
  harbourpilot:"游轮 邮轮 驾驶 大船 靠岸 桥 舵 船长 码头 系缆 海湾",
  reefsub:"游轮 潜艇 潜水艇 驾驶 海底 水母 海龟 蓝点鳐 声呐 海湾",
  millgarden:"水车 水槽 水渠 浇花 花园 闸门 溪谷 搭建",
  papersnow:"雪花 剪纸 手工 纸艺 雪晶 贴纸",
  mirrors:"万花筒 博物馆 镜子 花窗 手工 彩色 枫叶 雪花 光学",
  weatherflight:"飞机 自由驾驶 气象 航线 飞行 驾驶舱 晨雾 枫籽 雪晶",
  promenade:"游轮 邮轮 大船 甲板 船钟 信号旗 灯塔 望远镜",
  sailboat: "帆船 船 海湾 航海 海风 浮标 舵 水獭",
  butterflies: "花园 玻璃花房 蝴蝶 幼虫 昆虫 自然 观察 拍照 帝王蝶 黑凤蝶",
  orchardtrain: "火车 铁路 蒸汽 果园 送货 水果 苹果 梨 木轨",
  iceskate: "冬天 下雪 冰场 滑冰 溜冰 冰鞋 企鹅 画画",
  picnic: "野餐 胡萝卜 小兔",
  flowercart: "种花 花园 春天 浇水",
  snowsled: "冬天 下雪 雪山 滑雪",
  snow: "冬天 下雪 堆雪人",
  paperglider: "折纸 飞机 风向",
  plane: "飞机 飞行 观光",
  fireduet: "萤火虫 夏夜 音乐 双人 合作",
  skywriter: "飞机 飞行 绘画 画画",
  flightlesson: "飞机 飞行 穿圈",
  pond: "潜水 水下 金鱼 小龟 河虾",
  shellcove: "船 海岛 沙滩 灯塔 贝壳",
  post: "游轮 送信 盖章",
  kite: "天空 风筝",
  stargaze: "星空 星座 望远镜 夜晚",
  composer: "音乐 作曲 音乐盒",
  woodrail: "铁路 火车 铁轨 搭建",
  leafletter: "森林 写信 送信 叶子 拓印 小动物 松鼠 知更鸟",
  leaf: "森林 寻叶 叶子 花草 树叶 枫叶 叶子拓印 画画 秋天",
  cablecar: "秋天 枫叶 晨雾 雾气 冬天 下雪 山顶 缆车",
  flotilla: "船 夜晚 灯笼 荷花灯",
  beacon: "海洋 灯塔 夜晚 灯光",
  seaplane: "飞机 飞行 送信 邮递员 水面 起飞 岛邮 邮袋 联运 海图 航拍 地标 双帆艇 红灯船 测风浮台",
  whalewatch: "船 观鲸 鲸鱼 海洋 望远镜 游轮",
  canallock: "船 水闸 游轮",
  cruise: "船 游轮 汽笛 航行",
  clouds: "飞机 飞行 云朵 云兔 云鲸",
  teatune: "音乐 节奏 杯子",
  regatta: "船 划船 河流",
  vitrail: "城堡 拼图 彩窗",
  balloonride: "飞行 天空 热气球 清晨 晨雾 雾气 光环",
  helmetpaint: "摩托 骑行 头盔 画画",
  motortrail: "摩托 骑行 拍照 路书",
  motor: "摩托 骑行 爸爸",
  scooter: "滑板车 风铃 骑行",
  starslide: "滑滑梯 过山车 盘旋 爬楼 彩虹 星星 星铃",
};

export const voyageLabels = {cruise:"登上星河游轮", plane:"乘坐双翼飞机"};
export function gameCards(stationNames, voyageNames = voyageLabels) {
  return [
    ["starslide",starSlideName,"去兜风","data-star-slide"],
    ["butterflies",stationNames.butterflies,"玩挑战",'data-station="butterflies"'],
    ["iceskate", stationNames.iceskate, "玩挑战", 'data-station="iceskate"'],
    ["picnic", "兔芽的野餐篮", "玩挑战", "data-picnic-trip"],
    [
      "flowercart",
      stationNames.flowercart,
      "动手做",
      'data-station="flowercart"',
    ],
    ["snowsled", stationNames.snowsled, "去兜风", 'data-station="snowsled"'],
    ["snow", stationNames.snowfriend, "动手做", 'data-station="snowfriend"'],
    [
      "paperglider",
      stationNames.paperglider,
      "玩挑战",
      'data-station="paperglider"',
    ],
    ["plane", voyageNames.plane, "去兜风", 'data-voyage="plane"'],
    ["fireduet", stationNames.fireduet, "玩挑战", 'data-station="fireduet"'],
    ["skywriter", stationNames.skywriter, "动手做", 'data-station="skywriter"'],
    ["motorferry",stationNames.motorferry,"去兜风",'data-station="motorferry"'],
    ["sailplane",stationNames.sailplane,"去兜风",'data-station="sailplane"'],
    ["weatherflight","气象小飞行员","去兜风","data-weather-flight"],
    ["flightlesson", "彩环飞行课", "玩挑战", "data-flight-school"],
    ["pond", stationNames.pond, "玩挑战", 'data-station="pond"'],
    ["shellcove", stationNames.shellcove, "去兜风", 'data-station="shellcove"'],
    ["post", "河岸邮局", "动手做", "data-river-post"],
    ["kite", stationNames.kite, "玩挑战", 'data-station="kite"'],
    ["stargaze", stationNames.stargaze, "玩挑战", 'data-station="stargaze"'],
    ["composer", "纸带八音盒", "动手做", "data-paper-studio"],
    ["orchardtrain", stationNames.orchardtrain, "去兜风", 'data-station="orchardtrain"'],
    ["woodrail", stationNames.woodrail, "动手做", 'data-station="woodrail"'],
    ["leafletter", "叶子画信", "动手做", "data-leaf-letter"],
    ["leaf", "树叶拓印", "动手做", "data-leaf-studio"],
    ["cablecar", stationNames.cablecar, "去兜风", 'data-station="cablecar"'],
    ["promenade",stationNames.promenade,"去兜风",'data-station="promenade"'],
    ["sailboat",stationNames.sailboat,"去兜风",'data-station="sailboat"'],
    ["flotilla", stationNames.flotilla, "去兜风", 'data-station="flotilla"'],
    ["beacon", stationNames.beacon, "动手做", 'data-station="beacon"'],
    ["seaplane", stationNames.seaplane, "去兜风", 'data-station="seaplane"'],
    [
      "whalewatch",
      stationNames.whalewatch,
      "去兜风",
      'data-station="whalewatch"',
    ],
    ["canallock", stationNames.canallock, "玩挑战", 'data-station="canallock"'],
    ["cruise", voyageNames.cruise, "去兜风", 'data-voyage="cruise"'],
    ["clouds", "云朵捉迷藏", "玩挑战", "data-cloud-hunt"],
    ["teatune", stationNames.teatune, "玩挑战", 'data-station="teatune"'],
    ["regatta", stationNames.regatta, "玩挑战", 'data-station="regatta"'],
    ["squirrel",stationNames.squirrel,"玩挑战",'data-station="squirrel"'],
    ["sandcastle",stationNames.sandcastle,"动手做",'data-station="sandcastle"'],
    ["harbourpilot",stationNames.harbourpilot,"玩挑战",'data-station="harbourpilot"'],
    ["reefsub",stationNames.reefsub,"去兜风",'data-station="reefsub"'],
    ["millgarden",stationNames.millgarden,"动手做",'data-station="millgarden"'],
    ["papersnow",stationNames.papersnow,"动手做",'data-station="papersnow"'],
    ["mirrors",stationNames.mirrors,"动手做",'data-station="mirrors"'],
    ["vitrail", stationNames.vitrail, "动手做", 'data-station="vitrail"'],
    ["balloonride", "织彩热气球", "去兜风", 'data-voyage="balloonride"'],
    ["helmetpaint", "骑行头盔工坊", "动手做", "data-helmet-studio"],
    ["motortrail", "和爸爸的骑行路书", "去兜风", "data-motor-trail"],
    ["motor", "和爸爸骑摩托", "去兜风", 'data-outing="motor"'],
    ["scooter", "骑滑板车", "去兜风", 'id="rent-scooter"'],
  ];
}

export function gamePicker(stationNames, voyageNames) {
  const cards = gameCards(stationNames, voyageNames);
  const filters = groups.map(
    (name, i) =>
      `<button type="button" data-game-filter="${name}" aria-pressed="${i === 0}" aria-controls="game-cards" aria-label="${name}" title="${name}"><span class="play-symbol" aria-hidden="true" data-symbol="${["🎮","🚲","🎨","🏆","⭐"][i]}"></span></button>`,
  );
  const buttons = cards.map(
    ([image, name, group, action]) =>
      `<button type="button" class="game-card" aria-label="${name}" ${action} data-game-id="${image}" data-game-group="${group}"><img src="/rebuilt/game-covers/${image}.webp" width="360" height="210" decoding="async" alt=""><span>${name}</span></button>`,
  );
  return `<button type="button" class="game-preview-mode" data-game-preview aria-controls="game-preview" aria-pressed="false" aria-label="看玩法" title="看玩法"><i data-icon="book-open" aria-hidden="true"></i><span class="control-caption">看玩法</span></button><div class="game-filters" data-direction-row role="group" aria-label="选择玩法">${filters.join("")}<button type="button" class="game-find" data-game-find aria-label="找游戏" aria-expanded="false" aria-controls="park-game-search"><i class="game-glass" aria-hidden="true"></i></button></div>
  <div class="game-search" id="park-game-search" hidden><input type="search" data-game-query aria-label="搜索游戏" placeholder="游戏名、天气或载具" autocomplete="off"><button type="button" data-end-search aria-label="收起搜索" title="收起搜索"><i data-icon="x"></i></button></div>
  <div class="game-shelf-actions" hidden><button type="button" data-edit-stars>挑选收藏</button></div><p class="game-empty" role="status" hidden></p>
  <div class="games-list" id="game-cards">${buttons.join("")}</div>
  <section id="game-preview" class="game-preview" aria-label="玩法预览" hidden><div aria-live="polite"><strong></strong><div class="preview-steps"></div><p></p></div>
  <div class="preview-choices" hidden><button type="button" data-preview-read aria-label="再听一次" title="再听一次" hidden><i data-icon="volume-2"></i></button><button type="button" class="primary" data-preview-play aria-label="就玩这个" title="就玩这个"><span class="play-symbol" aria-hidden="true" data-symbol="▶️"></span></button></div></section>`;
}

export function bindGameFilters(body,narrator,onLaunch) {
  const filters = body.querySelector(".game-filters"),
    list = body.querySelector(".games-list"),
    cards = [...list.querySelectorAll(".game-card")],
    manage = body.querySelector("[data-edit-stars]"),
    actions = body.querySelector(".game-shelf-actions"),
    empty = body.querySelector(".game-empty"),
    find = body.querySelector("[data-game-find]"),
    searchRow = body.querySelector(".game-search"),
    query = searchRow.querySelector("input"),
    preview=body.querySelector("#game-preview"), previewTitle=preview.querySelector("strong"), previewHint=preview.querySelector("p"),
    previewActions=preview.querySelector(".preview-choices"), voice=preview.querySelector("[data-preview-read]"),
    mode=body.querySelector("[data-game-preview]"),panel=body.closest("dialog");
  panel.querySelector("#close").before(mode);
  let selected=null,previewing=false,launching=false;
  const previewWords = () => selected ? selected.getAttribute("aria-label")+"。"+previewHint.textContent : "";
  narrator.bind(voice,"再听一次",previewWords);
  function choosePreview(card){
    narrator.stop();
    selected?.classList.remove("preview-selected");selected?.removeAttribute("aria-current");selected=card;
    previewActions.hidden=!card;
    previewTitle.textContent=card?card.getAttribute("aria-label"):"点一张图，看看怎么玩";
    previewHint.textContent=card?gameHint(card.dataset.gameId):"";
    const steps = card ? playSteps[card.dataset.gameId] : [];
    preview.querySelector(".preview-steps").innerHTML = (steps || []).map(([art, caption]) =>
      '<span class="play-step">'+pictureMarkup(art)+'<b>'+caption+'</b></span>').join('<i aria-hidden="true">›</i>');
    if(!card)return;
    card.classList.add("preview-selected");card.setAttribute("aria-current","true");
    narrator.paint();
    narrator.announce(previewWords(),voice);
  }
  function togglePreview(on){
    previewing=on;mode.setAttribute("aria-pressed",String(on));preview.hidden=!on;
    choosePreview(null);
  }
  mode.onclick=()=>{editing=false;togglePreview(!previewing);draw();};
  preview.querySelector("[data-preview-play]").onclick=()=>{
    if(!selected||selected.hidden)return;
    narrator.stop();launching=true;
    try{selected.click();}finally{launching=false;}
  };
  let group = groups[0],
    editing = false;
  const normalize = (s) => s.normalize("NFKC").toLocaleLowerCase().trim();
  const entries = cards.map((card) => ({
    card,
    id: card.dataset.gameId,
    text: normalize(
      [
        card.textContent,
        topics[card.dataset.gameId] ?? "",
        card.dataset.gameGroup,
      ].join(" "),
    ),
  }));
  const pinned = new Set(
    entries.filter(({ id }) => isFavorite(id)).map(({ id }) => id),
  );
  function draw() {
    const words = normalize(query.value).split(/\s+/).filter(Boolean),
      personal = group === "收藏";
    let count = 0;
    for (const { card, id, text } of entries) {
      const marked = pinned.has(id);
      card.hidden =
        !(personal
          ? editing || marked
          : group === "全部" || group === card.dataset.gameGroup) ||
        !words.every((word) => text.includes(word));
      card.classList.toggle("is-favorite", marked);
      if (editing) card.setAttribute("aria-pressed", String(marked));
      else card.removeAttribute("aria-pressed");
      if (!card.hidden) count++;
    }
    if(selected?.hidden)choosePreview(null);
    for (const btn of filters.querySelectorAll("[data-game-filter]"))
      btn.setAttribute(
        "aria-pressed",
        String(btn.dataset.gameFilter === group),
      );
    manage.textContent = editing ? "选好了" : "挑选收藏";
    actions.hidden = !personal;
    list.classList.toggle("choosing-stars", editing);
    empty.hidden = !!count;
    empty.textContent = count
      ? ""
      : words.length
        ? "没有找到，换个词试试"
        : "还没有收藏，点「挑选收藏」选喜欢的游戏。";
  }
  filters.onclick = (event) => {
    const selected = event.target.closest("[data-game-filter]");
    if (!selected) return;
    group = selected.dataset.gameFilter;
    editing = false;
    draw();
    list.scrollTop = 0;
  };
  function endSearch() {
    query.value = "";
    searchRow.hidden = true;
    find.setAttribute("aria-expanded", "false");
    draw();
    find.focus();
  }
  find.onclick = () => {
    if (!searchRow.hidden) {
      endSearch();
      return;
    }
    searchRow.hidden = false;
    find.setAttribute("aria-expanded", "true");
    query.focus();
  };
  searchRow.querySelector("[data-end-search]").onclick = endSearch;
  query.oninput = () => {
    draw();
    list.scrollTop = 0;
  };
  query.onkeydown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      endSearch();
    }
  };
  manage.onclick = () => {
    if(previewing)togglePreview(false);
    editing = !editing;
    draw();
    list.scrollTop = 0;
  };
  list.addEventListener(
    "click",
    (e) => {
      if (launching||(!editing&&!previewing)) {
        if (e.target.closest("[data-game-id]")) onLaunch?.();
        return;
      }
      const card = e.target.closest("[data-game-id]");
      if (!card) return;
      e.preventDefault();
      e.stopPropagation();
      if(previewing){choosePreview(card);return;}
      const id = card.dataset.gameId,
        on = !pinned.has(id);
      favorite(id, on);
      if (on) pinned.add(id);
      else pinned.delete(id);
      draw();
    },
    true,
  );
  // Keep an open shelf in sync. Dispose the listener when the sheet is reused or closed.
  const changed = (e) => {
    if (!favoriteChange(e)) return;
    pinned.clear();
    for (const { id } of entries) if (isFavorite(id)) pinned.add(id);
    draw();
  };
  const observe = new MutationObserver(() => {
    if (!list.isConnected) clean();
  });
  function clean() {
    mode.remove();
    window.removeEventListener("storage", changed);
    panel?.removeEventListener("close", clean);
    observe.disconnect();
  }
  observe.observe(body, { childList: true });
  panel?.addEventListener("close", clean);
  window.addEventListener("storage", changed);
  draw();
}
