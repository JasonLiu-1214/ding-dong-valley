import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {chromium} from "playwright";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {gameHint} from "../src/stamp-guide.js";
import {starSlideLines} from "../src/guide-lines.js";
import {slideSite} from "../src/rebuilt/garden-terrain.js";

const guides=JSON.parse(await readFile(new URL("../src/guide-recordings.json",import.meta.url)));
const output=new URL("../output/playwright/star-slide/",import.meta.url);
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:"chrome",args:process.platform==="darwin"?["--use-angle=metal"]:[]});

try {
  for(const touch of [false,true]){
    const page=await browser.newPage({
      viewport:touch?{width:390,height:808}:{width:1080,height:720},
      isMobile:touch,hasTouch:touch,
    });
    const state=()=>page.evaluate(()=>JSON.parse(render_game_to_text()));
    const button=name=>page.getByRole("button",{name,exact:true});
    const press=locator=>touch?locator.tap():locator.click();
    const hear=async text=>{
      assert.ok(guides[text],"Missing slide recording: "+text);
      await page.waitForFunction(name=>window.playedSlideGuide.includes(name),guides[text]);
    };
    const shot=(name)=>page.screenshot({
      path:fileURLToPath(new URL((touch?"touch-":"desktop-")+name+".jpg",output)),
    });
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    try{
      await page.addInitScript(()=>{
        window.playedSlideGuide=[];
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(){
          if(this.src.includes("/audio/guide/")){
            this.volume=0;
            this.addEventListener("playing",()=>window.playedSlideGuide.push(this.src.split("/").at(-1)),{once:true});
          }
          return play.call(this);
        };
      });
      await page.goto(process.env.PARK_URL || "http://127.0.0.1:5198/");
      await page.locator("#load").waitFor({state:"hidden",timeout:90000});
      if(touch) {
        await press(page.locator("#playmenu"));
        await press(page.locator("[data-game-preview]"));
        await press(button("星糖盘旋滑梯"));
        await page.waitForFunction(name=>window.playedSlideGuide.includes(name),guides["星糖盘旋滑梯。"+gameHint("starslide")]);
        await press(button("就玩这个"));
      } else {
        await press(page.locator("#map"));
        await press(page.locator('[data-place="starslide"]'));
      }
      await button("登上滑梯").waitFor();
      await page.waitForFunction(name=>window.playedSlideGuide.includes(name),guides[gameHint("starslide")]);
      if(!touch){
        await press(page.locator("#lens"));
        await button("下一处细节").waitFor();
        await page.waitForTimeout(240);
        await shot("overview");
        if(process.env.SLIDE_COVER) {
          const style=await page.addStyleTag({content:"body > :not(#park) { visibility: hidden !important; }"});
          await page.screenshot({path:"/tmp/zoo-star-slide-cover.png"});
          await style.evaluate(el=>el.remove());
        }
        await press(button("继续游园"));
      }
      await press(button("登上滑梯"));
      await hear(starSlideLines.approach);
      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).starSlide?.stage==="climb");
      await hear(starSlideLines.climb);
      await press(page.locator("#speak-where"));
      await press(page.locator("#speak-where"));
      await page.waitForFunction(name=>window.playedSlideGuide.filter(x=>x===name).length===2,guides[starSlideLines.climb]);
      const start=(await state()).position[1];
      if(touch){
        const pad=await button("前进").boundingBox();
        const cdp=await page.context().newCDPSession(page);
        await cdp.send("Input.dispatchTouchEvent",{
          type:"touchStart",touchPoints:[{x:pad.x+pad.width/2,y:pad.y+pad.height/2}],
        });
        try{
          await page.waitForFunction(y=>JSON.parse(render_game_to_text()).position[1]>y+1.2,start);
        }finally{
          await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
        }
      } else {
        await page.keyboard.down("ArrowUp");
        try{
          await page.waitForFunction(y=>JSON.parse(render_game_to_text()).position[1]>y+1.2,start);
        }finally{
          await page.keyboard.up("ArrowUp");
        }
        const high=(await state()).position[1];
        await page.keyboard.down("ArrowDown");
        try{
          await page.waitForFunction(y=>JSON.parse(render_game_to_text()).position[1]<y-.35,high);
        }finally{
          await page.keyboard.up("ArrowDown");
        }
      }
      await shot("climb");
      await press(button("爬上去"));
      await button("坐下滑出去").waitFor({timeout:18000});
      await hear(starSlideLines.top);
      assert.ok((await state()).position[1]>9.6);
      await shot("tower");
      await press(button("坐下滑出去"));
      await hear(starSlideLines.slide);
      await press(button("滑梯视角"));
      assert.equal((await state()).starSlide.view,"eye");
      await press(button("跟拍视角"));
      await press(button("举手欢呼"));
      assert.equal(await page.evaluate(file=>window.playedSlideGuide.filter(x=>x===file).length,guides[starSlideLines.slide]),1);
      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).starSlide?.bells>=1);
      await shot("descent");
      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).starSlide?.bells===3);
      await button("回滑梯入口").waitFor({timeout:12000});
      await hear(starSlideLines.exit);
      await hear(starSlideLines.finished);
      const landed=await state();
      assert.equal(landed.starSlide,null);
      assert.ok(landed.position[1]<.7);
      await shot("landing");
      await press(button("回滑梯入口"));
      await button("登上滑梯").waitFor({timeout:35000});
      await page.waitForFunction(([x,z])=>{
        const {position}=JSON.parse(render_game_to_text());
        return Math.hypot(position[0]-x,position[2]-z)<1.85;
      },[slideSite[0]-1.36,slideSite[1]-3.92],{timeout:35000});
      await press(button("登上滑梯"));
      await button("回到地面").waitFor();
      await press(button("回到地面"));
      await hear(starSlideLines.return);
      await button("登上滑梯").waitFor();
      assert.equal((await state()).starSlide,null);
      assert.deepEqual(errors,[]);
      console.log(touch?"portrait touch: passed":"desktop keyboard: passed");
    } catch(error) {
      await shot("failure");
      throw error;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
