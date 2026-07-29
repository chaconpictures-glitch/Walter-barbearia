import { cp, mkdir, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist/server", { recursive: true });
await mkdir("dist/.openai", { recursive: true });
await Promise.all([
  cp("index.html", "dist/index.html"),
  cp("styles.css", "dist/styles.css"),
  cp("app.js", "dist/app.js"),
  cp("assets", "dist/assets", { recursive: true }),
  cp("server.js", "dist/server/index.js"),
  cp(".openai/hosting.json", "dist/.openai/hosting.json")
]);

console.log("Site gerado em dist/");
