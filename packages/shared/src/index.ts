// Общие константы и типы для клиента и сервера.
// Фронтенд и бэкенд импортируют их отсюда, чтобы не писать строки вручную.

export const ROOM_NAME = "lobby";
export const MAX_PLAYERS = 5;
export const ROOM_CODE_LENGTH = 6;
export const USERNAME_MAX_LENGTH = 16;

// Сообщения, которые клиент отправляет серверу: room.send(Messages.SetReady, {...})
export const Messages = {
  SetReady: "setReady",
  StartGame: "startGame",
  Move: "move",
} as const;

// Коды ошибок, которые сервер возвращает при неудачном входе
export const ErrorCodes = {
  InvalidUsername: "INVALID_USERNAME",
  GameAlreadyStarted: "GAME_ALREADY_STARTED",
} as const;

export type LobbyStatus = "waiting" | "playing";

export interface LobbyPlayer {
  id: string;
  username: string;
  isHost: boolean;
  isReady: boolean;
}

export interface JoinOptions {
  username: string;
}

export interface SetReadyPayload {
  ready: boolean;
}

// ---------- Игровой мир (этап 2) ----------
// Карта корабля, скорость и столкновения лежат здесь, чтобы игра рисовала
// и сервер проверял стены по одной и той же карте.

// Карта перенесена без изменений из apps/client/src/game/shipMap.ts.
export const TILE_SIZE = 32;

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

export const COLUMNS = 60;
export const ROWS = 42;
export const HULL_LEFT = 5;
export const HULL_RIGHT = 54;
export const HULL_TOP = 4;
export const HULL_BOTTOM = 37;
export const NORTH_WALL = 17;
export const SOUTH_WALL = 24;
export const PARTITIONS = [21, 38];
export const DOORS = [13, 29, 46];
const NORTH_FLOORS = [Tile.Observation, Tile.Bridge, Tile.Medical];
const SOUTH_FLOORS = [Tile.Cargo, Tile.Hydroponics, Tile.Engineering];

function insideHull(x: number, y: number) {
  const xInset = Math.min(x - HULL_LEFT, HULL_RIGHT - x);
  const yInset = Math.min(y - HULL_TOP, HULL_BOTTOM - y);
  return xInset >= 0 && yInset >= 0 && xInset + yInset >= 3;
}

export function buildDeck() {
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

export interface Point { x: number; y: number; }

// Стартовые позиции в центральном коридоре, по одной на каждого из 5 игроков.
// Средняя совпадает со стартом одиночного режима (клетка 29.5, 20.5).
export const SPAWN_POINTS: Point[] = [26.5, 28, 29.5, 31, 32.5].map((col) => ({
  x: col * TILE_SIZE,
  y: 20.5 * TILE_SIZE,
}));

export const PLAYER_COLORS = ["#d33a3a", "#2f6fdf", "#2e9e44", "#e0c22e", "#8e44ad"];
export const PLAYER_SPEED = 185; // пикселей в секунду, как SPEED в createWalkGame.ts

// Хитбокс ног относительно позиции игрока (позиция = позиция спрайта), как в createWalkGame.ts:
// спрайт 64x64 с origin (0.5, 0.78), body.setSize(27, 17).setOffset(18.5, 43)
export const PLAYER_HITBOX = { left: -13.5, right: 13.5, top: -7, bottom: 10 };

export type Direction = "left" | "right";

export interface GamePlayer extends LobbyPlayer, Point {
  color: string;
  direction: Direction;
  isMoving: boolean;
}

// Что клиент отправляет в Messages.Move: куда нажаты клавиши, каждая ось от -1 до 1.
// Например { x: -1, y: 0 } идти влево, { x: 0, y: 0 } стоять.
export interface MoveInput { x: number; y: number; }

const DECK = buildDeck();
const EPS = 1e-6; // касание стены вплотную не считается столкновением

function isSolid(col: number, row: number): boolean {
  if (col < 0 || row < 0 || col >= COLUMNS || row >= ROWS) return true; // за краем карты тоже стена
  return DECK.solids[row][col] !== -1;
}

// Клетки-стены, которые задевает хитбокс игрока в точке (x, y)
function solidTilesUnder(x: number, y: number): Array<[number, number]> {
  const c0 = Math.floor((x + PLAYER_HITBOX.left + EPS) / TILE_SIZE);
  const c1 = Math.floor((x + PLAYER_HITBOX.right - EPS) / TILE_SIZE);
  const r0 = Math.floor((y + PLAYER_HITBOX.top + EPS) / TILE_SIZE);
  const r1 = Math.floor((y + PLAYER_HITBOX.bottom - EPS) / TILE_SIZE);
  const hits: Array<[number, number]> = [];
  for (let row = r0; row <= r1; row++) {
    for (let col = c0; col <= c1; col++) if (isSolid(col, row)) hits.push([col, row]);
  }
  return hits;
}

export function isBlocked(pos: Point): boolean {
  return solidTilesUnder(pos.x, pos.y).length > 0;
}

// Сдвигает позицию на (dx, dy) с учётом стен: упёрся в стену по оси, встал вплотную.
// Шаг за тик (до 18.5 px) меньше клетки (32 px), поэтому сквозь стену не проскочить.
export function moveWithCollisions(pos: Point, dx: number, dy: number): void {
  if (dx !== 0) {
    pos.x += dx;
    const cols = solidTilesUnder(pos.x, pos.y).map(([col]) => col);
    if (cols.length) {
      pos.x = dx > 0
        ? Math.min(...cols) * TILE_SIZE - PLAYER_HITBOX.right
        : (Math.max(...cols) + 1) * TILE_SIZE - PLAYER_HITBOX.left;
    }
  }
  if (dy !== 0) {
    pos.y += dy;
    const rows = solidTilesUnder(pos.x, pos.y).map(([, row]) => row);
    if (rows.length) {
      pos.y = dy > 0
        ? Math.min(...rows) * TILE_SIZE - PLAYER_HITBOX.bottom
        : (Math.max(...rows) + 1) * TILE_SIZE - PLAYER_HITBOX.top;
    }
  }
}
