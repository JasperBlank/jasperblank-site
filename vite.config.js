import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import fs from "fs";

// The dev server does not open a folder's index.html from public/ (it shows the front page
// instead), and some pages (the scorekeeper, the AI safety map) are published straight into docs/
// with no copy in public/. The live site serves both; this makes the dev server do the same.
const pagesFromDocs = {
  name: "pages-from-docs",
  configureServer(server) {
    const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };
    server.middlewares.use((req, res, next) => {
      let rel = decodeURIComponent(req.url.split("?")[0]);
      if (rel.endsWith("/")) rel += "index.html";
      if (rel === "/index.html" || rel.includes("..")) return next();
      const isFile = (f) => fs.existsSync(f) && fs.statSync(f).isFile();
      const inPublic = path.join(__dirname, "public", rel);
      const inDocs = path.join(__dirname, "docs", rel);
      const file = isFile(inPublic) ? (rel.endsWith("/index.html") ? inPublic : null) : isFile(inDocs) ? inDocs : null;
      if (!file) return next();
      res.setHeader("Content-Type", types[path.extname(file)] ?? "application/octet-stream");
      fs.createReadStream(file).pipe(res);
    });
  },
};

// The built page asks for its fonts straight from the HTML, so the first frame is already set in
// them. Without this the text is drawn in a fallback font first and jumps when the font arrives.
const preloadFonts = {
  name: "preload-fonts",
  transformIndexHtml(html, ctx) {
    if (!ctx.bundle) return html;
    const tags = Object.keys(ctx.bundle)
      .filter((f) => /barlow(-condensed)?-latin-\d+-normal.*\.woff2$/.test(f))
      .map((f) => ({
        tag: "link",
        attrs: { rel: "preload", as: "font", type: "font/woff2", href: "/" + f, crossorigin: "" },
        injectTo: "head",
      }));
    return { html, tags };
  },
};

// The build rewrites the page's script tag and drops blocking="render" from it (see index.html for
// what that is for); this puts it back.
const holdFirstFrame = {
  name: "hold-first-frame",
  transformIndexHtml: {
    order: "post",
    handler: (html, ctx) => (ctx.bundle ? html.replace(/<script (?![^>]*blocking)([^>]*type="module")/, '<script blocking="render" $1') : html),
  },
};

export default defineConfig({
  base: "/",
  plugins: [react(), pagesFromDocs, preloadFonts, holdFirstFrame],
  build: {
    outDir: "docs",
    emptyOutDir: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
