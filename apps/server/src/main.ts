import { defineServer, defineRoom, playground } from "colyseus";
import { ROOM_NAME } from "@among-us/shared";
import { LobbyRoom } from "./rooms/LobbyRoom.ts";

const port = Number(process.env.PORT) || 2567;

const server = defineServer({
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
