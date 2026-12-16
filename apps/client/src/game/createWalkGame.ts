import Phaser from "phaser";
import type { LobbyConnection } from "../services/multiplayer/client";
import { WalkScene } from "./scenes/WalkScene";

export function createWalkGame(parent: HTMLElement, onReady: () => void, onFailure: () => void, room?: LobbyConnection) {
  const scene = new WalkScene(onReady, onFailure, room);
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    // The menu preview's FIT canvas can retain inline sizes when Phaser reuses it.
    canvas: parent.ownerDocument.createElement("canvas"),
    backgroundColor: "#0b1420",
    pixelArt: true,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: { target: parent }, mouse: false, touch: false },
    scale: { mode: Phaser.Scale.RESIZE },
    physics: { default: "arcade", arcade: { gravity: { x: 0, y: 0 } } },
    scene,
  });

  const resetKeys = () => scene.releaseControls();
  parent.addEventListener("blur", resetKeys);
  return () => {
    parent.removeEventListener("blur", resetKeys);
    scene.disposePlayers();
    game.destroy(true);
  };
}
