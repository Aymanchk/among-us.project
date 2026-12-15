// Проверка игрового мира: запусти сервер (npm run dev:server), потом npm run test:game
import { Client } from "@colyseus/sdk";
import {
  ROOM_NAME, Messages, SPAWN_POINTS, PLAYER_SPEED, PLAYER_HITBOX, PLAYER_COLORS, TILE_SIZE,
} from "@among-us/shared";

const URL = process.env.SERVER_URL ?? "http://localhost:2567";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
function check(name: string, ok: boolean) {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}`);
  if (!ok) failed++;
}

const host = await new Client(URL).create(ROOM_NAME, { username: "Red" });
const p2 = await new Client(URL).joinById(host.roomId, { username: "Blue" });
const p3 = await new Client(URL).joinById(host.roomId, { username: "Green" });
const all = [host, p2, p3];
await wait(200);
// Позиция игрока глазами хоста
const pos = (r: typeof host) => {
  const p = host.state.players.get(r.sessionId)!;
  return { x: p.x, y: p.y, isMoving: p.isMoving, direction: p.direction };
};

// 1. Цвета
const colors = all.map((r) => host.state.players.get(r.sessionId)!.color);
check("у всех игроков разные цвета", new Set(colors).size === 3 && colors.every((c) => PLAYER_COLORS.includes(c)));

// 2. До старта двигаться нельзя
p2.send(Messages.Move, { x: 1, y: 0 });
await wait(300);
check("до старта игры движение не работает", pos(p2).x === 0 && pos(p2).y === 0);

// 3. Старт только по команде хоста
p2.send(Messages.StartGame);
await wait(200);
check("не-хост не может начать игру", host.state.status === "waiting");
host.send(Messages.StartGame);
await wait(300);
check("хост начал игру", host.state.status === "playing");
check(
  "каждый игрок стоит на своей стартовой точке",
  all.every((r, i) => pos(r).x === SPAWN_POINTS[i].x && pos(r).y === SPAWN_POINTS[i].y),
);

// 4. Карта как в игре: Green стоит напротив двери в Bridge, идёт вверх,
// проходит дверь и упирается в пульт (клетки 27..31 в ряду 12)
const consoleStop = 13 * TILE_SIZE - PLAYER_HITBOX.top;
p3.send(Messages.Move, { x: 0, y: -1 });
await wait(1600);
p3.send(Messages.Move, { x: 0, y: 0 });
await wait(200);
check(
  `Green прошёл дверь в Bridge и упёрся в пульт: y = ${pos(p3).y}, ожидалось ${consoleStop}`,
  pos(p3).y === consoleStop && pos(p3).x === SPAWN_POINTS[2].x,
);

// 5. Трое двигаются одновременно в разные стороны
const start = all.map(pos);
let t0 = Date.now();
host.send(Messages.Move, { x: -1, y: 0 }); // влево по коридору
p2.send(Messages.Move, { x: 0, y: 1 });    // вниз
p3.send(Messages.Move, { x: 1, y: 0 });    // вправо по комнате Bridge
await wait(500);
check("во время движения isMoving = true у всех троих", all.every((r) => pos(r).isMoving));
check("направление: Red смотрит влево, Green вправо", pos(host).direction === "left" && pos(p3).direction === "right");
for (const r of all) r.send(Messages.Move, { x: 0, y: 0 });
let seconds = (Date.now() - t0) / 1000;
await wait(300);
const [h, b, g] = all.map(pos);
const maxStep = PLAYER_SPEED * (seconds + 0.1);
check(`Red ушёл влево на ${(start[0].x - h.x).toFixed(0)}px`, h.y === start[0].y && start[0].x - h.x > 60 && start[0].x - h.x <= maxStep);
check(`Blue ушёл вниз на ${(b.y - start[1].y).toFixed(0)}px`, b.x === start[1].x && b.y - start[1].y > 60 && b.y - start[1].y <= maxStep);
check(`Green ушёл вправо на ${(g.x - start[2].x).toFixed(0)}px`, g.y === start[2].y && g.x - start[2].x > 60 && g.x - start[2].x <= maxStep);
check("после остановки isMoving = false у всех", all.every((r) => !pos(r).isMoving));
check(
  "все клиенты видят одинаковые координаты",
  all.every((viewer) => all.every((r) => {
    const a = viewer.state.players.get(r.sessionId)!;
    const hp = host.state.players.get(r.sessionId)!;
    return a.x === hp.x && a.y === hp.y;
  })),
);

// 6. Скорость не обмануть: огромный вектор и поток из 50 сообщений
const b0 = pos(p2);
t0 = Date.now();
for (let i = 0; i < 50; i++) p2.send(Messages.Move, { x: 1000, y: 0 });
await wait(500);
p2.send(Messages.Move, { x: 0, y: 0 });
seconds = (Date.now() - t0) / 1000;
await wait(300);
const moved = pos(p2).x - b0.x;
check(
  `чит на скорость не работает: за ${seconds.toFixed(2)}с прошёл ${moved.toFixed(0)}px, максимум ${(PLAYER_SPEED * (seconds + 0.1)).toFixed(0)}px`,
  moved > 60 && moved <= PLAYER_SPEED * (seconds + 0.1),
);

// 7. Мусорные команды игнорируются
const g0 = pos(p3);
p3.send(Messages.Move, { x: "abc", y: null });
p3.send(Messages.Move, null);
p3.send(Messages.Move, { x: NaN, y: 1 });
await wait(300);
check("мусорные команды не двигают игрока и не ломают сервер", pos(p3).x === g0.x && pos(p3).y === g0.y && Number.isFinite(pos(p3).x));

// 8. Стена коридора: Red идёт вверх, двери над ним нет (стена в ряду 17)
const wallStop = 18 * TILE_SIZE - PLAYER_HITBOX.top;
host.send(Messages.Move, { x: 0, y: -1 });
await wait(800);
check(`Red упёрся в стену коридора: y = ${pos(host).y}, ожидалось ${wallStop}`, pos(host).y === wallStop);

// 9. Край корабля: Red идёт влево по коридору до обшивки (колонка 5)
const hullStop = 6 * TILE_SIZE - PLAYER_HITBOX.left;
host.send(Messages.Move, { x: -1, y: 0 });
await wait(3600);
host.send(Messages.Move, { x: 0, y: 0 });
await wait(200);
check(`Red упёрся в обшивку корабля: x = ${pos(host).x}, ожидалось ${hullStop}`, pos(host).x === hullStop);

// 10. Отключившийся игрок исчезает из мира у всех
await p3.leave();
await wait(300);
check(
  "Green вышел и пропал у остальных",
  !host.state.players.has(p3.sessionId) && !p2.state.players.has(p3.sessionId) && host.state.players.size === 2,
);

await host.leave();
await p2.leave();
console.log(failed ? `\n${failed} проверок не прошло` : "\nВсе проверки прошли");
process.exit(failed ? 1 : 0);
