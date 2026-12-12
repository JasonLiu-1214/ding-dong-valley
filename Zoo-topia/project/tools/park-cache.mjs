import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const publicDir = fileURLToPath(new URL("../public/", import.meta.url));
const workerFile = new URL("./park-worker.js", import.meta.url);
const critical = [
  "rebuilt/rabbit-family/child.glb.gz",
  "rebuilt/rabbit-family/mother.glb.gz",
  "rebuilt/rabbit-family/father.glb.gz",
  "rebuilt/castle-study/ornaments.json.gz",
];

export function parkCache() {
  return {
    name: "park-cache",
    apply: "build",
    async generateBundle(_options, bundle) {
      const revision = data => createHash("sha256").update(data).digest("hex").slice(0,24);
      const files = {};
      for (const path of (await readdir(publicDir,{recursive:true,withFileTypes:true}))
        .filter(entry=>entry.isFile())
        .map(entry=>relative(publicDir,join(entry.parentPath,entry.name)).split(sep).join("/"))
        .sort()) {
        files[path] = revision(await readFile(join(publicDir,path)));
      }
      const ornaments = "rebuilt/castle-study/ornaments.json.gz";
      const compressed = gzipSync(await readFile(join(publicDir,ornaments.slice(0,-3))));
      this.emitFile({type:"asset",fileName:ornaments,source:compressed});
      for (const [path,item] of Object.entries(bundle)) {
        if (path !== "index.html") files[path] = revision(item.type === "chunk" ? item.code : item.source);
      }
      const entryAssets = Object.values(bundle)
        .filter(item=>item.type === "chunk" && item.isEntry)
        .flatMap(item=>[item.fileName,...(item.viteMetadata?.importedCss || [])]);
      const manifest = {files,critical:[...critical,...entryAssets],version:revision(JSON.stringify(files))};
      this.emitFile({
        type:"asset",
        fileName:"park-worker.js",
        source:"const release = "+JSON.stringify(manifest)+";\n"+await readFile(workerFile,"utf8"),
      });
    },
  };
}
