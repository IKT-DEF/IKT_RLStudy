// 把 models/*.glb 转成标准 glTF JSON（缓冲区以 base64 内嵌），输出到 public/assets/*.json。
// 原因：claude.ai 预览页不提供 .glb，只提供 .json 等类型；GitHub 版本也用同一份文件，两边一致。
// 页面里由 src/model-json.ts 读取 JSON、在内存里重建 GLB 再交给 GLTFLoader.parse。
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
mkdirSync("public/assets", { recursive: true });
for (const f of readdirSync("models").filter((n) => n.endsWith(".glb"))) {
  const b = readFileSync(`models/${f}`);
  const jsonLen = b.readUInt32LE(12);
  const gltf = JSON.parse(b.subarray(20, 20 + jsonLen).toString("utf8").trimEnd());
  const binStart = 20 + jsonLen;
  const binLen = b.readUInt32LE(binStart);
  const bin = b.subarray(binStart + 8, binStart + 8 + binLen);
  if (gltf.buffers.length !== 1) throw new Error(`${f}: 只支持一个缓冲区`);
  gltf.buffers[0].uri = "data:application/octet-stream;base64," + bin.toString("base64");
  const out = `public/assets/${f.replace(/\.glb$/, ".json")}`;
  writeFileSync(out, JSON.stringify(gltf));
  console.log(out, (JSON.stringify(gltf).length / 1048576).toFixed(2) + " MB");
}
