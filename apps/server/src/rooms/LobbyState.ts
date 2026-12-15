import { schema, t } from "@colyseus/schema";

// Один игрок: данные лобби + положение в игровом мире
export const Player = schema({
  id: t.string(),                        // sessionId от Colyseus
  username: t.string(),
  isHost: t.boolean().default(false),
  isReady: t.boolean().default(false),
  color: t.string(),                     // цвет из PLAYER_COLORS, у всех разный
  x: t.number().default(0),              // координаты считает только сервер
  y: t.number().default(0),
  direction: t.string().default("right"), // "left" | "right", куда смотрит спрайт
  isMoving: t.boolean().default(false),  // для анимации ходьбы
}, "Player");
export type Player = InstanceType<typeof Player>;

// Состояние всей комнаты. Colyseus сам рассылает изменения всем клиентам.
export const LobbyState = schema({
  roomCode: t.string(),
  status: t.string().default("waiting"), // "waiting" | "playing"
  hostId: t.string().default(""),
  players: t.map(Player),                // ключ: sessionId
}, "LobbyState");
export type LobbyState = InstanceType<typeof LobbyState>;
