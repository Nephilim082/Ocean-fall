const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const path = require("path");

const app = express();
app.use(express.static(path.join(__dirname, "public")));
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const rooms = new Map();
const MAX_PLAYERS = 20;

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function broadcast(room, data, except = null) {
  for (const client of room.clients) if (client !== except) send(client, data);
}

wss.on("connection", ws => {
  ws.id = Math.random().toString(36).slice(2, 10);
  ws.roomId = "ocean-1";
  ws.player = { id: ws.id, name: "Survivor", x: 0, z: 0, yaw: 0, color: Math.floor(Math.random()*0xffffff) };
  let room = rooms.get(ws.roomId);
  if (!room) { room = { clients: new Set(), resources: { wood: 12, plastic: 8, scrap: 4 }, raft: [] }; rooms.set(ws.roomId, room); }
  if (room.clients.size >= MAX_PLAYERS) { send(ws, { type: "full", message: "السيرفر ممتلئ (20 لاعباً)." }); ws.close(); return; }
  room.clients.add(ws);
  send(ws, { type: "welcome", id: ws.id, players: [...room.clients].filter(c=>c!==ws).map(c=>c.player), resources: room.resources, raft: room.raft, maxPlayers: MAX_PLAYERS });
  broadcast(room, { type: "join", player: ws.player }, ws);

  ws.on("message", raw => {
    let msg; try { msg = JSON.parse(raw); } catch { return; }
    if (msg.type === "move") {
      ws.player.x = Number(msg.x) || 0; ws.player.z = Number(msg.z) || 0; ws.player.yaw = Number(msg.yaw) || 0;
      broadcast(room, { type: "move", player: ws.player }, ws);
    } else if (msg.type === "chat") {
      const text = String(msg.text || "").trim().slice(0, 240);
      if (text) broadcast(room, { type: "chat", name: String(msg.name || "Survivor").slice(0,20), text, id: ws.id });
    } else if (msg.type === "collect") {
      const kind = ["wood","plastic","scrap"].includes(msg.kind) ? msg.kind : null;
      if (kind) { room.resources[kind] += 1; broadcast(room, { type:"resources", resources:room.resources }); }
    } else if (msg.type === "build") {
      const cost = { wood: 3, plastic: 1 };
      if (room.resources.wood >= cost.wood && room.resources.plastic >= cost.plastic) {
        room.resources.wood -= cost.wood; room.resources.plastic -= cost.plastic;
        const piece = { id: Math.random().toString(36).slice(2), x: Number(msg.x)||0, z: Number(msg.z)||0, kind: ["floor","lamp","crate"].includes(msg.kind)?msg.kind:"floor" };
        room.raft.push(piece);
        broadcast(room, { type:"built", piece, resources:room.resources });
      }
    }
  });
  ws.on("close", () => {
    room.clients.delete(ws);
    broadcast(room, { type:"leave", id:ws.id });
    if (!room.clients.size) rooms.delete(ws.roomId);
  });
});

const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`Ocean Fall running at http://localhost:${port}`));