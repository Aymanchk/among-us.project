import Phaser from "phaser";
import type { GamePlayer } from "@among-us/shared";
import { CREW_TEXTURE } from "../animations/crewAnimations";
import { Player } from "./Player";

const FOLLOW_TIME_MS = 75;

export class RemotePlayer extends Player<Phaser.GameObjects.Sprite> {
  private targetX: number;
  private targetY: number;

  constructor(scene: Phaser.Scene, state: GamePlayer) {
    super(scene, scene.add.sprite(state.x, state.y, CREW_TEXTURE, 0), state);
    this.targetX = state.x;
    this.targetY = state.y;
  }

  sync(state: GamePlayer) {
    this.targetX = state.x;
    this.targetY = state.y;
    if (this.isTeleport(state)) {
      this.sprite.setPosition(state.x, state.y);
      this.alignDecorations();
    }
    this.setMotion(state.isMoving, state.direction);
  }

  update(delta: number) {
    const { x, y } = this.sprite;
    const fraction = Math.hypot(x - this.targetX, y - this.targetY) < 0.1 ? 1 : 1 - Math.exp(-delta / FOLLOW_TIME_MS);
    this.sprite.setPosition(Phaser.Math.Linear(x, this.targetX, fraction), Phaser.Math.Linear(y, this.targetY, fraction));
    this.alignDecorations();
  }
}
