import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AppDatabase } from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > 1024 * 1024) throw new Error("Payload too large");
    chunks.push(c);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

export function createApp({ dataFile = path.resolve(__dirname, "../data/db.json") } = {}) {
  const db = new AppDatabase(dataFile);
  const frontendDir = path.resolve(__dirname, "../frontend");

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const pathname = decodeURIComponent(url.pathname);
    try {
      if (req.method === "GET" && pathname === "/api/health") {
        return sendJson(res, 200, {
          ok: true,
          app: "spaced-recall-academy",
          createdBy: "RepoForge AI",
          timestamp: new Date().toISOString(),
        });
      }
      if (req.method === "GET" && pathname === "/api/modules") {
        const items = db.list({
          q: url.searchParams.get("q") || "",
          category: url.searchParams.get("category") || "",
          status: url.searchParams.get("status") || "",
        });
        return sendJson(res, 200, { items, total: items.length });
      }
      if (req.method === "POST" && pathname === "/api/modules") {
        const body = await readJson(req);
        const created = db.create(body);
        return sendJson(res, 201, { item: created });
      }
      const itemMatch = pathname.match(/^\/api\/modules\/([^/]+)$/);
      if (itemMatch && req.method === "PATCH") {
        const body = await readJson(req);
        const updated = db.update(itemMatch[1], body);
        if (!updated) return sendJson(res, 404, { error: "Record not found" });
        return sendJson(res, 200, { item: updated });
      }
      if (itemMatch && req.method === "DELETE") {
        const deleted = db.remove(itemMatch[1]);
        return sendJson(res, deleted ? 200 : 404, { deleted });
      }
      if (req.method === "GET" && pathname === "/api/insights") {
        return sendJson(res, 200, db.insights());
      }
      if (pathname.startsWith("/api/")) {
        return sendJson(res, 404, { error: "API route not found" });
      }

      const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
      const target = path.resolve(frontendDir, rel);
      if (!target.startsWith(frontendDir) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        const fallback = path.join(frontendDir, "index.html");
        if (fs.existsSync(fallback)) {
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          return fs.createReadStream(fallback).pipe(res);
        }
        res.writeHead(404);
        return res.end("Not Found");
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(target).pipe(res);
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
  });

  return { server, db };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT || 3000);
  const { server } = createApp();
  server.listen(port, "127.0.0.1", () => {
    console.log(`Spaced Recall Study & Mastery Lab listening at http://127.0.0.1:${port}`);
  });
}
