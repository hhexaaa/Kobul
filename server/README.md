# Kobul server

Runs online matches from Southeast Asia on Cloudflare's free plan. It shuffles, deals, checks every move, and tells each player only what that player may see. The rules are in `engine.js`, the same file the website uses.

- `src/index.js` lets pages connect and passes messages on.
- `src/table.js` runs one match.

A match is saved while it is played, so it survives a server restart, and is erased when everyone has left. The clock runs only during a round with someone at the table, so forgotten tabs cost nothing.

The settings are in `wrangler.jsonc` in the main folder. Cloudflare is linked to this repository, so every push updates the server. To run your own copy, fork the repository, import it in Cloudflare under Workers, keep the default settings, then put your address in `SERVER` at the top of `net.js` and your site in `SITES` in `src/index.js`.

If the server can't be reached or is over its free daily limit, new tables are run by the browser of the player who makes them.
