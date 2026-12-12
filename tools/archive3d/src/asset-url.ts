/** IKT：资源相对于 app.js 所在目录（archive3d/）解析，首页在任何子路径下都能找到模型和音频。 */
declare const __RHINE_MODELS__: Record<string, string>;
const BASE = import.meta.env.PROD ? new URL(".", import.meta.url).href : import.meta.env.BASE_URL;
export const assetUrl = (path: string) => {
  const key = path.replace(/^\//, "");
  const versioned = import.meta.env.PROD ? __RHINE_MODELS__[key] ?? key : key;
  return `${BASE}${versioned}`;
};
