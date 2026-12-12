// IKT 改造版：只构建网页里的三维档案模块，输出到仓库根目录的 archive3d/（固定文件名，提交进仓库）。
// 首页 index.html 手写，依次加载 ikt-sections.js 和 archive3d/app.js；网站本身仍是纯静态文件。
import { defineConfig } from "vite";

export default defineConfig({
  // 由根目录的 index.html 加载，资源路径相对于页面
  base: "./",
  publicDir: "public",
  define: {
    __RHINE_MODELS__: JSON.stringify({}),
    __RHINE_NOVECENTO__: JSON.stringify(false),
  },
  build: {
    outDir: "../../archive3d",
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      input: "src/main.ts",
      output: {
        entryFileNames: "app.js",
        chunkFileNames: "app-[name].js",
        assetFileNames: "app[extname]",
      },
    },
  },
});
