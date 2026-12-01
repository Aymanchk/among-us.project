// Автоматическая проверка лобби: запусти сервер (npm run dev), потом npm run test:lobby
import { Client } from "@colyseus/sdk";
import { ROOM_NAME, MAX_PLAYERS, Messages } from "@among-us/shared";

const URL = process.env.SERVER_URL ?? "http://localhost:2567";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
function check(name: string, ok: boolean) {
  console.log(`${ok ? "OK  " : "FAIL"} ${name}`);
  if (!ok) failed++;
}
async function expectFail(name: string, fn: () => Promise<unknown>) {
  try { await fn(); check(name, false); }
  catch (e: any) { check(`${name} (ошибка: ${e.message})`, true); }
}

const players = Array.from({ length: MAX_PLAYERS + 1 }, () => new Client(URL));

// 1. Создание комнаты
const host = await players[0].create(ROOM_NAME, { username: "Host" });
await wait(200);
const code = host.state.roomCode;
check(`комната создана, код ${code}`, /^[A-Z2-9]{6}$/.test(code) && code === host.roomId);
check("создатель стал хостом", host.state.hostId === host.sessionId);

// 2. Ещё 4 игрока входят по коду
const rooms = [host];
for (let i = 1; i < MAX_PLAYERS; i++) {
  rooms.push(await players[i].joinById(code, { username: `Player${i + 1}` }));
}
await wait(200);
check(`все видят ${MAX_PLAYERS} игроков`, rooms.every((r) => r.state.players.size === MAX_PLAYERS));

// 3. Ошибки входа
await expectFail("6-й игрок не может войти", () => players[MAX_PLAYERS].joinById(code, { username: "Extra" }));
await expectFail("неверный код отклонён", () => new Client(URL).joinById("ZZZZZZ", { username: "X" }));
await expectFail("пустое имя отклонено", () => new Client(URL).create(ROOM_NAME, { username: "  " }));

// 4. Готовность
rooms[1].send(Messages.SetReady, { ready: true });
await wait(200);
check("isReady виден у хоста", host.state.players.get(rooms[1].sessionId)?.isReady === true);

// 5. Начать игру может только хост
rooms[1].send(Messages.StartGame);
await wait(200);
check("не-хост не может начать игру", host.state.status === "waiting");

// 6. Хост выходит, хост передаётся
await host.leave();
await wait(300);
const s = rooms[1].state;
check("после выхода хоста осталось 4", s.players.size === MAX_PLAYERS - 1);
check("назначен новый хост", s.hostId !== "" && s.hostId !== host.sessionId && s.players.get(s.hostId)?.isHost === true);

// 7. Две независимые комнаты
const other = await new Client(URL).create(ROOM_NAME, { username: "Other" });
await wait(200);
check("вторая комната имеет другой код", other.state.roomCode !== code && other.state.players.size === 1);

// 8. Новый хост начинает игру
const newHost = rooms.find((r) => r.sessionId === s.hostId)!;
newHost.send(Messages.StartGame);
await wait(200);
check("хост начал игру, status = playing", rooms[1].state.status === "playing");

for (const r of [...rooms.slice(1), other]) await r.leave();
console.log(failed ? `\n${failed} проверок не прошло` : "\nВсе проверки прошли");
process.exit(failed ? 1 : 0);
