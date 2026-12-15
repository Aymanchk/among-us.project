import { networkInterfaces } from "node:os";
import "@colyseus/tools";
import { defineServer, defineRoom } from "@colyseus/core";
import { playground } from "@colyseus/playground";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { ROOM_NAME } from "@among-us/shared";
import { LobbyRoom } from "./rooms/LobbyRoom.ts";

const port = Number(process.env.PORT) || 2567;

const server = defineServer({
  transport: new WebSocketTransport(),
  rooms: {
    [ROOM_NAME]: defineRoom(LobbyRoom),
  },
  express: (app) => {
    // Проверка, что сервер жив (нужно для хостинга)
    app.get("/health", (_req, res) => { res.json({ ok: true }); });

    // Тестовая страница для ручной проверки комнат (только при разработке)
    if (process.env.NODE_ENV !== "production") {
      app.use("/playground", playground());
    }
  },
});

server.listen(port);
console.log(`Сервер запущен: ws://localhost:${port}`);

// Адреса для других ноутбуков в той же Wi-Fi сети
for (const addr of Object.values(networkInterfaces()).flat()) {
  if (addr?.family === "IPv4" && !addr.internal) console.log(`В локальной сети: ws://${addr.address}:${port}`);
}
