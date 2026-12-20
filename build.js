import { build } from "esbuild";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";

await mkdir("dist", { recursive: true });
await cp("assets", "dist/assets", { recursive: true });
await cp("index.html", "dist/index.html");
await cp("NOTICE.txt", "dist/NOTICE.txt");

const licenses = [];
for (const name of ["three", "suncalc"]) {
  licenses.push(await readFile("node_modules/" + name + "/LICENSE", "utf8"));
}
await writeFile("dist/licenses.txt", licenses.join("\n"));

await build({
  entryPoints: ["src/viewer.js", "src/styles.css"],
  bundle: true,
  external: ["./assets/atlas.jpg"],
  outdir: "dist",
  minify: true,
  legalComments: "none",
  target: "es2022",
});
