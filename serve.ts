// Cinder Bout — tiny static server for local play-testing.
// Serves only the game/ folder; anything trying to escape it gets a 403.
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, join, normalize, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "game");

let port = 8080;
const flagAt = process.argv.indexOf("--port");
if (flagAt >= 0 && process.argv[flagAt + 1]) {
  const parsed = Number.parseInt(process.argv[flagAt + 1], 10);
  if (Number.isFinite(parsed) && parsed > 0) port = parsed;
}

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".txt": "text/plain; charset=utf-8",
};

const server = createServer((req, res) => {
  const rawPath = decodeURIComponent((req.url ?? "/").split("?")[0]);
  const wanted = rawPath === "/" ? "/index.html" : rawPath;
  const filePath = normalize(join(root, wanted));

  if (!filePath.startsWith(root)) {
    res.writeHead(403, { "content-type": "text/plain" });
    res.end("forbidden");
    return;
  }
  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found");
    return;
  }
  const type = MIME[extname(filePath).toLowerCase()] ?? "application/octet-stream";
  res.writeHead(200, { "content-type": type, "cache-control": "no-store" });
  res.end(readFileSync(filePath));
});

server.listen(port, () => {
  console.log(`Cinder Bout playing at http://localhost:${port}`);
});
