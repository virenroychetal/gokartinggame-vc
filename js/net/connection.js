// GoKarto: Multiplayer connections (direct and through Supabase)
// ---------- multiplayer: players connect directly to the host's device; the host runs the computer drivers ----------
const MPV = 5,
  MP_ID = 'gokarto-v1-';
const mp = {
  on: false,
  host: false,
  id: 0,
  peer: null,
  conns: new Map(),
  link: null,
  players: [],
  live: false,
  keep: false,
  phase: 'off',
  saved: null,
  sendAt: 0,
  ready: new Set(),
  grid: null,
  busy: false,
  note: ''
};
const mpEl = () => $('mp');
const mpClean = (s, n) =>
  String(s ?? '')
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, n);
const mpNum = v => Math.max(1, Math.min(99, Math.round(+v) || 7));
const mpTeam = v => Math.max(0, Math.min(9, Math.round(+v) || 0));
const mpCode = () =>
  Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[(Math.random() * 31) | 0]).join('');
const mpLink = () => location.origin + location.pathname + '?room=' + mp.code;
const mpOptions = () => Object.assign({ debug: 0 }, window.GK_PEER || {});
const mpP = id => mp.players.findIndex(p => p.id === id) + 1;
// positions are only worth sending while they are fresh: skip them if the line is already backed up
function mpSend(c, m) {
  try {
    if (!c || !c.open) return;
    if (
      (m.t === 'snap' || m.t === 'state') &&
      (c.relay ? c.queued() : c.dataChannel ? c.dataChannel.bufferedAmount : 0) > 6000
    )
      return;
    c.send(m);
  } catch (e) {}
}
const mpNow = () => performance.now() + (mp.host ? 0 : mp.offset || 0);
// ask the host what time it is; the quickest answer gives the best estimate
function mpPing() {
  if (!mp.host && mp.link) mpSend(mp.link, { t: 'ping', c: performance.now(), ms: mp.rtt, fps: mp.fps });
}
function mpPong(m) {
  const now = performance.now(),
    rtt = now - m.c;
  if (!(rtt >= 0 && rtt < 20000)) return;
  mp.samples.push([rtt, m.h + rtt / 2 - now]);
  if (mp.samples.length > 12) mp.samples.shift();
  mp.offset = mp.samples.reduce((a, b) => (b[0] < a[0] ? b : a))[1];
  mp.rtt = Math.round(mp.rtt == null ? rtt : mp.rtt * 0.7 + rtt * 0.3);
}
const mpAll = (m, except) => {
  for (const [id, c] of mp.conns) if (id !== except) mpSend(c, m);
};
function mpShow(html) {
  const e = mpEl();
  e.innerHTML = `<div class="mpp" role="dialog" aria-label="Play with friends">${html}</div>`;
  e.className = 'on';
}
const mpHide = () => {
  mpEl().className = '';
  mpEl().innerHTML = '';
};
function mpMe() {
  cfg.name = mpClean($('mpname') ? $('mpname').value : cfg.name, 12) || 'Player';
  const words = cfg.name.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  cfg.code = (cfg.code && cfg.code !== 'YOU' ? cfg.code : words.slice(0, 3)) || 'YOU';
  try {
    localStorage.gk = JSON.stringify(cfg);
  } catch (e) {}
  return { name: cfg.name, num: cfg.num, team: cfg.team };
}
function mpError(text) {
  mp.busy = false;
  mpLeave(true);
  mpStart(text);
}
// first screen: make a room, or join one
function mpStart(message, code) {
  mp.phase = 'start';
  const room = code || mpClean(new URLSearchParams(location.search).get('room'), 5).toUpperCase();
  mpShow(`<header><h2>Play with friends</h2><button type="button" class="x" id="mpx" aria-label="Close">&times;</button></header>
<p class="sub">Up to 20 players. Computer drivers fill any empty places.</p>
<label class="f">Your name<input id="mpname" maxlength="12" autocomplete="off"></label>
<div class="two"><div class="card"><h3>Start a room</h3><p>You pick the circuit and start the race.</p><button type="button" class="go" id="mpmake">Create room</button></div>
<div class="card"><h3>Join a room</h3><input id="mpcode" maxlength="5" placeholder="CODE" autocomplete="off" autocapitalize="characters"><button type="button" class="go" id="mpjoin">Join</button></div></div>
<p class="msg" role="status">${message ? esc(message) : ''}</p>`);
  $('mpname').value = cfg.name === 'Player' ? '' : cfg.name;
  $('mpcode').value = room;
  $('mpx').onclick = () => {
    mpHide();
    mp.phase = 'off';
  };
  $('mpmake').onclick = () => mpCreate();
  $('mpjoin').onclick = () => mpJoin($('mpcode').value);
}
function mpWait(text) {
  mpShow(
    `<header><h2>Play with friends</h2></header><p class="sub">${text}</p><div class="spin"></div><button type="button" class="ghost" id="mpx">Cancel</button>`
  );
  $('mpx').onclick = () => {
    mpLeave(true);
    mpStart();
  };
}
function mpBegin(host) {
  mp.backup = 'connecting…';
  mp.rtt = null;
  mp.offset = 0;
  mp.samples = [];
  clearTimeout(mp.goTimer);
  mp.token = {};
  mp.socks = new Set();
  mp.saved = { track: cfg.track, time: cfg.time, road: cfg.road, laps: cfg.laps, ai: cfg.ai };
  mp.on = true;
  mp.host = host;
  mp.conns = new Map();
  mp.players = [];
  mp.live = false;
  mp.ready = new Set();
  mp.busy = true;
}
// ----- the backup route: when two devices cannot link directly, the data goes through a free public relay -----
// (the relay is the owner's Supabase project, Realtime broadcast. The publishable key is made to be public; never put a secret key here.)
const mpSupabase = () =>
  window.GK_SUPABASE || {
    url: 'wss://eiyxdpeaamuefuujbabc.supabase.co/realtime/v1/websocket',
    key: 'sb_publishable_9dVcgtJVKc69FKXC66dd7g_Mhy-JwYe'
  };
const mpTopic = () => 'gokarto:' + mp.code;
// one socket carries several channels: join one, send to it, hear the others on it
function mpSocket() {
  const conf = mpSupabase(),
    link = { error: '', ended: false, onclose() {} },
    channels = new Map();
  let ws,
    seq = 0,
    beat = 0;
  const raw = o => {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(o));
  };
  const push = (name, ch, event, payload) =>
    raw({ topic: 'realtime:' + name, event, payload, ref: String(++seq), join_ref: ch.ref });
  const enter = (name, ch) => {
    ch.ref = String(seq + 1);
    push(name, ch, 'phx_join', {
      config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false }
    });
  };
  const down = why => {
    if (link.ended) return;
    link.ended = true;
    link.error = link.error || why;
    clearInterval(beat);
    clearTimeout(limit);
    try {
      ws.close();
    } catch (e) {}
    link.onclose();
  };
  const limit = setTimeout(() => down('no reply'), 8000);
  link.join = (name, onmsg, onjoin) => {
    if (channels.has(name)) return;
    const ch = { onmsg, onjoin, joined: false, queue: [], ref: '' };
    channels.set(name, ch);
    if (ws && ws.readyState === 1) enter(name, ch);
  };
  link.pub = (name, data) => {
    const ch = channels.get(name);
    if (!ch) return;
    if (!ch.joined) {
      if (ch.queue.length < 20) ch.queue.push(data);
      return;
    }
    push(name, ch, 'broadcast', { type: 'broadcast', event: 'm', payload: data });
  };
  link.leave = name => {
    const ch = channels.get(name);
    if (!ch) return;
    channels.delete(name);
    push(name, ch, 'phx_leave', {});
  };
  link.queued = () => (ws ? ws.bufferedAmount : 0);
  link.end = () => {
    link.onclose = () => {};
    down('closed');
  };
  try {
    ws = new WebSocket(conf.url + '?apikey=' + encodeURIComponent(conf.key) + '&vsn=1.0.0');
  } catch (e) {
    setTimeout(() => down('blocked'), 0);
    return link;
  }
  ws.onopen = () => {
    clearTimeout(limit);
    beat = setInterval(
      () => raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++seq) }),
      20000
    );
    for (const [name, ch] of channels) enter(name, ch);
  };
  ws.onmessage = e => {
    let m;
    try {
      m = JSON.parse(e.data);
    } catch (err) {
      return;
    }
    if (!m || typeof m.topic !== 'string') return;
    const name = m.topic.slice(9),
      ch = channels.get(name);
    if (!ch) return;
    const p = m.payload || {};
    if (m.event === 'phx_reply' && !ch.joined && m.ref === ch.ref) {
      if (p.status !== 'ok') {
        down(mpClean((p.response && p.response.reason) || 'refused', 60));
        return;
      }
      ch.joined = true;
      for (const d of ch.queue.splice(0)) link.pub(name, d);
      ch.onjoin && ch.onjoin();
    } else if (m.event === 'broadcast') {
      if (p.payload && typeof p.payload === 'object') ch.onmsg(p.payload);
    } else if ((m.event === 'phx_error' || m.event === 'phx_close') && ch.joined) down('channel closed');
  };
  ws.onclose = () => down('unreachable');
  ws.onerror = () => down('unreachable');
  return link;
}
// a relayed player looks the same to the rest of the game as a directly connected one
function mpRelayConn(send, bye, queued) {
  const on = {},
    c = {
      bye,
      queued: queued || (() => 0),
      open: true,
      relay: true,
      seen: Date.now(),
      on: (e, f) => {
        (on[e] = on[e] || []).push(f);
      },
      emit: (e, v) => (on[e] || []).forEach(f => f(v)),
      send: m => {
        if (c.open) send(m);
      },
      close: () => {
        if (!c.open) return;
        bye();
        c.drop();
      },
      drop: () => {
        if (!c.open) return;
        c.open = false;
        c.emit('close');
      }
    };
  return c;
}
function mpBackup(text) {
  mp.backup = text;
  if (mp.host && mp.phase === 'lobby') mpLobby();
}
// the host waits in a lobby channel; each friend then gets a channel of their own
function mpRelayHost(token, ready) {
  if (mp.token !== token) return;
  const lobby = mpTopic() + ':lobby',
    conns = new Map(),
    sock = mpSocket();
  mp.socks.add(sock);
  sock.join(
    lobby,
    d => {
      const id = mpClean(d.c, 12);
      if (!id || mp.token !== token || conns.has(id) || conns.size >= 19 || !d.m || d.m.t !== 'hello') return;
      const room = mpTopic() + ':g:' + id,
        forget = () => {
          conns.delete(id);
          sock.leave(room);
        };
      const c = mpRelayConn(
        m => sock.pub(room, { m }),
        () => {
          sock.pub(room, { bye: 1 });
          forget();
        },
        sock.queued
      );
      conns.set(id, c);
      mpAccept(c);
      sock.join(
        room,
        e => {
          if (e.bye) {
            forget();
            c.drop();
          } else if (e.m && c.open) c.emit('data', e.m);
        },
        () => {
          if (c.open) c.emit('data', d.m);
        }
      );
    },
    () => {
      mpBackup('ready');
      ready();
    }
  );
  sock.onclose = () => {
    mp.socks.delete(sock);
    for (const c of conns.values()) c.drop();
    conns.clear();
    if (mp.token === token) {
      mpBackup('not available (' + sock.error + ')');
      setTimeout(() => mpRelayHost(token, ready), 8000);
    }
  };
}
function mpCreate() {
  if (mp.busy) return;
  const me_ = mpMe();
  mpBegin(true);
  mp.code = mpCode();
  mp.id = 1;
  mpWait('Creating your room&hellip;');
  const token = mp.token,
    timer = setTimeout(() => {
      if (mp.token === token && !mp.players.length)
        mpError(
          'Could not reach the connection service. Check your internet. It does not work inside an app preview: open the game from its website.'
        );
    }, 12000);
  const ready = () => {
    if (mp.token !== token || mp.players.length) return;
    clearTimeout(timer);
    mp.busy = false;
    mp.players = [{ id: 1, ...me_ }];
    mp.next = 2;
    mpLobby();
  };
  // the direct route
  if (window.Peer) {
    const peer = (mp.peer = new Peer(MP_ID + mp.code, mpOptions()));
    peer.on('open', ready);
    peer.on('connection', c => mpAccept(c));
    peer.on('disconnected', () => {
      if (mp.peer === peer && !peer.destroyed)
        try {
          peer.reconnect();
        } catch (e) {}
    });
    peer.on('error', () => {});
  }
  // the backup route; give the direct one a moment to be first
  mpRelayHost(token, () => setTimeout(ready, window.Peer ? 1500 : 0));
}
function mpJoin(text) {
  if (mp.busy) return;
  const code = mpClean(text, 5).toUpperCase(),
    me_ = mpMe();
  if (code.length < 5) {
    mpStart('Enter the 5-character room code.', code);
    return;
  }
  mpBegin(false);
  mp.code = code;
  mpWait('Joining room ' + esc(code) + '&hellip;');
  const token = mp.token,
    hello = { t: 'hello', v: MPV, ...me_ };
  let direct = 'not available',
    reached = false,
    fallen = false,
    timer = 0;
  const live = () => mp.token === token;
  const attach = c => {
    mp.link = c;
    c.on('data', m => {
      c.seen = Date.now();
      if (live() && mp.link === c) mpFromHost(m);
    });
    c.on('close', () => {
      if (live() && mp.link === c) mpError('The host has left the room.');
    });
  };
  // the backup route
  const relay = () => {
    if (!live() || mp.players.length) return;
    mpWait('Trying the backup route&hellip;');
    const lobby = mpTopic() + ':lobby',
      cid = mpCode() + mpCode(),
      room = mpTopic() + ':g:' + cid,
      sock = mpSocket();
    let c = null,
      joined = 0,
      again = 0;
    mp.socks.add(sock);
    const fail = why => {
      if (!live()) return;
      clearTimeout(wait);
      clearTimeout(again);
      mpError(
        reached
          ? 'Could not find room ' +
              code +
              '. Check the code, and that the host has the game open and has refreshed it. (direct: ' +
              direct +
              ', backup: no answer)'
          : 'Could not connect. Try another network or a phone hotspot. (direct: ' +
              direct +
              ', backup: ' +
              why +
              ')'
      );
    };
    const wait = setTimeout(() => fail('no reply'), 12000);
    const say = () => {
      if (++joined < 2) return;
      reached = true;
      const hi = () => sock.pub(lobby, { c: cid, m: hello });
      hi();
      again = setTimeout(() => {
        if (!c && live()) hi();
      }, 3500);
    };
    sock.join(
      room,
      d => {
        if (!live()) return;
        if (d.bye) {
          if (c) c.drop();
          return;
        }
        if (!d.m) return;
        if (!c) {
          if (d.m.t !== 'you' && d.m.t !== 'no') return;
          clearTimeout(wait);
          clearTimeout(again);
          sock.leave(lobby);
          c = mpRelayConn(
            m => sock.pub(room, { c: cid, m }),
            () => sock.pub(room, { c: cid, bye: 1 }),
            sock.queued
          );
          attach(c);
        }
        c.seen = Date.now();
        c.emit('data', d.m);
      },
      say
    );
    sock.join(lobby, () => {}, say);
    sock.onclose = () => {
      mp.socks.delete(sock);
      if (c) c.drop();
      else fail(sock.error);
    };
  };
  const fall = why => {
    if (!live() || fallen || mp.link) return;
    fallen = true;
    direct = why;
    clearTimeout(timer);
    if (mp.peer) {
      const p = mp.peer;
      mp.peer = null;
      try {
        p.destroy();
      } catch (e) {}
    }
    relay();
  };
  // the direct route first: it is the quickest when it works
  if (!window.Peer) {
    fall('not available');
    return;
  }
  const peer = (mp.peer = new Peer(mpOptions()));
  timer = setTimeout(() => fall('blocked'), 7000);
  peer.on('open', () => {
    if (!live() || fallen) return;
    const c = peer.connect(MP_ID + code, { reliable: true, serialization: 'json' });
    c.on('open', () => {
      if (!live() || fallen) return;
      clearTimeout(timer);
      attach(c);
      mpSend(c, hello);
      setTimeout(() => {
        if (live() && mp.link === c && !mp.players.length) {
          mp.link = null;
          fallen = false;
          fall('silent');
        }
      }, 6000);
    });
  });
  peer.on('error', e => fall(e.type === 'peer-unavailable' ? 'room not found' : 'no service'));
}
// ----- host side -----
function mpSeat(team) {
  const full = t => mp.players.filter(p => p.team === t).length >= 2;
  if (!full(team)) return team;
  for (let t = 0; t < 10; t++) if (!full(t)) return t;
  return -1;
}
function mpAccept(c) {
  let id = 0;
  c.on('data', m => {
    c.seen = Date.now();
    if (!m || typeof m !== 'object') return;
    if (!id) {
      if (m.t !== 'hello') return;
      const refuse = why => {
        mpSend(c, { t: 'no', why });
        setTimeout(() => c.close(), 400);
      };
      if (m.v !== MPV) return refuse('Your copy of the game is a different version. Refresh the page.');
      if (mp.phase !== 'lobby')
        return refuse('That race has already started. Ask your host to return to the lobby.');
      const team = mpSeat(mpTeam(m.team));
      if (team < 0 || mp.players.length >= 20) return refuse('The room is full.');
      id = mp.next++;
      mp.conns.set(id, c);
      mp.players.push({ id, name: mpClean(m.name, 12) || 'Player', num: mpNum(m.num), team });
      mpSend(c, { t: 'you', id });
      mpShare();
      return;
    }
    if (m.t === 'ping') {
      mpSend(c, { t: 'pong', c: m.c, h: performance.now() });
      const p = mp.players.find(p => p.id === id);
      if (p) {
        const first = p.ms == null;
        p.ms = Math.max(0, Math.min(9999, m.ms | 0)) || null;
        p.fps = m.fps | 0;
        p.relay = !!c.relay;
        if (first && p.ms && mp.phase === 'lobby') mpShare();
      }
      return;
    }
    if (m.t === 'team' && mp.phase === 'lobby') {
      const p = mp.players.find(p => p.id === id),
        team = mpTeam(m.team);
      if (p && mp.players.filter(q => q !== p && q.team === team).length < 2) p.team = team;
      mpShare();
    } else if (m.t === 'ready') {
      mp.ready.add(id);
      mpReadyState();
    } else if (m.t === 'state' && mp.live) {
      const k = karts.find(k => k.pid === id);
      if (k) mpTake(k, m.s);
    }
  });
  const gone = (c.gone = () => {
    if (!id || mp.conns.get(id) !== c) return;
    mp.conns.delete(id);
    const p = mp.players.find(p => p.id === id);
    mp.players = mp.players.filter(p => p.id !== id);
    mp.ready.delete(id);
    mpAll({ t: 'gone', id });
    const k = karts.find(k => k.pid === id);
    if (k) mpHandOver(k);
    if (mp.grid) for (const d of mp.grid) if (d.pid === id) d.pid = 0;
    if (p) mpToast(p.name + ' left. A computer driver has taken over.');
    mpShare();
    if (mp.phase === 'grid') mpReadyState();
  });
  c.on('close', gone);
  c.on('error', gone);
}
// a player who drops out is replaced where they were by a computer driver
function mpHandOver(k) {
  k.pid = 0;
  k.skill = level().pace;
  if (k.tag) {
    k.m.remove(k.tag);
    k.tag = null;
  }
  if (!mp.host) return;
  k.net = null;
  k.lane = k.off;
}
