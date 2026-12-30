/* Kobul's own message server (Cloudflare Workers + Durable Objects, free plan).
   Every table is one Room in Southeast Asia. It passes each player's messages to the others at that table and stores nothing.
   Cards that only one player may see arrive already encrypted, so the server cannot read them either. */
import { DurableObject } from 'cloudflare:workers';

const SITES = /^(https:\/\/hhexaaa\.github\.io|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;      // the only pages that may connect
const MAX_TEXT = 14000, MAX_LOBBY = 250, MAX_TABLE = 40, MAX_PER_SECOND = 40;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), room = url.pathname.match(/^\/r\/(lobby|[A-Za-z0-9-]{1,24})$/)?.[1], id = url.searchParams.get('id') || '';
    if (url.pathname === '/') return new Response('Kobul server is running.\n');
    if (!room || !/^[0-9a-f]{16}$/.test(id)) return new Response('Not found\n', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('This address is for the game.\n', { status: 426 });
    if (!SITES.test(req.headers.get('Origin') || '')) return new Response('Not allowed\n', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(room), { locationHint: 'apac-se' }).fetch(req);
  }
};

export class Room extends DurableObject {
  #rate = new Map();
  async fetch(req) {
    const url = new URL(req.url), id = url.searchParams.get('id'), all = this.ctx.getWebSockets(); 
    for (const old of this.ctx.getWebSockets(id)) try { old.close(4001, 'replaced'); } catch {}                      // the same page connecting again
    if (all.length >= (url.pathname === '/r/lobby' ? MAX_LOBBY : MAX_TABLE)) return new Response('Full\n', { status: 503 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [id]);                                                                       // lets the room sleep between messages, which keeps it free
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > MAX_TEXT) return;
    const now = Date.now(), r = this.#rate.get(ws) || { at: now, n: 0 }; if (now - r.at > 1000) { r.at = now; r.n = 0; } this.#rate.set(ws, r); if (++r.n > MAX_PER_SECOND) return;
    const [id] = this.ctx.getTags(ws);
    for (const s of this.ctx.getWebSockets()) try { s.send(s === ws ? id : id + text); } catch {}                   // the sender only gets its id back: proof that it is online
  }
  webSocketClose(ws) { this.#rate.delete(ws); try { ws.close(); } catch {} }
  webSocketError(ws) { this.#rate.delete(ws); }
}
