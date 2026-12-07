import type Phaser from "phaser";
import suitsUrl from "../../../../assets/characters/crew-suits.png";

export const CREW_TEXTURE = "crew-suits";

export function loadCrewSuits(scene: Phaser.Scene) {
  scene.load.spritesheet(CREW_TEXTURE, suitsUrl, { frameWidth: 64, frameHeight: 64 });
}

export function createCrewAnimations(scene: Phaser.Scene) {
  scene.anims.create({
    key: "idle",
    frames: scene.anims.generateFrameNumbers(CREW_TEXTURE, { start: 0, end: 3 }),
    frameRate: 4,
    repeat: -1,
  });
  scene.anims.create({
    key: "walk",
    frames: scene.anims.generateFrameNumbers(CREW_TEXTURE, { start: 4, end: 11 }),
    frameRate: 10,
    repeat: -1,
  });
}
