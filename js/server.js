const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { handlePlaces, sendJson } = require("../functions/places");

const port = 3000;
const root = path.resolve(__dirname, "..");
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

http.createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url, `http://127.0.0.1:${port}`);
  } catch {
    res.writeHead(400).end("Bad request");
    return;
  }

  const pathname = url.pathname;
  if (pathname === "/api/restaurants" || pathname === "/api/restaurant" || pathname === "/api/restaurant-match" || pathname === "/api/photo") {
    if (req.method !== "POST" || ![`http://127.0.0.1:${port}`, `http://localhost:${port}`].includes(req.headers.origin)) {
      sendJson(res, 403, { error: "存取遭到拒絕。" });
      return;
    }
    await handlePlaces(req, res);
    return;
  }

  if (req.method !== "GET") {
    res.writeHead(405).end("Method not allowed");
    return;
  }
  let requested;
  try {
    requested = decodeURIComponent(pathname === "/" ? "/index.html" : pathname);
  } catch {
    res.writeHead(400).end("Bad request");
    return;
  }
  if (requested === "/js/server.js" || !/^\/(?:index\.html|profile\.html|restaurant\.html|restaurant-detail\.html|(?:css|js|img)\/[^/\\]+|img\/restaurants\/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png))$/.test(requested)) {
    res.writeHead(404).end("Not found");
    return;
  }
  const type = types[path.extname(requested).toLowerCase()];
  if (!type) {
    res.writeHead(404).end("Not found");
    return;
  }
  try {
    const data = await fs.readFile(path.join(root, requested));
    res.writeHead(200, { "Content-Type": type, "X-Content-Type-Options": "nosniff" });
    res.end(data);
  } catch (error) {
    if (error.code === "ENOENT") {
      res.writeHead(404).end("Not found");
    } else {
      console.error("Static file error:", error.message);
      res.writeHead(500).end("Server error");
    }
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`Open http://127.0.0.1:${port}/`);
});
