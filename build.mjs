import { cp, mkdir, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist/assets", { recursive: true });
await mkdir("dist/server", { recursive: true });
await mkdir("dist/.openai", { recursive: true });
await Promise.all([
  cp("index.html", "dist/index.html"),
  cp("styles.css", "dist/styles.css"),
  cp("app.js", "dist/app.js"),
  cp("assets/hero-barbearia.png", "dist/assets/hero-barbearia.png"),
  cp("server.js", "dist/server/index.js"),
  cp(".openai/hosting.json", "dist/.openai/hosting.json")
]);

console.log("Site gerado em dist/");
