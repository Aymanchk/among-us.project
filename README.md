# Narada

Install the npm workspaces with `npm ci` using Node.js 22.12 or later.

1. Start Colyseus with `npm run dev:server`.
2. In a second terminal, start Vite with `npm run dev:client` and open the URL it prints.
3. Create a lobby and share its code. Open another tab or browser to join it as a second player.

The client connects to port `2567` on the hostname serving the page by default. Set `VITE_COLYSEUS_URL` in `apps/client/.env` when using a different address, for example `VITE_COLYSEUS_URL=https://game.example.com`.

Run `npm run build:client` to typecheck and build the client. Run `npm run test:lobby` with the server running to check the room lifecycle. Use `SERVER_URL` for the test if the server is on a different address.

The preview uses `assets/characters/crew-suits.png`. Each row is a suit color with twelve 64 × 64 frames. Columns 1–4 contain Idle and columns 5–12 contain Walk. Keep this layout when replacing the placeholder art.
