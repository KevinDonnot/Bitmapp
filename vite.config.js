import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import process from "node:process";
import { createReadStream, existsSync, statSync } from "node:fs";
import { cp } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const host = process.env.TAURI_DEV_HOST;

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const appRootDir = path.join(rootDir, "_APP_ROOT");

const MIME = {
  ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript",
  ".css": "text/css", ".json": "application/json", ".map": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".gif": "image/gif", ".svg": "image/svg+xml", ".webp": "image/webp",
  ".avif": "image/avif", ".ico": "image/x-icon", ".bmp": "image/bmp",
  ".tif": "image/tiff", ".tiff": "image/tiff",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf",
  ".otf": "font/otf", ".eot": "application/vnd.ms-fontobject",
  ".wasm": "application/wasm", ".icc": "application/vnd.iccprofile",
  ".icm": "application/vnd.iccprofile",
  ".txt": "text/plain", ".md": "text/plain", ".csv": "text/csv",
  ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".webm": "video/webm",
  ".ogg": "audio/ogg", ".pdf": "application/pdf",
  ".xls": "application/vnd.ms-excel", ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".vert": "text/plain", ".frag": "text/plain", ".glsl": "text/plain", ".wgsl": "text/plain",
};

// Sert _APP_ROOT/ directement depuis le disque, sans le pipeline de transformation
// Vite (qui injecte des imports ESM et casse les <script> classiques comme preloader.js)
function appRootMiddleware(req, res, next) {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    return next();
  }
  if (pathname !== "/_APP_ROOT" && !pathname.startsWith("/_APP_ROOT/")) return next();

  const file = path.resolve(appRootDir, pathname === "/_APP_ROOT" ? "index.html" : pathname.slice("/_APP_ROOT/".length));
  if (!file.startsWith(appRootDir + path.sep)) {
    res.statusCode = 403;
    return res.end();
  }
  try {
    const target = statSync(file).isDirectory() ? path.join(file, "index.html") : file;
    if (!existsSync(target)) return next();
    res.setHeader("Content-Type", MIME[path.extname(target).toLowerCase()] ?? "application/octet-stream");
    res.setHeader("Cache-Control", "no-cache");
    if (req.method === "HEAD") return res.end();
    createReadStream(target).on("error", next).pipe(res);
  } catch {
    next();
  }
}

function appRootStatic() {
  let outDir;
  let isBuild = false;
  return {
    name: "app-root-static",
    configureServer(server) {
      server.middlewares.use(appRootMiddleware);
    },
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
      isBuild = config.command === "build";
    },
    async closeBundle() {
      // Copie _APP_ROOT/ dans dist/ au build
      if (!isBuild) return;
      console.log(`[app-root-static] copie de _APP_ROOT/ vers ${path.join(outDir, "_APP_ROOT")}`);
      await cp(appRootDir, path.join(outDir, "_APP_ROOT"), { recursive: true });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(() => ({
  plugins: [vue(), appRootStatic()],

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: host || "127.0.0.1",
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },
}));
