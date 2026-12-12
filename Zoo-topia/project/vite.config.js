import { defineConfig } from "vite";
import { parkCache } from "./tools/park-cache.mjs";

export default defineConfig(({ mode }) => {
  const repository = process.env.GITHUB_REPOSITORY?.split("/")[1] || "ding-dong-valley";
  const base = mode === "pages" ? "/" + repository + "/" : "/";
  return {
    base,
    plugins: [parkCache(),{
      name: "park-public-assets",
      apply: "build",
      transform(code, id) {
        if (base === "/" || !/\/src\/.*\.js$/.test(id)) return;
        // Public files referenced from scene code and generated markup need the Pages prefix.
        const assets = /(["'`(])\/(audio|icons|rebuilt)\//g;
        const result = code.replace(assets, (_match, opener, folder) => opener + base + folder + "/");
        if (result !== code) return {code:result, map:null};
      },
    }],
  };
});
