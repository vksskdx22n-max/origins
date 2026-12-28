// Diario di bordo per capire i blocchi sul telefono. Non modifica il film.
// Salva nel browser il minuto raggiunto e gli ultimi eventi; alla riapertura li mostra.
const KEY = 'origins_diag', MAX = 24, BEAT_MS = 2000, STALL_MS = 10000;
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const hms = (d) => new Date(d).toTimeString().slice(0, 8);

export function createDiag(version, state) {
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const previous = read();
  let log = null, frames = 0, lastT = -1, moved = Date.now(), box = null;
  const save = () => { try { if (log) localStorage.setItem(KEY, JSON.stringify(log)); } catch (e) {} };
  const text = (l) => [
    `Diario v${l.version} · avvio ${hms(l.start)}`,
    `Ultimo segnale ${hms(l.beat)} · film ${fmt(l.t)} · cap. ${l.chapter}`,
    `${l.playing ? 'in riproduzione' : 'fermo'}${l.opening ? ', in caricamento' : ''}${l.hidden ? ', in secondo piano' : ''} · ${l.fps} fotogrammi/s`,
    `audio ${l.audio} · texture ${l.tex} · geometrie ${l.geo}`,
    ...l.events.map((e) => `${hms(e.at)} [${fmt(e.t)}] ${e.msg}`),
  ].join('\n');
  const event = (msg) => {
    if (!log) return;
    log.events.push({ at: Date.now(), t: state().t, msg: String(msg).slice(0, 140) });
    log.events = log.events.slice(-MAX);
    beat();
  };
  function beat() {
    if (!log) return;
    const s = state();
    Object.assign(log, { beat: Date.now(), t: s.t, chapter: s.chapter, playing: s.playing, opening: s.opening, hidden: document.hidden, audio: s.audio, tex: s.tex, geo: s.geo });
    save();
  }
  // riquadro a schermo (per lo screenshot)
  const show = (l, title) => {
    if (!box) {
      box = document.createElement('pre');
      box.style.cssText = 'position:fixed;left:8px;right:8px;top:60px;z-index:50;margin:0;padding:10px;background:#000d;border:1px solid #c9a86a;border-radius:8px;color:#e8dcc0;font:11px/1.45 ui-monospace,Menlo,monospace;white-space:pre-wrap;max-height:75vh;overflow:auto';
      box.onclick = () => { box.remove(); box = null; };
      document.body.appendChild(box);
    }
    box.textContent = `${title} (tocca per chiudere)\n\n${text(l)}`;
  };
  window.addEventListener('error', (e) => event(`errore: ${e.message || e.type}`));
  window.addEventListener('unhandledrejection', (e) => event(`errore: ${e.reason?.message || e.reason}`));
  window.addEventListener('pagehide', () => event('pagina chiusa o ricaricata'));
  document.addEventListener('visibilitychange', () => event(document.hidden ? 'passata in secondo piano' : 'tornata in primo piano'));
  let timer = null;
  return {
    event,
    frame: () => { frames++; },
    // alla riapertura si mostra solo se la sessione precedente è finita male
    showPrevious: () => {
      const has = (w) => previous?.events.some((e) => e.msg.startsWith(w));
      if (previous && (has('errore') || has('film fermo') || has('CONTESTO') || (!has('pagina chiusa') && !previous.hidden))) show(previous, 'ULTIMA SESSIONE');
    },
    start() {
      if (box) { box.remove(); box = null; }
      log = { version, start: Date.now(), beat: Date.now(), t: 0, chapter: 1, fps: 0, events: [] };
      event('avvio');
      clearInterval(timer);
      timer = setInterval(() => {
        const s = state();
        log.fps = Math.round(frames / (BEAT_MS / 1000)); frames = 0;
        beat();
        // il film dovrebbe andare avanti ma è fermo: mostra il diario a schermo
        if (!s.playing || document.hidden || Math.abs(s.t - lastT) > 0.3) moved = Date.now();
        else if (Date.now() - moved > STALL_MS && !box) { event('film fermo da 10 s'); show(log, 'FILM FERMO'); }
        lastT = s.t;
      }, BEAT_MS);
    },
  };
}
