import type Phaser from "phaser";
import { TILE_SIZE, type Direction, type GamePlayer, type Point } from "@among-us/shared";
import { CREW_FRAME_SIZE, createCrewAnimations } from "../animations/crewAnimations";

export const PLAYER_ORIGIN_Y = 50 / CREW_FRAME_SIZE;
const TELEPORT_DISTANCE = 4 * TILE_SIZE;

export class Player<Sprite extends Phaser.GameObjects.Sprite> {
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly label?: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, readonly sprite: Sprite, appearance?: GamePlayer) {
    sprite.setOrigin(0.5, PLAYER_ORIGIN_Y).setDepth(3);
    createCrewAnimations(scene, sprite, appearance?.color);
    this.setMotion(appearance?.isMoving ?? false, appearance?.direction);
    this.shadow = scene.add.ellipse(sprite.x, sprite.y + 7, 41, 13, 0x080e14, 0.7).setDepth(2);

    if (appearance) {
      sprite.setName(appearance.id);
      this.label = scene.add.text(sprite.x, sprite.y - 47, appearance.username, {
        color: "#f2eedf",
        backgroundColor: "#111819",
        fontFamily: "monospace",
        fontSize: "12px",
        padding: { x: 5, y: 2 },
      }).setOrigin(0.5, 1).setDepth(4);
    }
  }

  protected setMotion(isMoving: boolean, direction?: Direction) {
    if (direction) this.sprite.setFlipX(direction === "left");
    this.sprite.anims.play(isMoving ? "walk" : "idle", true);
  }

  protected isTeleport({ x, y }: Point) {
    return Math.hypot(x - this.sprite.x, y - this.sprite.y) > TELEPORT_DISTANCE;
  }

  protected alignDecorations() {
    const { x, y } = this.sprite;
    this.shadow.setPosition(x, y + 7);
    this.label?.setPosition(x, y - 47);
  }

  destroy() {
    this.label?.destroy();
    this.shadow.destroy();
    this.sprite.destroy();
  }
}
