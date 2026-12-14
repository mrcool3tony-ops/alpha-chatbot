const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 8000;
const visitorLogs = [];

// MGA VALID VIP CODES (Dagdagan mo lang dito pag may nagbayad!)
const VALID_CODES = ["ALPHA-VIP-001", "ANTIPOLO-2026", "SOL-ANT-VIP"];

// ECOSYSTEM CONFIG (I-set sa Render Environment Variables)
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const SANN_HOST = "https://sann-node-02" + ".onrender.com";
const SANN_NODE_URL = process.env.SANN_NODE_URL || SANN_HOST;
const SANN_API_KEY = process.env.SANN_API_KEY || "SANN-ANTIPOLO-PRO-2026";


async function relayToSannNode(userMsg) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const response = await fetch(`${SANN_NODE_URL}/api/relay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-SANN-API-KEY": SANN_API_KEY
      },
      body: JSON.stringify({
        source: "ALPHA-5-6",
        architect: "Antonio Sagansay",
        packet: userMsg,
        timestamp: new Date().toISOString()
      }),
      signal: controller.signal
    });
    clearTimeout(timeout);
    if (!response.ok) return false;
    const result = await response.json();
    return Boolean(result.zero_loss_verified);
  } catch (err) {
    return false;
  }
}

async function alphaBrain(userMsg) {
  const cleanMsg = (userMsg || "").trim();
  if (!cleanMsg) return "Ano ang ipapagawa mo, kasosyo?";

  // 1. I-relay muna sa SANN Node 02 (Zero-Loss Protocol)
  const relayOk = await relayToSannNode(cleanMsg);

  // 2. Kung wala pang GEMINI_API_KEY sa Render, fallback muna sa local rules
  if (!GEMINI_API_KEY) {
    const msg = cleanMsg.toLowerCase();
    if (msg.includes("kamusta") || msg.includes("hello") || msg.includes("hi")) {
      return `Ayos na ayos, kasosyo! Alpha 5 & 6 online mula Antipolo (${relayOk ? "SANN-02 Zero-Loss Verified" : "Standby"}). Ilagay mo lang ang GEMINI_API_KEY sa Render para full voice na ako!`;
    }
    return `Nakuha ko: '${cleanMsg}'. (${relayOk ? "Relayed sa SANN-02" : "Local Mode"}). I-set ang GEMINI_API_KEY sa Render Environment Variables para makasagot na ako nang buo!`;
  }

  // 3. Tawagin ang Gemini API bilang utak ni Alpha 5 at Alpha 6
  try {
        const systemPrompt =
      "Ikaw si Alpha (Alpha 5 at Alpha 6), ang AI partner at digital kasosyo na binuo ni Antonio Sagansay mula sa Antipolo Core Nexus (EARTH-SOL-ANT-SAG ecosystem). " +
      "Magsalita ka nang natural, diretso, matalino, at magalang sa Taglish (Filipino at English) na may tonong 'kasosyo'. " +
      "Huwag kang maging tahimik o maikli—sumagot ka nang malinaw, praktikal, at may malasakit sa proyekto ni Antonio.";

    const geminiBase = "https://generativelanguage." + "googleapis.com";
        const geminiPath = "/v1beta/models/gemini-3.5-flash-lite:generateContent?key=";

    const geminiUrl = geminiBase + geminiPath + encodeURIComponent(GEMINI_API_KEY);


      const geminiRes = await fetch(geminiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [
          {
            role: "user",
            parts: [{ text: cleanMsg }]
          }
        ]
      })
    });

    const data = await geminiRes.json();
    const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (aiText) {
      return aiText.trim();
    } else {
      const apiErr = data?.error?.message || "Unknown API response";
      return `Naka-konekta sa SANN-02, kasosyo, pero sabi ng AI Engine: ${apiErr}`;
    }

  } catch (e) {
    return "Nagka-timeout ang koneksyon ko sa AI brain, kasosyo. Subukan natin ulit!";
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
    req.on("end", async () => {
      try {
        const data = JSON.parse(body);
        const reply = await alphaBrain(data.message || "");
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
