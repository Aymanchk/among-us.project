import Phaser from "phaser";
import { CREW_TEXTURE, createCrewAnimations, loadCrewSuits } from "./animations/crewAnimations";

const WIDTH = 600;
const HEIGHT = 650;
const CENTER_X = 278;
const FLOOR_Y = 552;

class LobbyPreviewScene extends Phaser.Scene {
  private crew?: Phaser.GameObjects.Sprite;
  private shadow?: Phaser.GameObjects.Ellipse;
  private walking = false;
  private direction = 1;

  constructor(private readonly onFailure: () => void) {
    super("lobby-preview");
  }

  preload() {
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, this.onFailure);
    loadCrewSuits(this);
  }

  create() {
    if (!this.textures.exists(CREW_TEXTURE)) return;
    createCrewAnimations(this);
    this.anims.create({
      key: "idle-companion",
      frames: this.anims.generateFrameNumbers(CREW_TEXTURE, { start: 12, end: 15 }),
      frameRate: 4,
      repeat: -1,
    });

    this.add.ellipse(414, FLOOR_Y - 6, 93, 16, 0x070e10, 0.65);
    this.add.sprite(414, FLOOR_Y - 2, CREW_TEXTURE, 12).setOrigin(0.5, 0.9).setScale(1.85).play("idle-companion");
    this.shadow = this.add.ellipse(CENTER_X, FLOOR_Y + 3, 132, 22, 0x070e10, 0.74);
    this.crew = this.add.sprite(CENTER_X, FLOOR_Y, CREW_TEXTURE, 0).setOrigin(0.5, 0.9).setScale(2.75);
    this.crew.play(this.walking ? "walk" : "idle");
  }

  setWalking(walking: boolean) {
    this.walking = walking;
    this.crew?.play(walking ? "walk" : "idle", true);
  }

  update(_time: number, delta: number) {
    if (!this.walking || !this.crew || !this.shadow) return;
    this.crew.x += this.direction * delta * 0.074;
    if (this.crew.x >= CENTER_X + 42) this.direction = -1;
    if (this.crew.x <= CENTER_X - 63) this.direction = 1;
    this.crew.setFlipX(this.direction < 0);
    this.shadow.x = this.crew.x;
  }
}

export interface PreviewGame {
  setWalking: (walking: boolean) => void;
  destroy: () => void;
}

export function createPreviewGame(parent: HTMLElement, onFailure: () => void): PreviewGame {
  const scene = new LobbyPreviewScene(onFailure);
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent,
    transparent: true,
    pixelArt: true,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: WIDTH, height: HEIGHT },
    scene,
  });
  return { setWalking: (walking) => scene.setWalking(walking), destroy: () => game.destroy(true) };
}
