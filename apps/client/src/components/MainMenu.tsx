import { useState, type FormEvent } from "react";
import { ArrowDownRight, ArrowLeft, ArrowRight, CircleAlert, Footprints, KeyRound, Plus, Radar, UsersRound } from "lucide-react";
import { MAX_PLAYERS, ROOM_CODE_LENGTH, USERNAME_MAX_LENGTH } from "@among-us/shared";
import { CrewPreview } from "../game/CrewPreview";
import { Brand } from "./Brand";

type Screen = "menu" | "create" | "join";

interface MainMenuProps {
  username: string;
  onUsernameChange: (value: string) => void;
  onEnter: (code?: string) => Promise<void>;
  onWalk: () => void;
  pending: boolean;
  error: string;
  clearError: () => void;
}

export function MainMenu({ username, onUsernameChange, onEnter, onWalk, pending, error, clearError }: MainMenuProps) {
  const [screen, setScreen] = useState<Screen>("menu");
  const [roomCode, setRoomCode] = useState("");

  function open(next: Screen) {
    clearError();
    setScreen(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (screen === "menu" && !username.trim()) {
      open("create");
      return;
    }
    if (!username.trim()) {
      const usernameInput = event.currentTarget.querySelector<HTMLInputElement>('[name="username"]');
      usernameInput?.setCustomValidity("Enter your callsign.");
      usernameInput?.reportValidity();
      return;
    }
    void onEnter(screen === "join" ? roomCode : undefined);
  }

  return (
    <main className="menu-layout">
      <section className="menu-panel" aria-labelledby="screen-title">
        <header className="menu-header"><Brand /></header>

        <div className="menu-body">
          {screen === "menu" ? (
            <div className="menu-intro">
              <p className="eyebrow"><Radar size={15} aria-hidden="true" /> Orbital crew terminal</p>
              <h1 id="screen-title" className="menu-title">NARADA</h1>
              <p className="intro-copy">Explore the ship solo or meet your crew in a private lobby.</p>
            </div>
          ) : (
            <div className="menu-intro">
              <button className="back-button" type="button" onClick={() => open("menu")} disabled={pending}>
                <ArrowLeft size={16} aria-hidden="true" /> Main Menu
              </button>
              <h1 id="screen-title">{screen === "create" ? "HOST A CREW" : "JOIN A CREW"}</h1>
              <p className="intro-copy">
                {screen === "create" ? "Create a room and share its code with your crew." : "Enter the room code shared by your host."}
              </p>
            </div>
          )}

          <form key={screen} className="menu-form" onSubmit={submit} aria-busy={pending}>
            <label className="field">
              <span>Username</span>
              <input
                name="username"
                type="text"
                autoComplete="nickname"
                autoFocus={screen === "create" || (screen === "join" && !username.trim())}
                maxLength={USERNAME_MAX_LENGTH}
                required={screen !== "menu"}
                disabled={pending}
                placeholder="Enter your callsign"
                value={username}
                onChange={(event) => {
                  event.currentTarget.setCustomValidity("");
                  onUsernameChange(event.target.value);
                  clearError();
                }}
              />
            </label>

            {screen === "join" && (
              <label className="field">
                <span>Room Code</span>
                <input
                  className="code-field"
                  name="roomCode"
                  type="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  autoFocus={Boolean(username.trim())}
                  spellCheck={false}
                  required
                  disabled={pending}
                  minLength={ROOM_CODE_LENGTH}
                  maxLength={ROOM_CODE_LENGTH}
                  pattern={`[A-Z0-9]{${ROOM_CODE_LENGTH}}`}
                  title={`Enter the ${ROOM_CODE_LENGTH}-character room code`}
                  placeholder="AB12CD"
                  value={roomCode}
                  onChange={(event) => {
                    setRoomCode(event.target.value.trim().toUpperCase().slice(0, ROOM_CODE_LENGTH));
                    clearError();
                  }}
                />
              </label>
            )}

            <div className="menu-actions">
              <button className="action action-primary" type="submit" disabled={pending}>
                {screen === "join" ? <KeyRound size={19} aria-hidden="true" /> : <Plus size={21} aria-hidden="true" />}
                <span>{pending ? "Connecting…" : screen === "join" ? "Join Game" : "Create Lobby"}</span>
                <ArrowRight className="action-end" size={19} aria-hidden="true" />
              </button>
              {screen === "menu" && <>
                <button className="action action-secondary" type="button" onClick={() => open("join")} disabled={pending}>
                  <KeyRound size={18} aria-hidden="true" /><span>Join Lobby</span>
                  <ArrowRight className="action-end" size={19} aria-hidden="true" />
                </button>
                <button className="action action-secondary" type="button" onClick={onWalk} disabled={pending}>
                  <Footprints size={18} aria-hidden="true" /><span>Singleplayer / Walk Mode</span>
                  <ArrowRight className="action-end" size={19} aria-hidden="true" />
                </button>
              </>}
            </div>

            {error && <p className="connection-error" role="alert"><CircleAlert size={18} aria-hidden="true" />{error}</p>}
          </form>
        </div>

        <footer className="menu-footer">
          <div><UsersRound size={16} aria-hidden="true" /> Private rooms <span className="footer-separator">/</span> Up to {MAX_PLAYERS} players</div>
          <ArrowDownRight size={17} aria-hidden="true" />
        </footer>
      </section>

      <CrewPreview />
    </main>
  );
}
