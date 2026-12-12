import "./style.css";

const compressed = typeof DecompressionStream === "function";
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));

async function openCache() {
  if (!import.meta.env.PROD || !navigator.serviceWorker) return;
  const workers = navigator.serviceWorker;
  await workers.register(import.meta.env.BASE_URL+"park-worker.js",{updateViaCache:"none"});
  if (workers.controller) return workers.controller;
  return new Promise(resolve=>{
    workers.addEventListener("controllerchange",()=>resolve(workers.controller),{once:true});
  });
}

async function start() {
  const cache = openCache().catch(()=>null);
  const worker = await Promise.race([cache,delay(1200)]);
  worker?.postMessage({type:"park-start",compressed});
  const loaded = document.querySelector("#load");
  const ready = new MutationObserver(async()=>{
    if (!loaded.hidden) return;
    ready.disconnect();
    const active = worker || navigator.serviceWorker?.controller || await Promise.race([cache,delay(3000)]);
    if (active && !navigator.connection?.saveData) {
      active.postMessage({type:"park-warm",compressed});
    }
  });
  ready.observe(loaded,{attributes:true,attributeFilter:["hidden"]});
  // Set up the initial cache if activation took longer than the startup budget.
  if (!worker) cache.then(active=>active?.postMessage({type:"park-start",compressed}));
  await import("./main.js");
}

start().catch(error=>{
  console.error(error);
  document.querySelector("#load span").textContent = "乐园资源暂时没有加载完成，请联网后刷新。";
});
