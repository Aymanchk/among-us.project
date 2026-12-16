# Narada

Install the npm workspaces with `npm ci` using Node.js 22.12 or later. Start Vite with `npm run dev:client` and open the URL it prints.

Choose **Singleplayer / Walk Mode** to explore the ship with WASD or the arrow keys. Walk Mode only needs the Vite server. For multiplayer, start Colyseus with `npm run dev:server` in a separate terminal. Create a lobby in one browser window and use its code to join from a second window. In the host window, choose **Start Game** once everyone has joined. Move in each window to see the other player update on the shared deck. Choose **Leave Game** in either window to verify that the other window removes that player.

The client connects to port `2567` on the hostname serving the page by default. Set `VITE_COLYSEUS_URL` in `apps/client/.env` when using a different address, for example `VITE_COLYSEUS_URL=https://game.example.com`.

Run `npm run build` to typecheck and build the client. With the server running, use `npm run test:lobby` for the room lifecycle and `npm run test:game` for server movement. Set `SERVER_URL` if the server is on a different address.

Both Phaser scenes use `assets/characters/crew-suits.png`. Each row is a suit color with twelve 64 × 64 frames. Columns 1–4 contain Idle and columns 5–12 contain Walk. Keep this layout when replacing the placeholder art.

`apps/client/src/game/shipMap.ts` builds the deck and returns its map, collidable wall layer, and spawn point. To swap in a Tiled map, load the JSON and tileset in the scene preload, create the ground and wall layers from the JSON, and return the map, wall layer, and spawn coordinates through the same interface. Keep decorative tiles off the collidable wall layer.
