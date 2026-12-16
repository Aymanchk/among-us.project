import Phaser from "phaser";
import { Messages, type GamePlayer, type Point } from "@among-us/shared";
import { subscribeToGamePlayers, type LobbyConnection } from "../../services/multiplayer/client";
import { CREW_TEXTURE, loadCrewSuits } from "../animations/crewAnimations";
import { LocalPlayer } from "../entities/LocalPlayer";
import { RemotePlayer } from "../entities/RemotePlayer";
import { createShipMap } from "../shipMap";

export class WalkScene extends Phaser.Scene {
  private localPlayer?: LocalPlayer;
  private readonly remotePlayers = new Map<string, RemotePlayer>();
  private unsubscribe?: () => void;

  constructor(
    private readonly onReady: () => void,
    private readonly onFailure: () => void,
    private readonly room?: LobbyConnection,
  ) {
    super("walk");
  }

  preload() {
    if (!this.textures.exists(CREW_TEXTURE)) {
      this.load.once(Phaser.Loader.Events.FILE_LOAD_ERROR, this.onFailure);
      loadCrewSuits(this);
    }
  }

  create() {
    const keyboard = this.input.keyboard;
    if (!this.textures.exists(CREW_TEXTURE) || !keyboard) {
      this.onFailure();
      return;
    }

    const { map, walls, spawn } = createShipMap(this);
    const width = map.widthInPixels;
    const height = map.heightInPixels;
    this.addStarfield(width, height);
    this.physics.world.setBounds(0, 0, width, height);
    this.cameras.main.setBounds(0, 0, width, height).setZoom(1.18);

    this.game.events.on(Phaser.Core.Events.BLUR, this.releaseControls, this);
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.releaseControls, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.disposePlayers, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.disposePlayers, this);

    const room = this.room;
    if (room) {
      this.unsubscribe = subscribeToGamePlayers(room, (players) => {
        const localState = players.get(room.sessionId);
        this.syncRemotePlayers(players, room.sessionId);

        if (localState && this.localPlayer) {
          this.localPlayer.sync(localState);
        } else if (localState) {
          this.setLocalPlayer(new LocalPlayer(this, keyboard, walls, localState, {
            state: localState,
            sendMove: (input) => {
              if (room.connection.isOpen) room.send(Messages.Move, input);
            },
          }), localState);
        } else {
          this.removeLocalPlayer();
        }
      });
    } else {
      this.setLocalPlayer(new LocalPlayer(this, keyboard, walls, spawn), spawn);
    }
  }

  update(_time: number, delta: number) {
    this.localPlayer?.update(delta);
    for (const remote of this.remotePlayers.values()) remote.update(delta);
  }

  releaseControls() {
    this.localPlayer?.releaseControls();
  }

  disposePlayers() {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.game?.events.off(Phaser.Core.Events.BLUR, this.releaseControls, this);
    this.game?.events.off(Phaser.Core.Events.HIDDEN, this.releaseControls, this);
    this.events?.off(Phaser.Scenes.Events.SHUTDOWN, this.disposePlayers, this);
    this.events?.off(Phaser.Scenes.Events.DESTROY, this.disposePlayers, this);
    this.removeLocalPlayer();
    for (const player of this.remotePlayers.values()) player.destroy();
    this.remotePlayers.clear();
  }

  private setLocalPlayer(player: LocalPlayer, spawn: Point) {
    this.localPlayer = player;
    this.cameras.main.centerOn(spawn.x, spawn.y).startFollow(player.sprite, true, 0.1, 0.1);
    this.onReady();
  }

  private removeLocalPlayer() {
    if (!this.localPlayer) return;
    this.cameras.main?.stopFollow();
    this.localPlayer.destroy();
    this.localPlayer = undefined;
  }

  private syncRemotePlayers(players: ReadonlyMap<string, GamePlayer>, localSessionId: string) {
    for (const [sessionId, state] of players) {
      if (sessionId === localSessionId) continue;
      const player = this.remotePlayers.get(sessionId);
      if (player) player.sync(state);
      else this.remotePlayers.set(sessionId, new RemotePlayer(this, state));
    }

    for (const [sessionId, player] of this.remotePlayers) {
      if (players.has(sessionId)) continue;
      player.destroy();
      this.remotePlayers.delete(sessionId);
    }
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
