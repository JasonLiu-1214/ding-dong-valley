import * as T from "three";

const pages = [
  { title: "出发的小兔", sky: "#c2dedc", bottom: "#f2cf96", scene: "home" },
  { title: "树梢的风铃", sky: "#a8c9c9", bottom: "#e3be97", scene: "tree" },
  { title: "坐上星星轮", sky: "#3b5574", bottom: "#c99589", scene: "wheel" },
];
function storyPlate({ title, sky, bottom, scene }, index) {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 576;
  const d = cv.getContext("2d"),
    gradient = d.createLinearGradient(0, 0, 0, 576);
  gradient.addColorStop(0, sky);
  gradient.addColorStop(1, bottom);
  d.fillStyle = gradient;
  d.fillRect(0, 0, 1024, 576);
  const ellipse = (x, y, w, h, angle, color) => {
    d.fillStyle = color;
    d.beginPath();
    d.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    d.fill();
  };
  const stroke = (points, color, width) => {
    d.strokeStyle = color;
    d.lineJoin = "round";
    d.lineCap = "round";
    d.lineWidth = width;
    d.beginPath();
    points.forEach(([x, y], i) => (i ? d.lineTo(x, y) : d.moveTo(x, y)));
    d.stroke();
  };
  ellipse(812, 104, 45, 45, 0, "#f4db9b");
  for (let i = 0; i < 9; i++) {
    const x = i * 159 - 70,
      y = 416 + 32 * Math.sin(i * 1.7);
    ellipse(x, y, 182, 84, -0.17, "#8da68f");
  }
  ellipse(515, 602, 744, 206, 0, "#738e72");
  if (scene === "home") {
    for (let i = 0; i < 2; i++) {
      const x = 614 + i * 152;
      d.fillStyle = "#d7998e";
      d.fillRect(x, 263, 160, 124);
      d.fillStyle = "#467c77";
      d.beginPath();
      d.moveTo(x - 9, 269);
      d.lineTo(x + 77, 164 - i * 13);
      d.lineTo(x + 167, 269);
      d.closePath();
      d.fill();
      ellipse(x + 80, 302, 19, 23, 0, "#f6d58f");
    }
    d.fillStyle = "#416e69";
    d.fillRect(733, 327, 47, 62);
    ellipse(756, 328, 24, 23, 0, "#416e69");
  } else if (scene === "tree") {
    stroke(
      [
        [712, 383],
        [727, 292],
        [722, 173],
      ],
      "#835e43",
      35,
    );
    for (let i = 0; i < 5; i++) {
      const a = i * 0.66 + 0.22;
      stroke(
        [
          [723, 286],
          [721 + 100 * Math.cos(a), 209 - 58 * Math.sin(a)],
        ],
        "#79573f",
        15,
      );
    }
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39;
      ellipse(
        724 + 103 * Math.cos(a),
        185 + 43 * Math.sin(a),
        62,
        47,
        a,
        "#638751",
      );
    }
    for (let i = 0; i < 3; i++) {
      const x = 626 + i * 68;
      stroke(
        [
          [x, 211],
          [x, 261 + i * 8],
        ],
        "#bc965b",
        3,
      );
      ellipse(x, 272 + i * 8, 14, 17, 0, "#f5d48f");
    }
  } else {
    stroke(
      [
        [620, 399],
        [729, 223],
        [835, 398],
      ],
      "#5a887f",
      16,
    );
    const x = 727,
      y = 223,
      r = 115;
    d.strokeStyle = "#e4b575";
    d.lineWidth = 6;
    d.beginPath();
    d.arc(x, y, r, 0, Math.PI * 2);
    d.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        c = x + Math.cos(a) * r,
        s = y + Math.sin(a) * r;
      stroke(
        [
          [x, y],
          [c, s],
        ],
        "#d8b887",
        3,
      );
      ellipse(c, s + 12, 14, 10, 0, i % 2 ? "#dc9b91" : "#709e96");
      ellipse(c, s + 3, 5, 3, 0, "#ffe39e");
    }
  }
  // Bunny printed in ink, wearing the same green travelling coat as the playable model.
  ellipse(333, 387, 48, 63, 0.05, "#44847b");
  ellipse(327, 298, 58, 52, 0, "#fbefd7");
  ellipse(303, 232, 14, 43, -0.23, "#fbefd7");
  ellipse(340, 230, 14, 47, 0.1, "#fbefd7");
  ellipse(304, 230, 6, 30, -0.23, "#edc3ad");
  ellipse(340, 230, 6, 34, 0.1, "#edc3ad");
  ellipse(342, 295, 6, 9, 0, "#3e3432");
  ellipse(359, 310, 5, 4, 0, "#b57d70");
  stroke(
    [
      [296, 352],
      [355, 409],
    ],
    "#b78d60",
    7,
  );
  for (let i = 0; i < 65; i++) {
    const x = (i * 113 + 35) % 1024,
      y = 416 + ((i * 29) % 106);
    stroke(
      [
        [x, y],
        [x + 2, y - 8],
      ],
      "#52795f",
      2,
    );
    ellipse(x + 2, y - 10, 5, 4, 0, ["#f3c4be", "#e5c36c", "#dcd3e1"][i % 3]);
  }
  d.fillStyle = "#273c40b8";
  d.fillRect(0, 480, 1024, 96);
  d.fillStyle = "#fff6dc";
  d.font = 'bold 44px "Songti SC",serif';
  d.fillText(title, 52, 544);
  d.font = "24px sans-serif";
  d.fillText(index + 1 + " / 3", 902, 541);
  const texture = new T.CanvasTexture(cv);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
export function makePictureShow(screen) {
  const images=[],original=screen.map,base=screen.color.clone(),emission=screen.emissive.clone(),emissiveMap=screen.emissiveMap,brightness=screen.emissiveIntensity;
  let index=-1,pendingIndex=-1,custom=null,generation=0,canvas,live;
  function select(n,texture) {
    index=n;screen.map=n<0?original:texture;screen.emissiveMap=n<0?emissiveMap:texture;
    if(n<0){screen.color.copy(base);screen.emissive.copy(emission);}else{screen.color.setHex(0xffffff);screen.emissive.setHex(0xffffff);}
    screen.emissiveIntensity=n<0?brightness:.58;screen.needsUpdate=true;
  }
  function close(){
    generation++;custom=null;pendingIndex=-1;select(-1);live?.dispose();live=null;canvas=null;
  }
  function lines(ctx,words,width){
    const output=[];let line="";
    for(const char of words){if(char==="\n"||(line&&ctx.measureText(line+char).width>width)){output.push(line);line="";}if(char!=="\n")line+=char;}
    if(line)output.push(line);return output;
  }
  async function draw(n){
    const source=custom,token=++generation,entry=source.pages[n];pendingIndex=n;
    const im=new Image();im.src=entry.photo;
    try{await im.decode();}catch(e){if(token!==generation)return null;pendingIndex=index;throw e;}
    if(token!==generation)return null;
    if(!canvas){canvas=document.createElement("canvas");canvas.width=1024;canvas.height=576;live=new T.CanvasTexture(canvas);live.colorSpace=T.SRGBColorSpace;}
    const ctx=canvas.getContext("2d");ctx.fillStyle="#f9eed6";ctx.fillRect(0,0,1024,576);ctx.fillStyle=source.color;ctx.fillRect(0,0,21,576);
    const ratio=Math.min(580/im.naturalWidth,498/im.naturalHeight),w=im.naturalWidth*ratio,h=im.naturalHeight*ratio;
    ctx.drawImage(im,37+(580-w)/2,(576-h)/2,w,h);
    ctx.fillStyle=source.color;ctx.font="bold 30px sans-serif";
    let y=86;for(const line of lines(ctx,source.title,342)){ctx.fillText(line,651,y);y+=38;}
    y+=26;ctx.fillStyle="#38463a";ctx.font='29px "Songti SC",serif';
    for(const line of lines(ctx,entry.caption,340)){ctx.fillText(line,651,y);y+=37;}
    ctx.fillStyle=source.color;ctx.font="23px sans-serif";ctx.fillText((n+1)+" / "+source.pages.length,651,537);
    live.needsUpdate=true;select(n,live);return entry.caption||source.title;
  }
  return {
    next(){if(custom)return draw((pendingIndex+1)%custom.pages.length);const n=(index+1)%pages.length;images[n]??=storyPlate(pages[n],n);select(n,images[n]);return pages[n].title;},
    install(title,color,items){close();custom={title,color,pages:items};return draw(0);},
    off:close,
    get title(){return custom?.title??"小兔旅行绘本";},
    get total(){return custom?.pages.length??pages.length;},
    get custom(){return !!custom;},get index(){return index;}
  };
}
