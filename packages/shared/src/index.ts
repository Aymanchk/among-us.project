// Общие константы и типы для клиента и сервера.
// Фронтенд и бэкенд импортируют их отсюда, чтобы не писать строки вручную.

export const ROOM_NAME = "lobby";
export const MAX_PLAYERS = 5;
export const ROOM_CODE_LENGTH = 6;
export const USERNAME_MAX_LENGTH = 16;

// Сообщения, которые клиент отправляет серверу: room.send(Messages.SetReady, {...})
export const Messages = {
  SetReady: "setReady",
  StartGame: "startGame",
} as const;

// Коды ошибок, которые сервер возвращает при неудачном входе
export const ErrorCodes = {
  InvalidUsername: "INVALID_USERNAME",
  GameAlreadyStarted: "GAME_ALREADY_STARTED",
} as const;

export type LobbyStatus = "waiting" | "playing";

export interface LobbyPlayer {
  id: string;
  username: string;
  isHost: boolean;
  isReady: boolean;
}

export interface JoinOptions {
  username: string;
}

export interface SetReadyPayload {
  ready: boolean;
}
