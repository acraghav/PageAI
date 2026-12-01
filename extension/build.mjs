import { copyFile, mkdir } from "node:fs/promises";
import { build } from "esbuild";

await mkdir("vendor", { recursive: true });

await build({
  entryPoints: ["sidepanel.js"],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["chrome138"],
  outfile: "sidepanel.bundle.js",
  sourcemap: false,
});

await copyFile(
  "node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs",
  "vendor/pdf.worker.min.mjs"
);
