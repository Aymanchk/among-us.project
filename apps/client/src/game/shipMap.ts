import type Phaser from "phaser";
import { buildDeck, DOORS, NORTH_WALL, SOUTH_WALL, SPAWN_POINTS } from "@among-us/shared";
import { createShipTiles, SHIP_TILESET, TILE_SIZE } from "./shipTiles";

const ROOMS = [
  { x: DOORS[0], y: NORTH_WALL - 2, name: "Observation", color: "#a2c4d8" },
  { x: DOORS[1], y: NORTH_WALL - 2, name: "Bridge", color: "#a4d7cf" },
  { x: DOORS[2], y: NORTH_WALL - 2, name: "Medical", color: "#b5cbd9" },
  { x: DOORS[0], y: SOUTH_WALL + 2, name: "Cargo", color: "#d0b596" },
  { x: DOORS[1], y: SOUTH_WALL + 2, name: "Hydroponics", color: "#b4d1aa" },
  { x: DOORS[2], y: SOUTH_WALL + 2, name: "Engineering", color: "#c7bcdf" },
];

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
  if (!scene.textures.exists(SHIP_TILESET)) createShipTiles(scene);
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
    spawn: SPAWN_POINTS[2],
  };
}
