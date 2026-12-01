import { schema, t } from "@colyseus/schema";

// Один игрок в лобби
export const Player = schema({
  id: t.string(),                      // sessionId от Colyseus
  username: t.string(),
  isHost: t.boolean().default(false),
  isReady: t.boolean().default(false),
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
