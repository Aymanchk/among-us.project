import type Phaser from "phaser";
import { PLAYER_COLORS } from "@among-us/shared";
import suitsUrl from "../../../../../assets/characters/crew-suits.png";

export const CREW_TEXTURE = "crew-suits";
export const CREW_FRAME_SIZE = 64;

// Spritesheet rows for the server's red, blue, green, yellow and purple suits.
const SUIT_ROWS = [3, 4, 1, 0, 2];
const FRAMES_PER_ROW = 12;

export function loadCrewSuits(scene: Phaser.Scene) {
  scene.load.spritesheet(CREW_TEXTURE, suitsUrl, { frameWidth: CREW_FRAME_SIZE, frameHeight: CREW_FRAME_SIZE });
}

export function createCrewAnimations(scene: Phaser.Scene, sprite?: Phaser.GameObjects.Sprite, color?: string) {
  const target = sprite?.anims ?? scene.anims;
  const firstFrame = color ? (SUIT_ROWS[PLAYER_COLORS.indexOf(color)] ?? 0) * FRAMES_PER_ROW : 0;

  target.create({
    key: "idle",
    frames: scene.anims.generateFrameNumbers(CREW_TEXTURE, { start: firstFrame, end: firstFrame + 3 }),
    frameRate: 4,
    repeat: -1,
  });
  target.create({
    key: "walk",
    frames: scene.anims.generateFrameNumbers(CREW_TEXTURE, { start: firstFrame + 4, end: firstFrame + 11 }),
    frameRate: 10,
    repeat: -1,
  });
}
