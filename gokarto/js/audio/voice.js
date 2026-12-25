// GoKarto: Plays the commentator voice
let note = '',
  noteUntil = 0,
  talk = { busy: 0, t: 0 },
  story = {};
// Recorded commentary: lead commentator, analyst and team radio. Priority 3 cuts in, 2 waits at most 3 s, 1 is dropped if busy.
const VOX = window.VOX || {},
  CAST = { a: 'British', b: 'American' },
  voice = { until: 0, now: null, next: null, used: new Set(), token: 0, cache: {}, bus: null };
if (!CAST[cfg.voice]) cfg.voice = 'a';
function clip(id) {
  const [g, n] = id.split('#');
  const who = [cfg.voice, 'analyst', 'eng', 'drv'].find(v => VOX[`${v}__${g}#0`]);
  if (!who) return null;
  if (n != null) return { who, exact: 1, key: `${who}__${g}#${n}` };
  const all = [];
  for (let i = 0; VOX[`${who}__${g}#${i}`]; i++) all.push(`${who}__${g}#${i}`);
  const fresh = all.filter(k => !voice.used.has(k));
  const stale = !fresh.length;
  if (stale && all.length > 1) all.forEach(k => voice.used.delete(k));
  const key = pickLine(fresh.length ? fresh : all);
  return { who, key, stale };
}
function spent(g) {
  const all = Object.keys(VOX).filter(
    k => k.split('__')[1].split('#')[0] === g && (k.startsWith(cfg.voice + '__') || !/^[ab]__/.test(k))
  );
  return all.length > 0 && all.every(k => voice.used.has(k));
}
function decode(key) {
  return (
    voice.cache[key] ||
    (voice.cache[key] = new Promise((ok, no) => {
      const b = atob(VOX[key]),
        a = new Uint8Array(b.length);
      for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
      ac.decodeAudioData(a.buffer, ok, no);
    }))
  );
}
