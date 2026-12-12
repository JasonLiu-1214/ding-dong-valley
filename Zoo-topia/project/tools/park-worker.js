// The build prepends the content revisions and the first-screen resource list.
const scope = new URL(self.registration.scope);
const cacheName = "ding-dong-valley:" + scope.pathname;
const assets = new Map(Object.entries(release.files).map(([path,revision])=>[
  new URL(path,scope).href,
  new URL(path+"?park-revision="+revision,scope).href,
]));
const shellKey = new URL("index.html?park-revision="+release.version,scope).href;
const pending = new Map();
let warming;

self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    await self.clients.claim();
    try {
      const cache = await caches.open(cacheName);
      const keep = new Set([shellKey,...assets.values()]);
      for (const request of await cache.keys()) {
        if (!keep.has(request.url)) await cache.delete(request);
      }
    } catch { /* Play normally if storage is unavailable. */ }
  })());
});

async function getAsset(url) {
  if (!pending.has(url)) {
    const task = (async()=>{
      const key = assets.get(url);
      const cache = await caches.open(cacheName).catch(()=>null);
      const saved = await cache?.match(key);
      if (saved) return saved;
      const response = await fetch(url,{cache:"no-cache"});
      const html = response.headers.get("content-type")?.includes("text/html");
      if (cache && response.ok && response.status !== 206 && !html) {
        try { await cache.put(key,response.clone()); } catch { /* Quota or private mode. */ }
      }
      return response;
    })().finally(()=>pending.delete(url));
    pending.set(url,task);
  }
  return (await pending.get(url)).clone();
}

async function navigation(request) {
  const cache = await caches.open(cacheName).catch(()=>null);
  const saved = await cache?.match(shellKey);
  try {
    const signal = saved && typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(3500) : undefined;
    const response = await fetch(request,{signal});
    if (!response.ok && response.status >= 500) throw Error("Park unavailable");
    if (response.ok && cache) {
      try { await cache.put(shellKey,response.clone()); } catch {}
    }
    return response;
  } catch {
    return saved || fetch(request);
  }
}

async function readRange(response, range) {
  if (!response.ok) return response;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!match || (!match[1] && !match[2])) return null;
  const data = await response.blob();
  const start = match[1] ? Number(match[1]) : Math.max(0,data.size-Number(match[2]));
  const end = match[1] && match[2] ? Math.min(data.size-1,Number(match[2])) : data.size-1;
  const headers = new Headers({"Accept-Ranges":"bytes"});
  if (start > end || start >= data.size) {
    headers.set("Content-Range","bytes */"+data.size);
    return new Response(null,{status:416,headers});
  }
  headers.set("Content-Type",data.type || "application/octet-stream");
  headers.set("Content-Range",`bytes ${start}-${end}/${data.size}`);
  headers.set("Content-Length",String(end-start+1));
  return new Response(data.slice(start,end+1),{status:206,headers});
}

self.addEventListener("fetch",event=>{
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (request.mode === "navigate" && [scope.pathname,scope.pathname+"index.html"].includes(url.pathname)) {
    event.respondWith(navigation(request));
    return;
  }
  url.search = "";
  if (!assets.has(url.href)) return;
  const range = request.headers.get("range");
  event.respondWith(getAsset(url.href).then(async response =>
    range ? await readRange(response,range) || fetch(request) : response
  ).catch(()=>fetch(request)));
});

async function warm(paths, concurrency) {
  const queue = paths.slice();
  await Promise.all(Array.from({length:concurrency},async()=>{
    for (let path = queue.shift(); path; path = queue.shift()) {
      try { await getAsset(new URL(path,scope).href); } catch { /* Retry when requested. */ }
    }
  }));
}

async function seedShell() {
  const cache = await caches.open(cacheName);
  if (await cache.match(shellKey)) return;
  const response = await fetch(new URL("index.html",scope),{cache:"no-cache"});
  if (response.ok) await cache.put(shellKey,response);
}

self.addEventListener("message",event=>{
  if (event.data?.type === "park-start") {
    event.waitUntil(Promise.allSettled([
      seedShell(),
      warm(release.critical.filter(path=>event.data.compressed || !path.endsWith(".gz")),4),
    ]));
  }
  if (event.data?.type === "park-warm") {
    const pathWeight = path => path.startsWith("assets/") ? 0 :
      path.startsWith("audio/guide/") ? 2 : 1;
    const paths = Object.keys(release.files)
      .filter(path=>event.data.compressed ? !release.files[path+".gz"] : !path.endsWith(".gz"))
      .sort((a,b)=>pathWeight(a)-pathWeight(b));
    warming ??= warm(paths,3).finally(()=>{warming = null;});
    event.waitUntil(warming);
  }
});
