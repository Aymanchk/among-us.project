import { Room, type Client } from "@colyseus/core";
import {
  MAX_PLAYERS, ROOM_CODE_LENGTH, USERNAME_MAX_LENGTH,
  Messages, ErrorCodes,
  PLAYER_COLORS, PLAYER_SPEED, SPAWN_POINTS, moveWithCollisions,
  type JoinOptions, type SetReadyPayload, type MoveInput,
} from "@among-us/shared";
import { LobbyState, Player } from "./LobbyState.ts";

// Коды всех живых комнат на этом сервере, чтобы не выдать один код дважды
const usedCodes = new Set<string>();
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // без похожих 0/O и 1/I

const TICK_MS = 1000 / 30; // сервер пересчитывает движение 30 раз в секунду
const MAX_TICK_MS = 100;   // если сервер подвис, не даём игроку прыгнуть сквозь стену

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

  // Последняя команда движения каждого игрока. Клиентам не рассылается.
  private moveInputs = new Map<string, MoveInput>();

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

      let i = 0;
      this.state.players.forEach((player) => {
        const spawn = SPAWN_POINTS[i++];
        player.x = spawn.x;
        player.y = spawn.y;
      });
      this.setSimulationInterval((deltaMs) => this.tick(deltaMs), TICK_MS);
    },

    [Messages.Move]: (client: Client, input: MoveInput) => {
      if (this.state.status !== "playing") return;
      const x = Number(input?.x);
      const y = Number(input?.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return; // мусор игнорируем
      // Длина вектора не больше 1: так быстрее PLAYER_SPEED не пойти, что бы ни прислал клиент
      const length = Math.hypot(x, y);
      this.moveInputs.set(client.sessionId, length > 1 ? { x: x / length, y: y / length } : { x, y });
    },
  };

  // Один шаг мира: двигаем всех, кто держит клавиши. Координаты считает только сервер.
  private tick(deltaMs: number) {
    const step = (PLAYER_SPEED * Math.min(deltaMs, MAX_TICK_MS)) / 1000;
    this.state.players.forEach((player, sessionId) => {
      const input = this.moveInputs.get(sessionId);
      if (!input || (input.x === 0 && input.y === 0)) {
        player.isMoving = false;
        return;
      }
      const pos = { x: player.x, y: player.y };
      moveWithCollisions(pos, input.x * step, input.y * step);
      player.isMoving = pos.x !== player.x || pos.y !== player.y;
      player.x = pos.x;
      player.y = pos.y;
      if (input.x < 0) player.direction = "left";
      else if (input.x > 0) player.direction = "right";
    });
  }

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
    const usedColors = new Set(Array.from(this.state.players.values(), (p) => p.color));
    player.color = PLAYER_COLORS.find((c) => !usedColors.has(c))!; // цветов 5, игроков максимум 5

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
    this.state.players.delete(client.sessionId); // игрок исчезает из мира у всех
    this.moveInputs.delete(client.sessionId);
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
