import type Phaser from "phaser";
import { createShipTiles, SHIP_TILESET, TILE_SIZE, Tile } from "./shipTiles";

const COLUMNS = 60;
const ROWS = 42;
const HULL_LEFT = 5;
const HULL_RIGHT = 54;
const HULL_TOP = 4;
const HULL_BOTTOM = 37;
const NORTH_WALL = 17;
const SOUTH_WALL = 24;
const PARTITIONS = [21, 38];
const DOORS = [13, 29, 46];
const NORTH_FLOORS = [Tile.Observation, Tile.Bridge, Tile.Medical];
const SOUTH_FLOORS = [Tile.Cargo, Tile.Hydroponics, Tile.Engineering];
const ROOMS = [
  { x: DOORS[0], y: NORTH_WALL - 2, name: "Observation", color: "#a2c4d8" },
  { x: DOORS[1], y: NORTH_WALL - 2, name: "Bridge", color: "#a4d7cf" },
  { x: DOORS[2], y: NORTH_WALL - 2, name: "Medical", color: "#b5cbd9" },
  { x: DOORS[0], y: SOUTH_WALL + 2, name: "Cargo", color: "#d0b596" },
  { x: DOORS[1], y: SOUTH_WALL + 2, name: "Hydroponics", color: "#b4d1aa" },
  { x: DOORS[2], y: SOUTH_WALL + 2, name: "Engineering", color: "#c7bcdf" },
];

function insideHull(x: number, y: number) {
  const xInset = Math.min(x - HULL_LEFT, HULL_RIGHT - x);
  const yInset = Math.min(y - HULL_TOP, HULL_BOTTOM - y);
  return xInset >= 0 && yInset >= 0 && xInset + yInset >= 3;
}

function buildDeck() {
  const floor = Array.from({ length: ROWS }, () => Array<number>(COLUMNS).fill(-1));
  const solids = Array.from({ length: ROWS }, () => Array<number>(COLUMNS).fill(-1));

  for (let y = HULL_TOP; y <= HULL_BOTTOM; y++) {
    for (let x = HULL_LEFT; x <= HULL_RIGHT; x++) {
      if (!insideHull(x, y)) continue;
      const zone = x < PARTITIONS[0] ? 0 : x < PARTITIONS[1] ? 1 : 2;
      const hallway = y > NORTH_WALL && y < SOUTH_WALL;
      floor[y][x] = hallway ? Tile.Corridor : (y <= NORTH_WALL ? NORTH_FLOORS : SOUTH_FLOORS)[zone];

      const hullHorizontal = !insideHull(x, y - 1) || !insideHull(x, y + 1);
      const hullVertical = !insideHull(x - 1, y) || !insideHull(x + 1, y);
      const horizontal = hullHorizontal || y === NORTH_WALL || y === SOUTH_WALL;
      const vertical = hullVertical || (!hallway && PARTITIONS.includes(x));

      if (horizontal && vertical) {
        solids[y][x] = Tile.BulkheadJoint;
      } else if (horizontal) {
        if (hullHorizontal || !DOORS.some((door) => Math.abs(x - door) <= 1)) {
          solids[y][x] = Tile.BulkheadHorizontal;
        } else {
          floor[y][x] = Tile.DoorHorizontal;
        }
      } else if (vertical) {
        if (hullVertical || ![10, 11, 30, 31].includes(y)) {
          solids[y][x] = Tile.BulkheadVertical;
        } else {
          floor[y][x] = Tile.DoorVertical;
        }
      } else if (y === NORTH_WALL + 2 || y === SOUTH_WALL - 2) {
        floor[y][x] = y === NORTH_WALL + 2 ? Tile.LaneNorth : Tile.LaneSouth;
      }
    }
  }

  function stamp(tile: Tile, x: number, y: number, width: number, height = 1) {
    for (let row = y; row < y + height; row++) solids[row].fill(tile, x, x + width);
  }

  stamp(Tile.Window, 9, HULL_TOP, 9);
  stamp(Tile.Window, 24, HULL_TOP, 12);
  stamp(Tile.Window, 42, HULL_TOP, 8);
  stamp(Tile.Console, 9, 5, 3);
  stamp(Tile.Console, 16, 5, 2);
  stamp(Tile.Canister, 8, 12, 2, 2);
  stamp(Tile.Console, 25, 5, 9);
  stamp(Tile.Console, 27, 12, 5);
  stamp(Tile.MedPod, 44, 9, 3);
  stamp(Tile.MedPod, 44, 13, 3);
  stamp(Tile.Canister, 51, 10, 1, 3);
  stamp(Tile.Crate, 9, 29, 2, 2);
  stamp(Tile.Crate, 16, 32, 3, 2);
  stamp(Tile.Crate, 10, 34, 2);
  stamp(Tile.Planter, 24, 29, 3, 2);
  stamp(Tile.Planter, 32, 29, 3, 2);
  stamp(Tile.Planter, 27, 34, 5);
  stamp(Tile.Reactor, 45, 29, 3, 2);
  stamp(Tile.Reactor, 45, 33, 3);
  stamp(Tile.Console, 50, 33, 2);

  return { floor, solids };
}

function addDeckLabels(scene: Phaser.Scene) {
  for (const { x, y, name, color } of ROOMS) {
    const centerX = (x + 0.5) * TILE_SIZE;
    const topY = y * TILE_SIZE;
    scene.add.text(centerX, topY, name.toUpperCase(), {
      color,
      fontFamily: "monospace",
      fontSize: "16px",
      fontStyle: "bold",
    }).setOrigin(0.5, 0).setDepth(1);
    scene.add.rectangle(centerX, topY + 22, 24, 2, 0xc3d2d0, 0.44)
      .setOrigin(0.5, 0).setDepth(1);
  }

  scene.add.text(23 * TILE_SIZE, 21 * TILE_SIZE, "CENTRAL PASSAGE", {
    color: "#bbceca",
    fontFamily: "monospace",
    fontSize: "15px",
  }).setOrigin(0, 0.5).setAlpha(0.72);
}

export function createShipMap(scene: Phaser.Scene) {
  const { floor, solids } = buildDeck();
  createShipTiles(scene);
  const map = scene.make.tilemap({ data: floor, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
  const tiles = map.addTilesetImage(SHIP_TILESET, SHIP_TILESET, TILE_SIZE, TILE_SIZE, 0, 0, 0);
  if (!tiles) throw new Error("Could not attach the deck tileset.");

  map.createLayer(0, tiles);
  const walls = map.createBlankLayer("Walls", tiles);
  if (!walls) throw new Error("Could not create the deck wall layer.");
  walls.putTilesAt(solids, 0, 0, false).setCollisionByExclusion([-1]).setDepth(1);
  addDeckLabels(scene);

  return {
    map,
    walls,
    spawn: { x: 29.5 * TILE_SIZE, y: 20.5 * TILE_SIZE },
  };
}
