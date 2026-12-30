# Kobul server

Passes messages between the players at a table, from Southeast Asia, so online matches feel quick. It runs on Cloudflare's free plan and stores nothing. Cards that only one player may see arrive encrypted.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/hhexaaa/Kobul/tree/main/server)

After it is running, put its address in `SERVER` at the top of `net.js`, starting with `wss://`. If you host the game somewhere else, add your site to `SITES` in `src/index.js`.

If the server is down or over its free daily limit, the game carries on over public message servers.
