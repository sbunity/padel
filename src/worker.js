// Cloudflare: кожне лобі живе у своєму Durable Object. Сам сайт віддається з папки public.
import { DurableObject } from 'cloudflare:workers';
import roomModule from './room.js';
const { Room } = roomModule;
const FORGET = 60 * 60000, IDLE = 40 * 60000;

export default {
  async fetch(req, env) {
    const url = new URL(req.url); if (url.pathname !== '/ws') return env.ASSETS.fetch(req);
    const code = (url.searchParams.get('room') || '').toUpperCase();
    if (!/^[A-Z2-9]{5}$/.test(code)) return new Response('bad room', { status: 400 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req);
  },
};

export class Lobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.room = new Room({ send: (ws, m) => { try { ws.send(JSON.stringify(m)); } catch {} }, save: (d) => { this.ctx.storage.put('d', d); this.ctx.storage.setAlarm(Date.now() + FORGET); } });
    ctx.blockConcurrencyWhile(async () => { const d = await ctx.storage.get('d'); if (d) this.saved = d; });
  }
  async alarm() { if (this.room.live()) return this.ctx.storage.setAlarm(Date.now() + FORGET); await this.ctx.storage.deleteAll(); this.room.d = null; this.saved = null; }
  loop() { // поки хтось підключений; у матчі 30 разів на секунду, інакше рідко
    if (this.on) return; this.on = true;
    const run = () => { if (!this.room.live()) { this.on = false; this.room.last = 0; return; } try { this.room.tick(); } catch (e) { console.error(e && e.stack); }
      if (this.room.d && this.room.d.phase !== 'play' && Date.now() - this.room.seen > IDLE) { for (const ws of this.room.conn.values()) { try { ws.send('{"k":"bye","t":"Лобі закрито: довго нічого не відбувалося"}'); ws.close(1000); } catch {} } this.room.conn.clear(); }
      setTimeout(run, this.room.d && this.room.d.phase === 'play' ? 33 : 400); }; run();
  }
  async fetch(req) {
    const q = new URL(req.url).searchParams, fresh = q.get('new') === '1', [client, ws] = Object.values(new WebSocketPair()); ws.accept();
    const no = (t) => { ws.send(JSON.stringify({ k: 'no', t })); ws.close(1000); return new Response(null, { status: 101, webSocket: client }); };
    if (!this.room.d) { if (this.saved) { this.room.restore(this.saved); this.saved = null; } else if (fresh) this.room.create(q.get('duo') === '1'); else return no('Лобі не знайдено. Можливо, його вже закрито.'); } else if (fresh) return no('retry');
    let token = null, budget = 90, stamp = Date.now();
    ws.addEventListener('message', (e) => {
      const t = Date.now(); budget = Math.min(90, budget + (t - stamp) * 0.05); stamp = t; if (--budget < 0 || typeof e.data !== 'string' || e.data.length > 400) return; // не більше ~50 повідомлень на секунду
      let m; try { m = JSON.parse(e.data); } catch { return; } if (!m || typeof m !== 'object') return;
      if (m.k === 'ping') return ws.send(JSON.stringify({ k: 'pong', t: m.t, s: t }));
      if (m.k === 'join' && !token) { if (!/^[\w-]{16,40}$/.test(m.token || '')) return; const err = this.room.join(m.token, m.name, ws, m.side, m.rt, m.rk); if (err) { ws.send(JSON.stringify({ k: 'no', t: err })); return ws.close(1000); } token = m.token; return this.loop(); }
      if (!token) return; if (m.k === 'quit') { this.room.leave(token, ws, true); return ws.close(1000); }
      this.room.on(token, m);
    });
    const gone = () => token && this.room.leave(token, ws, false); ws.addEventListener('close', gone); ws.addEventListener('error', gone);
    return new Response(null, { status: 101, webSocket: client });
  }
}
