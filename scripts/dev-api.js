// Lokalni strežnik za /api/weather (Vite ga preusmeri na port 3000).
import { createServer } from "node:http";
import handler from "../api/weather.js";

createServer((req, res) => {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(body)); };
  if (!req.url.startsWith("/api/weather")) return res.status(404).json({ error: "Not found" });
  handler(req, res);
}).listen(3000, () => console.log("API: http://localhost:3000/api/weather"));
