const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 8000;
const visitorLogs = [];

// MGA VALID VIP CODES (Dagdagan mo lang dito pag may nagbayad!)
const VALID_CODES = ["ALPHA-VIP-001", "ANTIPOLO-2026", "SOL-ANT-VIP"];

function alphaBrain(userMsg) {
  const msg = userMsg.toLowerCase().trim();
  if (msg.includes("kamusta") || msg.includes("hello") || msg.includes("hi")) {
    return "Ayos na ayos, kasosyo! Alpha system online mula Antipolo. Anong ipapagawa mo?";
  } else if (msg.includes("sino ka")) {
    return "Ako si Alpha, ang AI partner na binuo ni Antonio Sagansay.";
  } else if (msg.includes("status")) {
    return "All systems operational. Zero-loss mode active.";
  } else {
    return `Nakuha ko yung sinabi mo: '${userMsg}'. Ready na ako dagdagan ng bagong logic o AI API!`;
  }
}

const server = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.url === "/logs" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({
      node: "ALPHA-CHATBOT",
      owner: "Antonio Sagansay",
      email: "mr.cool3.tony@gmail.com",
      logs: visitorLogs
    }));
  }

  const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
  const agent = (req.headers["user-agent"] || "Unknown").slice(0, 40);
  const now = new Date().toISOString().replace("T", " ").slice(0, 19);
  visitorLogs.unshift(`[${now}] IP: ${ip} | Route: ${req.url} | Device: ${agent}`);
  if (visitorLogs.length > 100) visitorLogs.pop();

  if (req.method === "GET" && req.url === "/") {
    const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  } else if (req.method === "POST" && req.url === "/verify-code") {
    let body = "";
    req.on("data", chunk => { body += chunk.toString(); });
    req.on("end", () => {
      try {
        const { code } = JSON.parse(body);
        const valid = VALID_CODES.includes((code || "").trim().toUpperCase());
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ valid }));
      } catch (e) {
        res.writeHead(400);
        res.end(JSON.stringify({ valid: false }));
      }
    });
  } else if (req.method === "POST" && req.url === "/chat") {
    let body = "";
    req.on("data", chunk => { body += chunk.toString(); });
    req.on("end", () => {
      try {
        const data = JSON.parse(body);
        const reply = alphaBrain(data.message || "");
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ reply }));
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ reply: "Invalid request" }));
      }
    });
  } else {
    res.writeHead(404);
    res.end("Not found");
  }
});

server.listen(PORT, () => {
  console.log(`⚡ ALPHA SERVER RUNNING AT http://localhost:${PORT}`);
});
