import { useEffect, useRef, useState } from "react";
import { Messages } from "@among-us/shared";
import { Lobby } from "./components/Lobby";
import { MainMenu } from "./components/MainMenu";
import { WalkMode } from "./game/WalkMode";
import {
  connectToLobby, describeConnectionError, readLobby,
  type LobbyConnection, type LobbySnapshot,
} from "./services/multiplayer/client";

export function App() {
  const [username, setUsername] = useState("");
  const [walkingSolo, setWalkingSolo] = useState(false);
  const [room, setRoom] = useState<LobbyConnection | null>(null);
  const [snapshot, setSnapshot] = useState<LobbySnapshot | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const activeRoom = useRef<LobbyConnection | null>(null);
  const connectionInFlight = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const active = activeRoom.current;
      activeRoom.current = null;
      if (active) void active.leave().catch(() => {});
    };
  }, []);

  async function enterLobby(code?: string) {
    if (connectionInFlight.current || activeRoom.current) return;
    connectionInFlight.current = true;
    setError("");
    setPending(true);

    try {
      const joined = await connectToLobby(username, code);
      if (!mounted.current) {
        await joined.leave();
        return;
      }

      activeRoom.current = joined;
      joined.reconnection.enabled = false;
      let playing = false;
      function syncLobby(state?: LobbyConnection["state"]) {
        if (activeRoom.current !== joined || (playing && state?.status === "playing")) return;
        const next = readLobby(state);
        playing = next?.status === "playing";
        setSnapshot(next);
      }
      joined.onStateChange(syncLobby);
      joined.onLeave(() => {
        if (activeRoom.current !== joined) return;
        activeRoom.current = null;
        setRoom(null);
        setSnapshot(null);
        setError("Connection lost. Join the lobby again to reconnect.");
      });
      syncLobby(joined.state);
      setRoom(joined);
    } catch (cause) {
      if (mounted.current) setError(describeConnectionError(cause));
    } finally {
      connectionInFlight.current = false;
      if (mounted.current) setPending(false);
    }
  }

  async function leaveLobby() {
    const leaving = activeRoom.current;
    if (!leaving) return;
    activeRoom.current = null;
    setRoom(null);
    setSnapshot(null);
    setPending(true);
    try {
      await leaving.leave();
    } catch (cause) {
      if (mounted.current) setError(describeConnectionError(cause));
    } finally {
      if (mounted.current) setPending(false);
    }
  }

  if (room) {
    if (snapshot?.status === "playing") {
      return <WalkMode room={room} onExit={() => void leaveLobby()} />;
    }

    return <Lobby
      snapshot={snapshot}
      sessionId={room.sessionId}
      onLeave={leaveLobby}
      onStart={() => { if (room.connection.isOpen) room.send(Messages.StartGame); }}
    />;
  }

  if (walkingSolo) {
    return <WalkMode onExit={() => setWalkingSolo(false)} />;
  }

  return (
    <MainMenu
      username={username}
      onUsernameChange={setUsername}
      onEnter={enterLobby}
      onWalk={() => setWalkingSolo(true)}
      pending={pending}
      error={error}
      clearError={() => setError("")}
    />
  );
}
