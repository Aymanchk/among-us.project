import Phaser from "phaser";
import { CREW_TEXTURE, createCrewAnimations, loadCrewSuits } from "./crewAnimations";
import { createShipMap } from "./shipMap";

const SPEED = 185;
type MovementKeys = Record<"W" | "A" | "S" | "D", Phaser.Input.Keyboard.Key>;

class WalkScene extends Phaser.Scene {
  private player?: Phaser.Physics.Arcade.Sprite;
  private shadow?: Phaser.GameObjects.Ellipse;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private movementKeys?: MovementKeys;

  constructor(private readonly onReady: () => void, private readonly onFailure: () => void) {
    super("walk");
  }

  preload() {
    this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, this.onFailure);
    loadCrewSuits(this);
  }

  create() {
    if (!this.textures.exists(CREW_TEXTURE) || !this.input.keyboard) {
      this.onFailure();
      return;
    }

    const { map, walls, spawn } = createShipMap(this);
    const mapWidth = map.widthInPixels;
    const mapHeight = map.heightInPixels;
    this.addStarfield(mapWidth, mapHeight);
    this.physics.world.setBounds(0, 0, mapWidth, mapHeight);

    createCrewAnimations(this);
    const player = this.physics.add.sprite(spawn.x, spawn.y, CREW_TEXTURE, 0)
      .setOrigin(0.5, 0.78)
      .setCollideWorldBounds(true)
      .setDepth(3)
      .play("idle");
    const body = player.body as Phaser.Physics.Arcade.Body;
    body.setSize(27, 17, false).setOffset(18.5, 43);
    this.physics.add.collider(player, walls);
    this.player = player;
    this.shadow = this.add.ellipse(spawn.x, spawn.y + 7, 41, 13, 0x080e14, 0.7).setDepth(2);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.movementKeys = this.input.keyboard.addKeys("W,A,S,D") as MovementKeys;

    const camera = this.cameras.main;
    camera.setBounds(0, 0, mapWidth, mapHeight);
    camera.setZoom(1.18);
    camera.centerOn(spawn.x, spawn.y);
    camera.startFollow(player, true, 0.1, 0.1);
    this.onReady();
  }

  update() {
    const { player, shadow, cursors, movementKeys } = this;
    if (!player || !shadow || !cursors || !movementKeys) return;

    const vx = Number(cursors.right.isDown || movementKeys.D.isDown)
      - Number(cursors.left.isDown || movementKeys.A.isDown);
    const vy = Number(cursors.down.isDown || movementKeys.S.isDown)
      - Number(cursors.up.isDown || movementKeys.W.isDown);
    const body = player.body as Phaser.Physics.Arcade.Body;
    body.velocity.set(vx, vy).normalize().scale(SPEED);

    if (vx !== 0) player.setFlipX(vx < 0);
    const { left, right, up, down } = body.blocked;
    const moving = (vx < 0 && !left) || (vx > 0 && !right)
      || (vy < 0 && !up) || (vy > 0 && !down);
    player.anims.play(moving ? "walk" : "idle", true);
    shadow.setPosition(body.center.x, body.bottom - 4);
  }

  private addStarfield(width: number, height: number) {
    const stars = this.add.graphics().setDepth(-1);
    const random = new Phaser.Math.RandomDataGenerator(["narada-deck"]);
    for (let index = 0; index < 210; index++) {
      const shade = index % 9 === 0 ? 0x9eb9ce : 0x5b7990;
      stars.fillStyle(shade, random.realInRange(0.25, 0.84));
      stars.fillCircle(random.between(0, width), random.between(0, height), index % 9 === 0 ? 1.4 : 0.7);
    }
  }
}

export function createWalkGame(parent: HTMLElement, onReady: () => void, onFailure: () => void) {
  const scene = new WalkScene(onReady, onFailure);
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

  const resetKeys = () => scene.input?.keyboard?.resetKeys();
  parent.addEventListener("blur", resetKeys);
  return () => {
    parent.removeEventListener("blur", resetKeys);
    game.destroy(true);
  };
}
