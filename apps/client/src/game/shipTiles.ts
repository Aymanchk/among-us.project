import type Phaser from "phaser";

export const TILE_SIZE = 32;
export const SHIP_TILESET = "narada-deck-tiles";

export enum Tile {
  Corridor,
  Observation,
  Bridge,
  Medical,
  Cargo,
  Hydroponics,
  Engineering,
  LaneNorth,
  LaneSouth,
  DoorHorizontal,
  DoorVertical,
  BulkheadHorizontal,
  BulkheadVertical,
  BulkheadJoint,
  Window,
  Console,
  Canister,
  Crate,
  Planter,
  Reactor,
  MedPod,
}

export function createShipTiles(scene: Phaser.Scene) {
  const tiles = scene.textures.createCanvas(SHIP_TILESET, (Tile.MedPod + 1) * TILE_SIZE, TILE_SIZE);
  if (!tiles) throw new Error("Could not create the deck tileset.");
  const ctx = tiles.context;

  function rect(color: string, x: number, y: number, width: number, height: number) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  function tile(index: Tile, draw: () => void) {
    ctx.save();
    ctx.translate(index * TILE_SIZE, 0);
    draw();
    ctx.restore();
  }

  function floor(base: string, seam: string) {
    rect("#19242b", 0, 0, 32, 32);
    rect(base, 1, 1, 30, 30);
    rect(seam, 2, 2, 28, 1);
    rect(seam, 2, 3, 1, 26);
    rect("#172229", 2, 28, 2, 2);
    rect("#172229", 28, 28, 2, 2);
  }

  function bulkhead(vertical = false) {
    if (vertical) {
      ctx.translate(TILE_SIZE, 0);
      ctx.rotate(Math.PI / 2);
    }
    rect("#131b21", 0, 0, 32, 32);
    rect("#33484e", 0, 2, 32, 22);
    rect("#53706f", 0, 2, 32, 2);
    rect("#26383f", 0, 19, 32, 6);
    rect("#0e171d", 0, 25, 32, 7);
    rect("#213038", 30, 5, 1, 14);
    rect("#86a09b", 3, 6, 2, 2);
    rect("#86a09b", 26, 6, 2, 2);
  }

  function threshold(vertical = false) {
    floor("#3a4749", "#4d5e5e");
    if (vertical) {
      ctx.translate(TILE_SIZE, 0);
      ctx.rotate(Math.PI / 2);
    }
    rect("#181f24", 0, 2, 32, 4);
    rect("#181f24", 0, 26, 32, 4);
    for (let x = 1; x < 32; x += 8) {
      rect("#ad854e", x, 3, 4, 2);
      rect("#ad854e", x, 27, 4, 2);
    }
  }

  function equipment(base: string, light: string) {
    rect("#18262d", 0, 0, 32, 32);
    rect("#0b151c", 2, 3, 28, 28);
    rect(base, 3, 2, 26, 25);
    rect(light, 4, 3, 24, 2);
    rect("#19272e", 5, 25, 22, 4);
  }

  tile(Tile.Corridor, () => floor("#35434b", "#42535a"));
  tile(Tile.Observation, () => floor("#293b4b", "#354d5e"));
  tile(Tile.Bridge, () => floor("#2c444b", "#3d555d"));
  tile(Tile.Medical, () => floor("#374753", "#4b5b69"));
  tile(Tile.Cargo, () => floor("#3b3e46", "#515058"));
  tile(Tile.Hydroponics, () => floor("#2e4440", "#435d51"));
  tile(Tile.Engineering, () => floor("#383d48", "#4a5060"));

  tile(Tile.LaneNorth, () => {
    floor("#35434b", "#42535a");
    rect("#56706f", 0, 5, 32, 1);
    rect("#82a096", 3, 5, 11, 1);
  });
  tile(Tile.LaneSouth, () => {
    floor("#35434b", "#42535a");
    rect("#56706f", 0, 26, 32, 1);
    rect("#82a096", 18, 26, 11, 1);
  });
  tile(Tile.DoorHorizontal, () => threshold());
  tile(Tile.DoorVertical, () => threshold(true));
  tile(Tile.BulkheadHorizontal, () => bulkhead());
  tile(Tile.BulkheadVertical, () => bulkhead(true));

  tile(Tile.BulkheadJoint, () => {
    bulkhead();
    rect("#607376", 7, 4, 18, 19);
    rect("#38494f", 9, 6, 14, 15);
    rect("#c39b5d", 12, 11, 8, 3);
  });
  tile(Tile.Window, () => {
    bulkhead();
    rect("#0e242f", 1, 6, 30, 13);
    rect("#274753", 1, 7, 30, 3);
    rect("#71acbd", 1, 17, 30, 2);
    rect("#afcdd1", 12, 11, 2, 1);
  });
  tile(Tile.Console, () => {
    equipment("#415457", "#657c7a");
    rect("#152b35", 6, 7, 20, 10);
    rect("#6ad0bb", 8, 9, 9, 2);
    rect("#467981", 8, 13, 14, 1);
    rect("#d5a65e", 21, 20, 3, 2);
  });
  tile(Tile.Canister, () => {
    equipment("#424a59", "#697688");
    rect("#1d2b39", 7, 7, 18, 16);
    rect("#6997ad", 9, 8, 14, 13);
    rect("#bcced3", 9, 9, 14, 2);
    rect("#395572", 9, 17, 14, 2);
  });
  tile(Tile.Crate, () => {
    equipment("#675a46", "#98836a");
    rect("#3b3731", 7, 7, 18, 14);
    rect("#877257", 8, 8, 16, 12);
    rect("#423a31", 13, 8, 6, 12);
    rect("#c2a374", 14, 13, 4, 3);
  });
  tile(Tile.Planter, () => {
    equipment("#485650", "#788879");
    rect("#172e2a", 6, 6, 20, 17);
    for (const [x, y] of [[11, 13], [20, 11], [17, 18]]) {
      ctx.fillStyle = "#508d69";
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      rect("#9fc184", x - 1, y - 2, 2, 3);
    }
  });
  tile(Tile.Reactor, () => {
    equipment("#535065", "#79788b");
    rect("#24243a", 5, 6, 22, 18);
    rect("#665f91", 8, 8, 16, 14);
    rect("#a99ae2", 11, 10, 10, 10);
    rect("#ead3f5", 14, 12, 4, 6);
  });
  tile(Tile.MedPod, () => {
    equipment("#788287", "#a2aeb1");
    rect("#223b48", 6, 7, 20, 14);
    rect("#64a5ba", 8, 9, 16, 10);
    rect("#a3ddde", 9, 10, 14, 2);
    rect("#d9b68d", 11, 22, 4, 2);
  });

  tiles.refresh();
}
