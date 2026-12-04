// Builds the site into dist/ so it runs on older phone browsers.
//   npm install
//   npm run build
// Netlify runs this automatically on every push (see netlify.toml).
import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync } from "node:fs";

// Browsers from roughly 2018 onwards (Android Chrome/WebView 64+, iOS 14.5+,
// Samsung Internet 9+). Newer syntax in our code and in supabase-js is converted down.
const target = ["es2017", "chrome64", "safari14.1", "firefox60", "edge79"];

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/js", { recursive: true });

await build({
  entryPoints: ["js/app.js"],
  outfile: "dist/js/app.js",
  bundle: true,
  format: "iife",
  target,
  minify: true,
  sourcemap: true,
  legalComments: "none",
  logLevel: "info",
});

await build({
  entryPoints: ["css/styles.css"],
  outfile: "dist/css/styles.css",
  bundle: true,
  target,
  minify: true,
  logLevel: "info",
});

cpSync("index.html", "dist/index.html");
cpSync("assets", "dist/assets", { recursive: true });
cpSync("coming-soon", "dist/coming-soon", { recursive: true }); // shown on ftgsl.org, see netlify.toml
console.log("Built site in dist/");
