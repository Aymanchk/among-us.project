import { Room, type Client } from "@colyseus/core";
import {
  MAX_PLAYERS, ROOM_CODE_LENGTH, USERNAME_MAX_LENGTH,
  Messages, ErrorCodes,
  type JoinOptions, type SetReadyPayload,
} from "@among-us/shared";
import { LobbyState, Player } from "./LobbyState.ts";

// Коды всех живых комнат на этом сервере, чтобы не выдать один код дважды
const usedCodes = new Set<string>();
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // без похожих 0/O и 1/I

function generateCode(): string {
  let code: string;
  do {
    code = "";
    for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
      code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
  } while (usedCodes.has(code));
  usedCodes.add(code);
  return code;
}

export class LobbyRoom extends Room<{ state: LobbyState }> {
  maxClients = MAX_PLAYERS; // 6-й игрок получит отказ автоматически
  state = new LobbyState();

  messages = {
    [Messages.SetReady]: (client: Client, payload: SetReadyPayload) => {
      const player = this.state.players.get(client.sessionId);
      if (player) player.isReady = Boolean(payload?.ready);
    },

    [Messages.StartGame]: (client: Client) => {
      if (client.sessionId !== this.state.hostId) return; // только хост
      if (this.state.status === "playing") return;
      this.state.status = "playing";
      this.lock(); // во время игры новых игроков не пускаем
    },
  };

  async onCreate() {
    this.roomId = generateCode();      // код комнаты = её id, вход через joinById
    this.state.roomCode = this.roomId;
    await this.setPrivate(true);       // не показывать в общем списке
    console.log(`[${this.roomId}] комната создана`);
  }

  onJoin(client: Client, options: JoinOptions) {
    const username = String(options?.username ?? "").trim();
    if (!username || username.length > USERNAME_MAX_LENGTH) {
      throw new Error(ErrorCodes.InvalidUsername); // вход отклонён
    }

    const player = new Player();
    player.id = client.sessionId;
    player.username = username;

    if (this.state.players.size === 0) {  // первый вошедший = хост
      player.isHost = true;
      this.state.hostId = client.sessionId;
    }

    this.state.players.set(client.sessionId, player);
    console.log(`[${this.roomId}] вошёл ${username} (${this.state.players.size}/${MAX_PLAYERS})`);
  }

  onLeave(client: Client) {
    const leaving = this.state.players.get(client.sessionId);
    if (!leaving) return; // игрок не успел войти (например, неверное имя)
    this.state.players.delete(client.sessionId);
    console.log(`[${this.roomId}] вышел ${leaving.username}`);

    if (client.sessionId === this.state.hostId) {
      const next = this.state.players.values().next().value as Player | undefined;
      this.state.hostId = next ? next.id : "";
      if (next) {
        next.isHost = true;
        console.log(`[${this.roomId}] новый хост: ${next.username}`);
      }
    }
  }

  onDispose() {
    usedCodes.delete(this.roomId); // пустая комната удаляется сама
    console.log(`[${this.roomId}] комната удалена`);
  }
}
