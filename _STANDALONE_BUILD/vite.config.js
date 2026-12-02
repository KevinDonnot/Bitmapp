import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import process from "node:process";
import { createReadStream, existsSync, statSync } from "node:fs";
import { cp } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const host = process.env.TAURI_DEV_HOST;

const rootDir = path.dirname(fileURLToPath(import.meta.url)); // _STANDALONE_BUILD/
const parentDir = path.dirname(rootDir); // PROJECT ROOT (THE APP)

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

// IN DEV, SERVES THE PARENT FOLDER'S CONTENT (THE APP) DIRECTLY FROM DISK,
// WITHOUT VITE'S TRANSFORMATION PIPELINE (WHICH INJECTS ESM IMPORTS AND BREAKS
// CLASSIC SCRIPTS LIKE PRELOADER.JS). /_STANDALONE_BUILD/* IS LEFT TO VITE.
function appMiddleware(req, res, next) {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    return next();
  }
  if (pathname === "/_STANDALONE_BUILD" || pathname.startsWith("/_STANDALONE_BUILD/")) return next();

  const file = path.resolve(parentDir, pathname === "/" ? "index.html" : pathname.slice(1));
  if (!file.startsWith(parentDir + path.sep)) {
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

function appStatic() {
  let outDir;
  let isBuild = false;
  return {
    name: "app-static",
    configureServer(server) {
      server.middlewares.use(appMiddleware);
      // THE APP'S FILES (PARENTDIR) ARE SERVED BY APPMIDDLEWARE, OUTSIDE
      // THE MODULE GRAPH: FORCE A FULL RELOAD ON EVERY CHANGE.
      server.watcher.on("change", (file) => {
        const rel = path.relative(parentDir, file);
        if (!rel || rel.startsWith("..") || rel.startsWith("_STANDALONE_BUILD")) return;
        server.ws.send({ type: "full-reload" });
      });
    },
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
      isBuild = config.command === "build";
    },
    async closeBundle() {
      // COPIES THE PARENT'S CONTENT INTO DIST/ ON BUILD (EXCEPT _STANDALONE_BUILD ITSELF).
      // WE COPY ENTRY BY ENTRY BECAUSE DIST/ IS ITSELF INSIDE THE PARENT.
      if (!isBuild) return;
      console.log(`[app-static] copie de ${parentDir} vers ${outDir}`);
      const { readdir } = await import("node:fs/promises");
      for (const entry of await readdir(parentDir)) {
        if (entry.startsWith(".") || entry === "_STANDALONE_BUILD") continue;
        await cp(path.join(parentDir, entry), path.join(outDir, entry), { recursive: true });
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // IN DEV, THE ROOT IS THE PARENT FOLDER SO /_STANDALONE_BUILD/INDEX.HTML
  // CAN REDIRECT TO ../INDEX.HTML (THE APP). ON BUILD, THE ROOT IS THIS FOLDER.
  root: command === "serve" ? parentDir : rootDir,
  plugins: [vue(), appStatic()],
  build: {
    outDir: path.join(rootDir, "dist"),
    emptyOutDir: true,
  },

  // VITE OPTIONS TAILORED FOR TAURI DEVELOPMENT AND ONLY APPLIED IN `TAURI DEV` OR `TAURI BUILD`
  //
  // 1. PREVENT VITE FROM OBSCURING RUST ERRORS
  clearScreen: false,
  // 2. TAURI EXPECTS A FIXED PORT, FAIL IF THAT PORT IS NOT AVAILABLE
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
      // 3. TELL VITE TO IGNORE WATCHING `SRC-TAURI`
      ignored: ["**/src-tauri/**", "**/_STANDALONE_BUILD/**"],
    },
  },
}));
