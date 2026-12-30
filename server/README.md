# Kobul server

Passes messages between the players at a table, from Southeast Asia, so online matches feel quick. It runs on Cloudflare's free plan and stores nothing. Cards that only one player may see arrive encrypted.

The settings are in `wrangler.jsonc` in the main folder. Cloudflare is linked to this repository, so every push updates the server. To run your own copy, fork the repository, import it in Cloudflare under Workers, keep the default settings, then put your address in `SERVER` at the top of `net.js` and your site in `SITES` in `src/index.js`.

If the server is down or over its free daily limit, the game carries on over public message servers.
