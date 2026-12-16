import type Phaser from "phaser";
import { PLAYER_HITBOX, PLAYER_SPEED, type GamePlayer, type MoveInput, type Point } from "@among-us/shared";
import { CREW_FRAME_SIZE, CREW_TEXTURE } from "../animations/crewAnimations";
import { Player, PLAYER_ORIGIN_Y } from "./Player";

type MovementKeys = Record<"W" | "A" | "S" | "D", Phaser.Input.Keyboard.Key>;
const RECONCILE_AFTER_MS = 180;
const POSITION_EPSILON = 0.1;

interface NetworkInput {
  state: GamePlayer;
  sendMove: (input: MoveInput) => void;
}

export class LocalPlayer extends Player<Phaser.Physics.Arcade.Sprite> {
  private readonly body: Phaser.Physics.Arcade.Body;
  private readonly collider: Phaser.Physics.Arcade.Collider;
  private readonly cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly keys: MovementKeys;
  private lastInput: MoveInput = { x: 0, y: 0 };
  private target?: Point;
  private blockedMs = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly keyboard: Phaser.Input.Keyboard.KeyboardPlugin,
    walls: Phaser.Tilemaps.TilemapLayer,
    spawn: Point,
    private readonly network?: NetworkInput,
  ) {
    super(scene, scene.physics.add.sprite(spawn.x, spawn.y, CREW_TEXTURE, 0), network?.state);
    this.sprite.setCollideWorldBounds(true);
    this.body = this.sprite.body as Phaser.Physics.Arcade.Body;
    this.body.setSize(PLAYER_HITBOX.right - PLAYER_HITBOX.left, PLAYER_HITBOX.bottom - PLAYER_HITBOX.top, false)
      .setOffset(CREW_FRAME_SIZE / 2 + PLAYER_HITBOX.left, CREW_FRAME_SIZE * PLAYER_ORIGIN_Y + PLAYER_HITBOX.top);
    this.collider = scene.physics.add.collider(this.sprite, walls);
    this.cursors = keyboard.createCursorKeys();
    this.keys = keyboard.addKeys("W,A,S,D") as MovementKeys;
    if (network) this.sync(network.state);
  }

  sync(state: GamePlayer) {
    this.target = { x: state.x, y: state.y };
    if (this.isTeleport(state)) {
      this.body.reset(state.x, state.y);
      this.alignDecorations();
    }
    this.setMotion(state.isMoving, state.direction);
  }

  update(delta: number) {
    const { cursors, keys } = this;
    const x = Number(cursors.right.isDown || keys.D.isDown) - Number(cursors.left.isDown || keys.A.isDown);
    const y = Number(cursors.down.isDown || keys.S.isDown) - Number(cursors.up.isDown || keys.W.isDown);

    if (this.network) {
      this.sendInput({ x, y });
      this.followServerPosition(delta);
    } else {
      this.body.velocity.set(x, y).normalize().scale(PLAYER_SPEED);
      const { left, right, up, down } = this.body.blocked;
      const moving = (x < 0 && !left) || (x > 0 && !right) || (y < 0 && !up) || (y > 0 && !down);
      this.setMotion(moving, x < 0 ? "left" : x > 0 ? "right" : undefined);
    }

    this.alignDecorations();
  }

  releaseControls() {
    this.keyboard.resetKeys();
    this.sendInput({ x: 0, y: 0 });
  }

  destroy() {
    this.releaseControls();
    this.collider.destroy();
    super.destroy();
  }

  private sendInput(input: MoveInput) {
    if (!this.network || (input.x === this.lastInput.x && input.y === this.lastInput.y)) return;
    this.lastInput = input;
    this.network.sendMove(input);
  }

  private followServerPosition(delta: number) {
    if (!this.target) return;
    const dx = this.target.x - this.sprite.x;
    const dy = this.target.y - this.sprite.y;

    if (Math.hypot(dx, dy) <= POSITION_EPSILON) {
      this.blockedMs = 0;
      this.body.stop();
      if (dx !== 0 || dy !== 0) this.body.reset(this.target.x, this.target.y);
      return;
    }

    const { left, right, up, down } = this.body.blocked;
    const canMoveX = Math.abs(dx) > POSITION_EPSILON && !(dx < 0 ? left : right);
    const canMoveY = Math.abs(dy) > POSITION_EPSILON && !(dy < 0 ? up : down);
    this.blockedMs = canMoveX || canMoveY ? 0 : this.blockedMs + delta;
    if (this.blockedMs >= RECONCILE_AFTER_MS) {
      // A delayed patch can put the server ahead around a corner the body cannot cross directly.
      this.body.reset(this.target.x, this.target.y);
      this.blockedMs = 0;
      return;
    }

    this.body.velocity.set(dx, dy).scale(24).limit(PLAYER_SPEED * 2);
  }
}
