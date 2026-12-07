import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Keyboard, Map } from "lucide-react";
import { Brand } from "../components/Brand";
import "./walkMode.css";

interface WalkModeProps {
  onExit: () => void;
}

export function WalkMode({ onExit }: WalkModeProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let active = true;
    let destroy: (() => void) | undefined;
    mount.focus({ preventScroll: true });

    function fail() {
      if (active) setStatus("failed");
    }

    void import("./createWalkGame").then(({ createWalkGame }) => {
      if (!active) return;
      destroy = createWalkGame(mount, () => { if (active) setStatus("ready"); }, fail);
    }).catch(fail);

    return () => {
      active = false;
      destroy?.();
    };
  }, []);

  return (
    <main className="walk-layout" aria-labelledby="walk-title">
      <header className="walk-header">
        <Brand />
        <button className="back-button" type="button" onClick={onExit}>
          <ArrowLeft size={16} aria-hidden="true" /> Main Menu
        </button>
      </header>

      <section className="walk-panel" aria-labelledby="walk-title">
        <div className="walk-heading">
          <h1 id="walk-title"><Map size={17} aria-hidden="true" /> Walk Mode</h1>
          <span>Narada / Main Deck</span>
        </div>
        <div className="walk-stage">
          <div className="walk-canvas" ref={mountRef} role="region" aria-label="Ship deck" aria-describedby="walk-controls" tabIndex={0} />
          {status !== "ready" && (
            <p className="walk-message" role={status === "failed" ? "alert" : "status"}>
              {status === "failed" ? "The deck could not load. Return to the main menu to try again." : "Loading deck…"}
            </p>
          )}
        </div>
        <footer className="walk-controls" id="walk-controls">
          <Keyboard size={17} aria-hidden="true" />
          <span>Move</span>
          <span className="walk-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>
          <span>or</span>
          <span className="walk-keys" aria-label="Arrow keys"><kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd></span>
        </footer>
      </section>
    </main>
  );
}
