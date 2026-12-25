// GoKarto: Starts the game
if (typeof location !== 'undefined')
  setInterval(() => {
    const e = $('mpnet');
    if (!e) return;
    if (!mp.on || !mp.live || state === 'menu') {
      e.className = '';
      return;
    }
    const line = mp.host ? Math.max(0, ...mp.players.map(p => p.ms || 0)) : mp.rtt || 0,
      relay = mp.host ? [...mp.conns.values()].some(c => c.relay) : mp.link && mp.link.relay;
    e.textContent = `${relay ? 'Backup route' : 'Direct'} · ${line} ms · ${mp.fps || '–'} fps`;
    e.className = line > 350 || (mp.fps && mp.fps < 25) ? 'on poor' : 'on';
  }, 500);
// a connection that has gone silent is closed on either side
if (typeof location !== 'undefined')
  setInterval(() => {
    if (!mp.on) return;
    const now = Date.now(),
      silent = c => c.seen && now - c.seen > 15000;
    if (mp.host) {
      for (const c of [...mp.conns.values()]) {
        if (silent(c)) {
          c.gone();
          try {
            c.close();
          } catch (e) {}
        } else mpSend(c, { t: 'ping' });
      }
    } else if (mp.link && mp.players.length) {
      if (silent(mp.link)) mpError('Lost the connection to the host.');
      else mpPing();
    }
  }, 2000);
// a hidden tab stops drawing, so a background timer keeps the race moving for the others
(() => {
  try {
    const w = new Worker(
      URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' }))
    );
    let at = performance.now();
    w.onmessage = () => {
      const now = performance.now(),
        dt = Math.min(0.08, (now - at) / 1000);
      at = now;
      if (mp.live && document.hidden) {
        step(dt);
        mpTick(dt);
      }
    };
  } catch (e) {}
})();
addEventListener('pagehide', () => {
  if (mp.on) {
    for (const c of [...mp.conns.values(), mp.link]) if (c && c.relay) c.bye();
  }
  if (mp.peer)
    try {
      mp.peer.destroy();
    } catch (e) {}
});
logoCSS();
menu();
requestAnimationFrame(frame);
if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('room')) mpStart();
// repaint the lettering once the display font has arrived
if (document.fonts && document.fonts.load)
  document.fonts.load("italic 800 40px 'Barlow Condensed'").then(
    () => {
      for (const m of [decalMats, lidMats, stripMats, brandCache, walls]) for (const k in m) delete m[k];
      logoCSS();
      if (state === 'menu' && $('menu').className === 'setup') {
        worldKey = '';
        preview();
        show(cfg.team);
      }
    },
    () => {}
  );
