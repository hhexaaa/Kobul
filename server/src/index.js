/* Kobul's own server (Cloudflare Workers + Durable Objects, free plan). Every table is one Room in Southeast Asia.
   It passes messages between the players, and for tables made with it, it also runs the match: it shuffles, deals, checks every
   move and tells each player only what that player may see. The lobby room only passes messages on. */
import { DurableObject } from 'cloudflare:workers';
import { Table } from './table.js';

const SITES = /^(https:\/\/hhexaaa\.github\.io|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;      // the only pages that may connect
const MAX_TEXT = 14000, MAX_LOBBY = 250, MAX_TABLE = 40, MAX_PER_SECOND = 40, SRV = '5e77e75e77e75e77';

export default {
  async fetch(req, env) {
    const url = new URL(req.url), room = url.pathname.match(/^\/r\/(lobby|[A-Za-z0-9-]{1,24})$/)?.[1], id = url.searchParams.get('id') || '';
    if (url.pathname === '/') return new Response('Kobul server is running.\n');
    if (!room || !/^[0-9a-f]{16}$/.test(id) || id === SRV) return new Response('Not found\n', { status: 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('This address is for the game.\n', { status: 426 });
    if (!SITES.test(req.headers.get('Origin') || '')) return new Response('Not allowed\n', { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(room), { locationHint: 'apac-se' }).fetch(req);
  }
};

export class Room extends DurableObject {
  #rate = new Map();
  constructor(ctx, env) {
    super(ctx, env);
    this.table = new Table({
      socks: () => ctx.getWebSockets().filter(s => s.readyState === 1), read: s => s.deserializeAttachment() || {}, write: (s, o) => s.serializeAttachment(o), SRV,
      save: o => ctx.storage.put('t', o, { allowUnconfirmed: true }).catch(e => console.warn('save', e?.message)), wipe: () => { ctx.storage.deleteAlarm(); ctx.storage.deleteAll(); }, wake: ms => ctx.storage.setAlarm(Date.now() + ms)
    });
    ctx.blockConcurrencyWhile(async () => this.table.load(await ctx.storage.get('t')));
  }
  async fetch(req) {
    const url = new URL(req.url), id = url.searchParams.get('id'), key = (url.searchParams.get('k') || '').slice(0, 64), lobby = url.pathname === '/r/lobby';
    for (const old of this.ctx.getWebSockets(id)) try { old.serializeAttachment({}); old.close(4001, 'replaced'); } catch {}                      // the same page connecting again
    if (this.ctx.getWebSockets().length >= (lobby ? MAX_LOBBY : MAX_TABLE)) return new Response('Full\n', { status: 503 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [id]); server.serializeAttachment({ id, key, lobby });                         // lets the room sleep between messages, which keeps it free
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > MAX_TEXT) return;
    const now = Date.now(), r = this.#rate.get(ws) || { at: now, n: 0 }; if (now - r.at > 1000) { r.at = now; r.n = 0; } this.#rate.set(ws, r); if (++r.n > MAX_PER_SECOND) return;
    const a = ws.deserializeAttachment() || {}; if (!a.id) return;
    if (!a.lobby) try { text = this.table.hear(ws, a, text) ?? text; } catch (e) { console.warn('table', e?.stack); }
    for (const s of this.ctx.getWebSockets()) try { s.send(s === ws ? a.id : a.id + text); } catch {}                   // the sender only gets its id back: proof that it is online
  }
  webSocketClose(ws) { this.#rate.delete(ws); try { ws.close(); } catch {} this.table.left(); }
  webSocketError(ws) { this.#rate.delete(ws); this.table.left(); }
  alarm() { this.table.alarm(); }
}
