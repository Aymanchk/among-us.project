import { Client, ErrorCode, type Room } from "@colyseus/sdk";
import { ErrorCodes, ROOM_NAME, type GamePlayer, type LobbyPlayer, type LobbyStatus } from "@among-us/shared";

interface LobbyState {
  roomCode: string;
  status: LobbyStatus;
  players: ReadonlyMap<string, GamePlayer>;
}

export type LobbyConnection = Room<LobbyState, LobbyState>;
export type LobbySnapshot = Omit<LobbyState, "players"> & { players: LobbyPlayer[] };

const endpoint = import.meta.env.VITE_COLYSEUS_URL?.trim() ||
  `${window.location.protocol}//${window.location.hostname}:2567`;

const client = new Client(endpoint);

export function connectToLobby(username: string, roomCode?: string): Promise<LobbyConnection> {
  const options = { username: username.trim() };
  return roomCode
    ? client.joinById<LobbyState>(roomCode.trim().toUpperCase(), options)
    : client.create<LobbyState>(ROOM_NAME, options);
}

export function readLobby(state?: LobbyState): LobbySnapshot | null {
  if (!state?.roomCode || !state.players) return null;
  return {
    roomCode: state.roomCode,
    status: state.status,
    players: Array.from(state.players.values(), ({ id, username, isHost, isReady }) => ({
      id, username, isHost, isReady,
    })),
  };
}

export function subscribeToGamePlayers(room: LobbyConnection, onPlayers: (players: ReadonlyMap<string, GamePlayer>) => void) {
  function sync(state?: LobbyState) {
    if (state?.status === "playing" && state.players) onPlayers(state.players);
  }

  room.onStateChange(sync);
  sync(room.state);
  return () => room.onStateChange.remove(sync);
}

export function describeConnectionError(error: unknown): string {
  if (error instanceof Error) {
    const code = "code" in error ? error.code : undefined;
    if (error.message.includes(ErrorCodes.InvalidUsername)) {
      return "Enter a valid username and try again.";
    }
    // Colyseus reports missing and locked room IDs with the same error code.
    if (/\b(is locked|is full|already full)\b/i.test(error.message)) {
      return "Room is full. Ask your host for another code.";
    }
    if (code === ErrorCode.MATCHMAKE_INVALID_ROOM_ID) {
      return "Room not found. Check the code and try again.";
    }
  }
  return "Could not connect to the server. Try again in a moment.";
}
