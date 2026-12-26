// Animated lessons. The picture is drawn from the lesson's steps at any time t, so play, pause and jump all work.
window.Player = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cellsIn = r => { if (!r) return []; const [a, b = a] = r.split(':'), out = []; for (let y = +a.slice(1); y <= +b.slice(1); y++) for (let x = a.charCodeAt(0); x <= b.charCodeAt(0); x++) out.push(String.fromCharCode(x) + y); return out; };
  let stop = null;
  // opt: { start, auto, onEnd, onLeave }
  function mount(root, A, timing, src, opt = {}) {
    stop?.();
    const S = A.steps, [T, total] = timing, cols = [...A.cols];
    const heads = S.map((s, i) => s.h && { i, h: s.h }).filter(Boolean);
    root.innerHTML = `<div class="stage" role="img" aria-label="Animated lesson: ${esc(A.t)}"><div class="xwin"><div class="rib">${(A.rib || ['Home', 'Insert', 'Data', 'View']).map(b => `<span data-b="${b}">${b}</span>`).join('')}</div><div class="fb"><span class="nm"></span><span class="fx"></span></div>
      <div class="sg"></div><div class="tb"><span>Sheet1</span><span>+</span></div></div><div class="cards"></div><div class="pan"></div><div class="nt"></div><div class="dot"></div><button class="big" aria-label="Play"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg></button></div>
      <p class="cap" aria-live="off"></p><div class="ctl"><button class="pp">Play</button><input type="range" min="0" max="${total}" step="0.05" value="0" aria-label="Position in the video"><span class="tm"></span><button class="sp" aria-label="Playback speed">1x</button></div>
      <div class="chap">${heads.map(h => `<button data-t="${T[h.i][0] - .3}">${esc(h.h)}</button>`).join('')}</div>`;
    const q = s => root.querySelector(s), au = new Audio(src); au.preload = 'metadata';
    let t = opt.start > 0 && opt.start < total - 5 ? opt.start : 0, on = false, last = 0, silent = false, rate = 1, raf = 0, idx = -1, ended = false;
    // State of the sheet once steps 0..i-1 are finished, plus the lasting parts of step i.
    function base(i) {
      const s = { cells: { ...A.cells }, f: {}, fmt: { ...A.fmt }, w: {}, sel: '', kind: 'sheet' };
      for (let k = 0; k <= i; k++) {
        const p = S[k];
        if (p.reset) { s.cells = { ...p.reset }; s.f = {}; s.w = {}; s.fmt = Object.fromEntries(Object.keys(p.reset).filter(c => /^[A-Z]1$/.test(c)).map(c => [c, 'h'])); }
        Object.assign(s.cells, p.set); if (p.set) for (const c in p.set) delete s.f[c];
        Object.assign(s.f, p.f); Object.assign(s.fmt, p.fmt); Object.assign(s.w, p.w);
        if (p.sel) s.sel = p.sel; if (p.kind) s.kind = p.kind;
        const ty = p.type || p.commit; if (ty) s.sel = ty[0];
        if (k < i) {
          if (ty) { s.cells[ty[0]] = ty[2] || ty[1]; if (ty[1][0] === '=') s.f[ty[0]] = ty[1]; }
          Object.assign(s.cells, p.after);
          for (const [c, v, f] of p.fill || []) { s.cells[c] = v; if (f) s.f[c] = f; }
        }
      }
      return s;
    }
    function render() {
      let i = S.findIndex((_, k) => t < (T[k + 1]?.[0] ?? Infinity) - .25); if (i < 0) i = S.length - 1;
      const p = S[i], [a, b] = T[i], u = Math.max(0, Math.min(1, (t - a) / (b - a))), s = base(i);
      const ty = p.type, jump = i !== idx; idx = i;
      let bar = null, typing = false;
      if (ty) {
        const from = p.from || 0, k = Math.min(1, u / .62), n = from + Math.round((ty[1].length - from) * k);
        const done = u > .72 && !p.keep; typing = !done;
        s.cells[ty[0]] = done ? ty[2] || ty[1] : ty[1].slice(0, n); bar = ty[1].slice(0, n);
        if (u > .9) Object.assign(s.cells, p.after);
      }
      if (p.commit) { const done = u > .35; s.cells[p.commit[0]] = done ? p.commit[2] : p.commit[1]; bar = p.commit[1]; typing = !done; }
      let dotAt = ty?.[0] || p.commit?.[0] || s.sel.split(':').pop();
      (p.fill || []).forEach(([c, v, f], k, arr) => { if (u > .15 + .6 * (k + 1) / arr.length) { s.cells[c] = v; if (f) s.f[c] = f; dotAt = c; } });
      const selIds = cellsIn(p.fill ? s.sel.split(':')[0] + ':' + dotAt : s.sel), markIds = cellsIn(p.mark);
      const cards = s.kind !== 'sheet';
      q('.stage').classList.toggle('blue', cards);
      const head = heads.findLastIndex(h => h.i <= i);
      root.querySelectorAll('.chap button').forEach((el, k) => el.setAttribute('aria-current', k === head));
      const hc = p.hi?.startsWith('col') ? p.hi[3] : '', hr = p.hi?.startsWith('row') ? p.hi[3] : '';
      const sg = q('.sg'); sg.style.gridTemplateColumns = `.35fr ${cols.map(c => (s.w[c] || 1) + 'fr').join(' ')}`;
      let h = '<i></i>' + cols.map(c => `<i class="${c === hc ? 'hi' : ''}">${c}</i>`).join('');
      for (let r = 1; r <= A.rows; r++) {
        h += `<i class="${String(r) === hr ? 'hi' : ''}">${r}</i>`;
        for (const c of cols) {
          const id = c + r, v = s.cells[id] ?? '', f = s.fmt[id] || '';
          const num = /^[-$]?[\d,.]+%?$|^#+$|^\d+-\w+-\d+$/.test(v) && !(typing && id === s.sel && bar?.[0] === '=');
          h += `<span data-c="${id}" class="${num ? 'num ' : ''}${f === 'h' ? 'head ' : f === 'b' ? 'bold ' : ''}${selIds.includes(id) ? 'sel ' : ''}${markIds.includes(id) ? 'mark ' : ''}${c === hc || String(r) === hr ? 'hl ' : ''}${v[0] === '#' ? 'err ' : ''}">${esc(v)}${typing && id === s.sel ? '<u></u>' : ''}${id === s.sel && p.hi === 'handle' ? '<em></em>' : ''}</span>`;
        }
      }
      if (sg._h !== h) { sg.innerHTML = h; sg._h = h; }
      const first = s.sel.split(':')[0];
      q('.nm').textContent = first; q('.fx').textContent = bar ?? s.f[first] ?? s.cells[first] ?? '';
      q('.fb').className = 'fb' + (p.hi === 'bar' ? ' hbar' : '') + (p.hi === 'name' ? ' hname' : '');
      q('.tb').classList.toggle('on', p.hi === 'tabs');
      root.querySelectorAll('.rib span').forEach(el => el.classList.toggle('on', el.dataset.b === p.press && u > .12));
      const cd = q('.cards'), list = p.kind === 'bars' ? p.bars : p.kind === 'title' ? [p.big, p.sub] : p.cards || [];
      if (jump) {
        if (cards) cd.dataset.bg = p.bg || '';
        const top = p.kind === 'bars' ? Math.max(...p.bars.map(x => x[1])) : 0;
        cd.innerHTML = !cards ? '' : p.kind === 'title' ? `<h4>${esc(p.big)}</h4><h5>${esc(p.sub)}</h5>` : `${p.t ? `<h6>${esc(p.t)}</h6>` : ''}` + (p.kind === 'bars' ? p.bars.map(x => `<div class="row"><span>${esc(x[0])}</span><s style="--w:${x[1] / top * 100}%"></s><span>${x[1]}</span></div>`) : list.map(x => `<b class="${list.length > 4 ? 'sml' : ''}">${esc(x)}</b>`)).join('');
      }
      [...cd.querySelectorAll('h4,h5,b,.row')].forEach((el, k) => el.classList.toggle('in', (!i && t < a) || (t >= a - .1 && u >= (k / list.length) * .8)));
      const pn = q('.pan'); if (jump) pn.innerHTML = p.panel ? `<b>${esc(p.panel.t)}</b>${p.panel.items.map(x => `<span>${esc(x)}</span>`).join('')}` : '';
      pn.classList.toggle('in', !!p.panel); if (p.panel) [...pn.querySelectorAll('span')].forEach((el, k) => el.classList.toggle('on', k === p.panel.on && u > .35));
      const nt = q('.nt'); nt.textContent = p.note || ''; nt.classList.toggle('in', !!p.note && u > .1);
      // The orange dot points at whatever the voice is talking about.
      const el = p.panel ? pn.querySelectorAll('span')[p.panel.on] : p.press ? q(`.rib [data-b="${p.press}"]`) : p.hi === 'tabs' ? q('.tb span:last-child') : p.hi === 'bar' ? q('.fx') : p.hi === 'name' ? q('.nm') : hc ? q(`[data-c="${hc}1"]`) : hr ? q(`[data-c="${cols.at(-1)}${hr}"]`) : p.mark && u > .3 && u < .62 && ty ? q(`[data-c="${p.mark.split(':').pop()}"]`) : dotAt ? q(`[data-c="${dotAt}"]`) : null;
      const d = q('.dot'), st = q('.stage').getBoundingClientRect(); d.classList.toggle('in', !!el && !cards);
      if (el && !cards) { const r = el.getBoundingClientRect(); d.style.transform = `translate(${r.right - st.left - r.width * .12}px,${r.bottom - st.top - r.height * .2}px)`; }
      const words = p.say.split(' '), len = words.reduce((x, w) => x + w.length + 1, 0); let c = 0;
      const cp = q('.cap'); if (jump) cp.innerHTML = words.map(w => `<span>${esc(w)}</span>`).join(' ');
      [...cp.children].forEach((e2, k) => { e2.classList.toggle('on', t >= a && c / len <= u); c += words[k].length + 1; });
      q('input').value = t; q('input').setAttribute('aria-valuetext', fmtT(t)); q('.tm').textContent = fmtT(t) + ' / ' + fmtT(total);
    }
    const fmtT = x => Math.floor(x / 60) + ':' + String(Math.floor(x % 60)).padStart(2, '0');
    function tick(now) {
      if (!on) return; if (!root.isConnected) return kill();
      if (!silent && au.readyState > 1 && !au.paused) t = au.currentTime; else if (silent) t += (now - last) / 1000 * rate;
      last = now;
      if (t >= total - .3 || au.ended) { t = total; pause(); if (!ended) { ended = true; opt.onEnd?.(); } }
      render(); if (on) raf = requestAnimationFrame(tick);
    }
    function play() {
      if (t >= total - .4) t = 0; ended = false; opt.onPlay?.(); on = true; last = performance.now(); root.classList.add('playing'); q('.pp').textContent = 'Pause';
      if (!silent) { au.currentTime = t; au.playbackRate = rate; au.play().catch(e => { if (e.name !== 'AbortError') { silent = true; last = performance.now(); } }); }
      cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    }
    function pause() { on = false; au.pause(); root.classList.remove('playing'); q('.pp').textContent = 'Play'; }
    function seek(x) { t = Math.max(0, Math.min(total, x)); if (!silent && au.readyState) au.currentTime = t; render(); }
    const kill = () => { opt.onLeave?.(t >= total - 3 ? 0 : t); pause(); cancelAnimationFrame(raf); removeEventListener('resize', render); if (stop === kill) stop = null; };
    au.onerror = () => { silent = true; last = performance.now(); };
    q('.stage').onclick = q('.pp').onclick = e => { e.stopPropagation(); on ? pause() : play(); };
    q('input').oninput = e => seek(+e.target.value);
    q('.sp').onclick = e => { rate = { 1: 1.25, 1.25: 1.5, 1.5: .75, .75: 1 }[rate]; au.playbackRate = rate; e.target.textContent = rate + 'x'; };
    q('.chap').onclick = e => { const b = e.target.closest('button'); if (b) { seek(+b.dataset.t); if (!on) play(); } };
    addEventListener('resize', render); render(); stop = kill; if (opt.auto) play();
    return { seek, play, pause, kill, get t() { return t; } };
  }
  return { mount, stop: () => stop?.() };
})();
