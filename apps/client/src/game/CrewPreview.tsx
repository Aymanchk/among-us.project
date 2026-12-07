import { useEffect, useRef, useState } from "react";
import { Footprints, ScanLine, View } from "lucide-react";
import airlockUrl from "../../../../assets/scenes/airlock.webp";
import type { PreviewGame } from "./createPreviewGame";

export function CrewPreview() {
  const mount = useRef<HTMLDivElement>(null);
  const game = useRef<PreviewGame | null>(null);
  const requestedWalk = useRef(false);
  const [walking, setWalking] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const parent = mount.current;
    if (!parent) return;
    let cancelled = false;

    void import("./createPreviewGame").then(({ createPreviewGame }) => {
      if (cancelled) return;
      game.current = createPreviewGame(parent, () => { if (!cancelled) setFailed(true); });
      game.current.setWalking(requestedWalk.current);
    }).catch(() => { if (!cancelled) setFailed(true); });

    return () => {
      cancelled = true;
      game.current?.destroy();
      game.current = null;
    };
  }, []);

  function changeAnimation(walk: boolean) {
    requestedWalk.current = walk;
    setWalking(walk);
    game.current?.setWalking(walk);
  }

  return (
    <section className="preview-panel" aria-label="Crew preview">
      <header className="preview-header">
        <span><ScanLine size={17} aria-hidden="true" /> Crew preview</span>
        <span className="preview-location"><span className="status-dot" /> Airlock</span>
      </header>
      <div className="preview-scene" style={{ backgroundImage: `url(${airlockUrl})` }}>
        <div className="preview-frame" aria-hidden="true" />
        <div ref={mount} className="phaser-mount" aria-hidden="true" />
        {failed && <p className="preview-error" role="status">Preview unavailable</p>}
      </div>
      <footer className="preview-footer" aria-label="Preview animation">
        <button type="button" disabled={failed} aria-pressed={!walking} onClick={() => changeAnimation(false)}>
          <View size={16} aria-hidden="true" /> Idle
        </button>
        <button type="button" disabled={failed} aria-pressed={walking} onClick={() => changeAnimation(true)}>
          <Footprints size={16} aria-hidden="true" /> Walk
        </button>
      </footer>
    </section>
  );
}
