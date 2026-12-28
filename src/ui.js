// Overlay DOM: titoli, sottotitoli, data cosmica, timeline del film, controlli, approfondimenti.
// Tutti i testi e le durate arrivano dal JSON; opacità calcolate dal tempo (deterministiche).

const $ = (sel) => document.querySelector(sel);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

function fmt(s) {
  s = Math.max(0, Math.floor(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export class UI {
  constructor(data, timeline, handlers, renderMode) {
    this.d = data; this.tl = timeline; this.h = handlers; this.render = renderMode;
    const m = data.meta;
    document.title = `${m.title} — ${m.subtitle} · v${m.version}`;
    $('#t-title').textContent = m.title;
    $('#t-sub').textContent = m.subtitle;
    $('#s-title').textContent = m.title;
    $('#s-sub').textContent = m.subtitle;
    $('#brand').innerHTML = `${m.title} <span class="ver">v${m.version}</span>`;
    $('#s-meta').textContent = `Capitoli pronti: ${timeline.chapters.length} di ${data.chapters.length} · durata ${fmt(m.ready_s)} su ${fmt(m.total_planned_s)} previsti`;
    $('#s-ver').textContent = `v${m.version}`;
    if (renderMode) document.body.classList.add('render');
    this._buildTimeline();
    this._buildSources();
    this._bind();
    this.lastBeat = null;
  }

  _buildTimeline() {
    const bar = $('#tl-bar');
    const total = this.d.meta.total_planned_s;
    let acc = 0;
    this.fills = [];
    this.d.chapters.forEach((c) => {
      const seg = el('div', `tl-seg ${c.status}`);
      seg.style.flexGrow = c.duration_s / total;
      seg.title = `${c.n}. ${c.title} — ${c.subtitle}${c.status === 'ready' ? '' : ' (in produzione)'}`;
      seg.appendChild(el('span', 'tl-label', `${c.n}`));
      if (c.status === 'ready') {
        const fill = el('div', 'tl-fill'); seg.appendChild(fill);
        const sg = this.tl.segments.find((s) => s.chapter.id === c.id);
        this.fills.push({ fill, sg });
        c.beats.forEach((b) => {
          const tick = el('div', 'tl-tick');
          tick.style.left = `${(b.start / c.duration_s) * 100}%`;
          tick.title = b.caption ? b.caption.title : 'Titoli';
          tick.addEventListener('click', (e) => { e.stopPropagation(); this.h.seek(sg.start + b.start + 0.01); });
          seg.appendChild(tick);
        });
        seg.addEventListener('click', (e) => {
          const r = seg.getBoundingClientRect();
          this.h.seek(sg.start + ((e.clientX - r.left) / r.width) * c.duration_s);
        });
      }
      bar.appendChild(seg);
      acc += c.duration_s;
    });
  }

  _buildSources() {
    const ul = $('#src-list');
    Object.values(this.d.sources).forEach((s) => {
      const li = el('li'); const a = el('a', null, s.label); a.href = s.url; a.target = '_blank'; a.rel = 'noopener';
      li.appendChild(a); ul.appendChild(li);
    });
    const ml = $('#model-list');
    (this.d.credits || []).forEach((c) => {
      const li = el('li', null, `<i>${c.species}</i> — «${c.title}» di ${c.author}, `);
      const a = el('a', null, 'fonte'); a.href = c.url; a.target = '_blank'; a.rel = 'noopener';
      const l = el('a', null, c.license); l.href = c.license_url; l.target = '_blank'; l.rel = 'noopener';
      li.append(a, ', licenza ', l, ' (adattato: semplificato, ricolorato e animato)');
      ml.appendChild(li);
    });
    const pl = $('#photo-list');
    (this.d.photo_credits || []).forEach((c) => {
      const li = el('li', null, `«${c.title}», ${c.author}, `);
      const a = el('a', null, 'fonte'); a.href = c.url; a.target = '_blank'; a.rel = 'noopener';
      const l = el('a', null, c.license); l.href = c.license_url; l.target = '_blank'; l.rel = 'noopener';
      li.append(a, ', ', l, ' (ritagliata e corretta nel colore; stessa licenza)');
      pl.appendChild(li);
    });
    const al = $('#audio-list');
    al.appendChild(el('li', null, 'Orchestra: <a href="https://github.com/sgossner/VSCO-2-CE" target="_blank" rel="noopener">VSCO 2 Community Edition</a> (CC0 1.0).'));
    al.appendChild(el('li', null, 'Ambienti: <a href="https://github.com/karolpiczak/ESC-50" target="_blank" rel="noopener">ESC-50</a> di K. J. Piczak (CC BY-NC 3.0), rimontati. Registrazioni originali da Freesound:'));
    (this.d.soundtrack.credits || []).forEach((c) => {
      const li = el('li'); const a = el('a'); a.textContent = `«${c.title}»`; a.href = c.url; a.target = '_blank'; a.rel = 'noopener';
      li.append(a, ` di ${c.author} (${c.license})`); al.appendChild(li);
    });
    $('#model-wrap').style.display = (this.d.credits || []).length ? '' : 'none';
    const cl = $('#cert-list');
    Object.entries(this.d.certainty).forEach(([k, c]) => cl.appendChild(el('li', null, `<span class="badge b-${k}">${c.label}</span> ${c.hint}`)));
  }

  _bind() {
    $('#start').addEventListener('click', () => this.h.start());
    $('#b-play').addEventListener('click', () => this.h.toggle());
    $('#b-restart').addEventListener('click', () => this.h.seek(0));
    $('#b-mute').addEventListener('click', () => this.h.mute());
    $('#b-info').addEventListener('click', () => this.openDeep());
    $('#b-src').addEventListener('click', () => { this.h.pause(); $('#sources').classList.add('open'); });
    $('#b-full').addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.();
    });
    $('#q-sel').addEventListener('change', (e) => this.h.quality(e.target.value));
    document.querySelectorAll('.close').forEach((b) => b.addEventListener('click', () => {
      b.closest('.panel').classList.remove('open');
    }));
    $('#end-replay').addEventListener('click', () => { $('#endcard').classList.remove('open'); this.h.seek(0); this.h.play(); });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') { e.preventDefault(); this.h.toggle(); }
      if (e.code === 'ArrowRight') this.h.seek(this.h.time() + 5);
      if (e.code === 'ArrowLeft') this.h.seek(this.h.time() - 5);
      if (e.key === 'i') this.openDeep();
      if (e.key === 'm') this.h.mute();
    });
    let idle;
    const wake = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('idle'), 3000); };
    ['mousemove', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, wake));
    wake();
  }

  setQualityOptions(keys, current) {
    const s = $('#q-sel');
    keys.forEach((k) => { const o = el('option', null, k); o.value = k; s.appendChild(o); });
    s.value = current;
  }

  openDeep() {
    const loc = this.cur; if (!loc) return;
    this.h.pause();
    const b = loc.beat;
    const cert = b.certainty ? this.d.certainty[b.certainty] : null;
    $('#deep-chapter').textContent = `Capitolo ${loc.chapter.n} · ${loc.chapter.title}`;
    $('#deep-title').textContent = b.caption ? b.caption.title : this.d.meta.title;
    $('#deep-date').innerHTML = `${b.date || ''} ${cert ? `<span class="badge b-${b.certainty}" title="${cert.hint}">${cert.label}</span>` : ''}`;
    $('#deep-text').textContent = b.deep || (b.caption ? b.caption.text : '');
    const ul = $('#deep-src'); ul.innerHTML = '';
    (b.sources || []).forEach((id) => {
      const s = this.d.sources[id]; const li = el('li'); const a = el('a', null, s.label);
      a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; li.appendChild(a); ul.appendChild(li);
    });
    $('#deep-src-wrap').style.display = (b.sources || []).length ? '' : 'none';
    $('#deep').classList.add('open');
  }

  setPlaying(p) { document.body.classList.toggle('playing', p); $('#b-play').textContent = p ? '❚❚' : '▶'; }
  setMuted(m) { $('#b-mute').textContent = m ? '🔇' : '🔊'; }
  setLoading(on) {
    const b = $('#start'); b.disabled = on; b.textContent = on ? 'Caricamento modelli…' : '▶ Avvia';
  }
  setChapterLoading(on) { $('#chload').classList.toggle('on', on); }
  showLastStop(text) { $('#laststop').textContent = `L'ultima volta si è interrotto: ${text}`; }
  showChapterError(n, e) { $('#chload').textContent = `Errore nel capitolo ${n}: ${e?.message || e}`; }
  hideStart() { $('#startscreen').classList.add('gone'); }
  showEnd() {
    const next = this.d.chapters.find((c) => c.status !== 'ready');
    $('#end-head').textContent = next ? 'Prossimamente' : 'Fine';
    $('#end-prod').textContent = next ? 'In produzione' : 'Dal Big Bang all\'uomo';
    $('#end-next').textContent = next ? `Capitolo ${next.n} — ${next.title}` : '';
    const last = this.tl.chapters[this.tl.chapters.length - 1];
    $('#end-kicker').textContent = next ? `Fine del capitolo ${last.n}` : 'ORIGINS';
    const cr = (this.d.credits || []).map((c) => `${c.species}: ${c.author} (${c.license})`);
    $('#end-credits').textContent = cr.length ? `Modelli 3D — ${cr.join(' · ')}. Fotografie — ${[...new Set((this.d.photo_credits || []).map((c) => `${c.author} (${c.license})`))].join(' · ')}. Musica — VSCO 2 CE (CC0) · Ambienti — ESC-50 (CC BY-NC 3.0)` : '';
    $('#endcard').classList.add('open');
  }

  update(t, s, loc) {
    this.cur = loc;
    const b = loc.beat;
    // titolo (per capitolo)
    $('#titlecard').style.opacity = s.title.toFixed(3);
    if (this.lastCard !== b.id) {
      this.lastCard = b.id;
      const tc = b.title_card;
      $('#t-kicker').textContent = tc ? tc.kicker : '';
      $('#t-title').textContent = tc ? tc.title : this.d.meta.title;
      $('#t-sub').textContent = tc ? tc.sub : this.d.meta.subtitle;
      $('#titlecard').classList.toggle('chapter', !!tc);
    }
    // sottotitolo con dissolvenze calcolate dal tempo
    const fadeIn = 0.7, fadeOut = 0.5, delay = b.caption_delay;
    const x = loc.inBeat;
    let op = 0;
    if (b.caption) op = Math.min(1, Math.max(0, (x - delay) / fadeIn)) * Math.min(1, Math.max(0, (b.dur - x - 0.2) / fadeOut));
    if (this.lastBeat !== b.id) {
      this.lastBeat = b.id;
      $('#cap-title').textContent = b.caption ? b.caption.title : '';
      $('#cap-sci').textContent = (b.caption && b.caption.sci) || '';
      $('#cap-text').textContent = b.caption ? b.caption.text : '';
      const cert = b.certainty ? this.d.certainty[b.certainty] : null;
      $('#date-text').textContent = b.date || '';
      const badge = $('#date-badge');
      badge.className = cert ? `badge b-${b.certainty}` : 'badge hidden';
      badge.textContent = cert ? cert.label : '';
      badge.title = cert ? cert.hint : '';
      $('#chapter-chip').textContent = `${loc.chapter.n} · ${loc.chapter.title}`;
    }
    $('#caption').style.opacity = op.toFixed(3);
    $('#datebox').style.opacity = (b.date || b.certainty ? Math.min(1, Math.max(0, x / 0.8)) * Math.min(1, Math.max(0, (b.dur - x) / 0.5)) : 0).toFixed(3);
    if (!this.render) {
      this.fills.forEach(({ fill, sg }) => {
        fill.style.width = `${Math.min(100, Math.max(0, ((t - sg.start) / (sg.end - sg.start)) * 100))}%`;
      });
      $('#tl-time').textContent = `${fmt(t)} / ${fmt(this.tl.duration)}`;
    }
  }
}
