# Learning game sources

These are the source folders for the games in `public/games/`. They are built with the game-studio kit
(the `game-studio.skill` file the owner has), which provides `core/kit.js`, the builder and the 30 robot players.

To change a game:
1. Set up the studio (`cp -r game-studio ~/game-studio && cd ~/game-studio && bash setup.sh`, must say STUDIO READY).
2. Copy `gate-glider`, `pair-lab` and `_shared` from here into `~/game-studio/games/`.
3. Edit, then `python3 core/make.py gate-glider`, look with `python3 core/shots.py gate-glider`,
   and run `python3 core/test30.py gate-glider` until it says `failed 0`.
4. Copy `~/game-studio/out/<game>.html` to `public/games/` and copy the changed sources back here.

How the hub uses them (`public/js/games.js`):
- The hub puts a topic pack on `window.__mcksGamePack` (and sessionStorage `mcks-game-pack`):
  `{ id, title, subject, items:[{q, o, a, why}], terms:[[word, meaning]] }`. See `_shared/pack.js`.
- `game.html#demo` plays itself with captions (the "how to play" film). `#play` starts at once (the hub has already explained).
- The games post `{type:'mcks-game', event:'ready'|'started'|'end'|'demo-done', ...}` to the hub.
- Light Work (physics topics PHY09, PHY10) comes from the studio as it is; the hub drives its robot for the demo and
  keeps the player's own saves safe around it.
