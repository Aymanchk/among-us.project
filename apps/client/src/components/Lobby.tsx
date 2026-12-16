import { useEffect, useState } from "react";
import { ArrowLeft, Check, Copy, Crown, Play, Plus, Radio, UsersRound } from "lucide-react";
import { MAX_PLAYERS } from "@among-us/shared";
import sheetUrl from "../../../../assets/characters/crew-suits.png";
import type { LobbySnapshot } from "../services/multiplayer/client";
import { Brand } from "./Brand";

interface LobbyProps {
  snapshot: LobbySnapshot | null;
  sessionId: string;
  onLeave: () => Promise<void>;
  onStart: () => void;
}

export function Lobby({ snapshot, sessionId, onLeave, onStart }: LobbyProps) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    if (copyStatus === "idle") return;
    const timer = window.setTimeout(() => setCopyStatus("idle"), 2800);
    return () => window.clearTimeout(timer);
  }, [copyStatus]);

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopyStatus("copied");
    } catch {
      const selection = window.getSelection();
      const codeElement = document.getElementById("room-code");
      if (selection && codeElement) {
        const range = document.createRange();
        range.selectNodeContents(codeElement);
        selection.removeAllRanges();
        selection.addRange(range);
        try {
          if (document.execCommand("copy")) {
            selection.removeAllRanges();
            setCopyStatus("copied");
            return;
          }
        } catch { /* The code is selected for manual copying. */ }
      }
      setCopyStatus("error");
    }
  }

  const players = snapshot?.players ?? [];
  const status = snapshot ? (snapshot.status === "waiting" ? "Waiting" : "In progress") : "Connecting…";
  const canStart = snapshot?.status === "waiting" && players.some((player) => player.id === sessionId && player.isHost);

  return (
    <main className="lobby-layout" aria-labelledby="lobby-title">
      <header className="lobby-header">
        <button className="back-button" type="button" onClick={() => void onLeave()}>
          <ArrowLeft size={17} aria-hidden="true" /> Leave
        </button>
        <Brand />
        <span className="lobby-connection"><Radio size={15} aria-hidden="true" />{snapshot ? "Connected" : "Connecting…"}</span>
      </header>

      <section className="lobby-board">
        <div className="lobby-heading">
          <div>
            <p className="eyebrow"><UsersRound size={16} aria-hidden="true" /> Private crew lobby</p>
            <h1 id="lobby-title">ASSEMBLE YOUR CREW</h1>
            <p className="intro-copy">Share the room code with the people joining your crew.</p>
          </div>
          <div className="lobby-status" role="status">
            <span className="field-label">Room status</span>
            <strong><span className="status-dot" />{status}</strong>
            <div className="capacity" aria-hidden="true">
              {Array.from({ length: MAX_PLAYERS }, (_, index) => <span key={index} data-filled={index < players.length} />)}
            </div>
          </div>
        </div>

        <div className="crew-heading">
          <h2>Crew roster</h2>
          <p role="status">{players.length} <span>/</span> {MAX_PLAYERS}<span className="sr-only"> players connected</span></p>
        </div>
        <ul className="crew-grid" aria-label="Crew roster">
          {Array.from({ length: MAX_PLAYERS }, (_, index) => {
            const player = players[index];
            return (
              <li className={`crew-slot${player?.isHost ? " crew-slot-host" : ""}`} key={player?.id ?? `empty-${index}`}>
                <span className="slot-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                {player?.isHost && <span className="host-badge"><Crown size={13} aria-hidden="true" />Host</span>}
                {player ? (
                  <span
                    className="crew-suit"
                    style={{ backgroundImage: `url(${sheetUrl})`, backgroundPositionY: `${index * 25}%` }}
                    aria-hidden="true"
                  />
                ) : <span className="empty-suit"><Plus size={25} aria-hidden="true" /></span>}
                <strong className="crew-name">
                  {player?.username ?? "Empty slot"}{player?.id === sessionId && <span className="you-label"> (you)</span>}
                </strong>
                <span className={`slot-status${player ? " slot-online" : ""}`}>
                  <span className="status-dot" />{player ? "Connected" : "Open"}
                </span>
              </li>
            );
          })}
        </ul>

        <section className="room-code-panel" aria-label="Room code">
          <div>
            <p className="field-label">Room Code</p>
            <strong id="room-code">{snapshot?.roomCode ?? "······"}</strong>
          </div>
          <p>Use this code to join from another device.</p>
          <div className="copy-control">
            <button className="action action-secondary" disabled={!snapshot} type="button" onClick={() => snapshot && void copyCode(snapshot.roomCode)}>
              {copyStatus === "copied" ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
              <span>{copyStatus === "copied" ? "Copied" : "Copy Code"}</span>
            </button>
            <span className="copy-status" role="status">
              {copyStatus === "copied" && <span className="sr-only">Room code copied.</span>}
              {copyStatus === "error" && "Copy the selected code manually."}
            </span>
          </div>
        </section>
        {canStart && (
          <div className="lobby-start">
            <button className="action action-primary" type="button" onClick={onStart}>
              <Play size={17} aria-hidden="true" /> Start Game
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
