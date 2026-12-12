import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";

// 读取 scripts/glb-to-json.mjs 生成的 glTF JSON：取出内嵌的 base64 缓冲区，
// 在内存里拼回 GLB 再解析。不用 data: 地址去请求，避免沙盒页面的内容安全策略拦截。
export async function loadModelJson(url: string): Promise<GLTF> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const gltf = await res.json();
  const uri: string = gltf.buffers[0].uri;
  const raw = atob(uri.slice(uri.indexOf(",") + 1));
  const bin = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bin[i] = raw.charCodeAt(i);
  delete gltf.buffers[0].uri;
  const enc = new TextEncoder();
  let json = enc.encode(JSON.stringify(gltf));
  const jsonPad = (4 - (json.length % 4)) % 4;
  const binPad = (4 - (bin.length % 4)) % 4;
  const total = 12 + 8 + json.length + jsonPad + 8 + bin.length + binPad;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); // "glTF"
  dv.setUint32(4, 2, true);
  dv.setUint32(8, total, true);
  dv.setUint32(12, json.length + jsonPad, true);
  dv.setUint32(16, 0x4e4f534a, true); // "JSON"
  out.set(json, 20);
  out.fill(0x20, 20 + json.length, 20 + json.length + jsonPad);
  let p = 20 + json.length + jsonPad;
  dv.setUint32(p, bin.length + binPad, true);
  dv.setUint32(p + 4, 0x004e4942, true); // "BIN\0"
  out.set(bin, p + 8);
  json = new Uint8Array(0);
  return new GLTFLoader().parseAsync(out.buffer, "");
}
