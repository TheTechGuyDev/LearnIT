// Animated lessons. The picture is drawn from the lesson's steps at any time t, so play, pause and jump all work.
window.Player = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cellsIn = r => { if (!r) return []; const [a, b = a] = r.split(':'), out = []; for (let y = +a.slice(1); y <= +b.slice(1); y++) for (let x = a.charCodeAt(0); x <= b.charCodeAt(0); x++) out.push(String.fromCharCode(x) + y); return out; };
  // Charts: cols, line, pie, scatter. Drawn from labels and values.
  const PAL = ['#ffb400', '#fff', '#8db4ff', '#ff7a6b', '#7be0a8', '#d9b3ff'];
  function graph(g) {
    const W = 100, H = 48, n = g.v.length, f = x => +x.toFixed(2), tx = (x, y, t, a = 'middle', c = '') => `<text x="${f(x)}" y="${f(y)}" text-anchor="${a}" ${c}>${esc(t)}</text>`; let o = '';
    if (g.type === 'pie') { const sum = g.v.reduce((a, b) => a + b, 0); let a = -Math.PI / 2; g.v.forEach((v, i) => { const b = a + v / sum * Math.PI * 2, p = k => `${f(24 + 21 * Math.cos(k))} ${f(24 + 21 * Math.sin(k))}`; o += `<path class="gi" d="M24 24L${p(a)}A21 21 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}Z" fill="${PAL[i % 6]}" stroke="#0a5cff" stroke-width=".6"/><g class="gi"><rect x="52" y="${f(24 - n * 3.6 + i * 7.2)}" width="4.500" height="4.500" rx="1" fill="${PAL[i % 6]}"/>${tx(59, 24 - n * 3.6 + i * 7.2 + 4, `${g.l[i]} ${Math.round(v / sum * 100)}%`, 'start')}</g>`; a = b; }); return `<svg viewBox="0 0 ${W} ${H}">${o}</svg>`; }
    if (g.type === 'scatter') { const X = g.v.map(p => p[0]), Y = g.v.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), px = x => 10 + (x - x0) / (x1 - x0) * 84, py = y => 38 - (y - y0) / (y1 - y0) * 32; o = `<path d="M6 2V41H98" class="ax"/>${tx(52, 47, g.x || '')}${tx(8, 4.5, g.y || '', 'start')}`; g.v.forEach(p => { o += `<circle class="gi" cx="${f(px(p[0]))}" cy="${f(py(p[1]))}" r="1.500" fill="#ffb400"/>`; }); if (g.fit) { const mx = X.reduce((a, b) => a + b) / n, my = Y.reduce((a, b) => a + b) / n, k = g.v.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / X.reduce((a, x) => a + (x - mx) ** 2, 0); o += `<path class="gi" d="M${f(px(x0))} ${f(py(my + k * (x0 - mx)))}L${f(px(x1))} ${f(py(my + k * (x1 - mx)))}" stroke="#fff" stroke-width=".8" fill="none"/>`; } return `<svg viewBox="0 0 ${W} ${H}">${o}</svg>`; }
    const S2 = g.v2 ? [g.v, g.v2] : [g.v], base = g.min || 0, top = Math.max(...S2.flat()), bw = 94 / n, y = v => 40 - (v - base) / (top - base) * 33, wide = g.l.some(t => String(t).length * 2.3 > bw - .5), lab = i => wide && n > 6 && i % Math.ceil(n / 6) ? '' : g.l[i];
    o = '<path d="M3 40H97" class="ax"/>' + g.v.map((_, i) => tx(3 + bw * (i + .5), 46, lab(i))).join('');
    if (g.type === 'line') { S2.forEach((V2, k) => { o += `<path class="gi" d="${V2.map((v, i) => `${i ? 'L' : 'M'}${f(3 + bw * (i + .5))} ${f(y(v))}`).join('')}" fill="none" stroke="${PAL[k]}" stroke-width="1.200" stroke-linejoin="round"/>`; if (n <= 8 && !g.v2) V2.forEach((v, i) => { o += `<g class="gi"><circle cx="${f(3 + bw * (i + .5))}" cy="${f(y(v))}" r="1.200" fill="${PAL[k]}"/>${tx(3 + bw * (i + .5), y(v) - 2.4, v)}</g>`; }); }); }
    else { const w = bw * (g.tight ? .96 : .7) / S2.length; g.v.forEach((_, i) => { S2.forEach((V2, k) => { const v = V2[i], x = 3 + bw * i + (bw - w * S2.length) / 2 + w * k; o += `<g class="gi"><rect x="${f(x)}" y="${f(y(v))}" width="${f(w)}" height="${f(40 - y(v))}" fill="${k ? '#fff' : [].concat(g.hl ?? []).includes(i) ? '#ff7a6b' : PAL[0]}"/>${n <= 8 && !g.v2 ? tx(x + w / 2, y(v) - 1.4, v) : ''}</g>`; }); }); }
    if (g.names) o += g.names.map((t, k) => `<rect x="${52 + k * 24}" y="0" width="3" height="3" fill="${PAL[k]}"/>${tx(56.5 + k * 24, 3, t, 'start')}`).join('');
    return `<svg viewBox="0 0 ${W} ${H}">${o}</svg>`;
  }
  const KW = /\b(SELECT|DISTINCT|FROM|WHERE|AND|OR|NOT|IN|BETWEEN|LIKE|IS|NULL|ORDER|BY|LIMIT|OFFSET|ASC|DESC|GROUP|HAVING|AS|INNER|LEFT|RIGHT|FULL|OUTER|CROSS|JOIN|ON|UNION|ALL|INTERSECT|EXCEPT|CASE|WHEN|THEN|ELSE|END|EXISTS|WITH|RECURSIVE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|VIEW|INDEX|DROP|ALTER|ADD|PRIMARY|FOREIGN|KEY|REFERENCES|UNIQUE|CHECK|DEFAULT|BEGIN|COMMIT|ROLLBACK|OVER|PARTITION|ROWS|PRECEDING|CURRENT|ROW|EXPLAIN|QUERY|PLAN)\b/g;
  const paint = c => c.split(/('[^']*'?|--[^\n]*)/).map((p, i) => i % 2 ? `<i class="${p[0] === '-' ? 'cm' : 'st'}">${esc(p)}</i>` : esc(p).replace(KW, '<i>$1</i>')).join('');
  const tbl = (rows, hl = []) => `<table><tr>${rows[0].map(x => `<th>${esc(x)}</th>`).join('')}</tr>${rows.slice(1).map((r, i) => `<tr class="${[].concat(hl).includes(i + 1) ? 'hl' : ''}">${r.map(x => `<td class="${/^-?\$?[\d.,]+%?$/.test(x) ? 'num' : ''}">${x === null ? 'NULL' : esc(x)}</td>`).join('')}</tr>`).join('')}</table>`;
  // A table alone on the screen is as large as its width and height allow.
  const big = o => { const c = o[0].length, w = o[0].reduce((a, _, i) => a + Math.max(...o.map(r => String(r[i] ?? 'NULL').length)), 0); return +Math.min(4, (82 - 3.2 * c) / (.58 * w), (44 / o.length - 1.5) / 1.2).toFixed(2); };
  let stop = null, halt = null;
  // opt: { start, auto, onEnd, onLeave }
  function mount(root, A, timing, src, opt = {}) {
    stop?.();
    const S = A.steps, [T, total] = timing, cols = [...(A.cols || '')];
    const heads = S.map((s, i) => s.h && { i, h: s.h }).filter(Boolean);
    root.innerHTML = `<div class="stage" role="img" aria-label="Animated lesson: ${esc(A.t)}"><div class="xwin"><div class="rib">${(A.rib || ['Home', 'Insert', 'Data', 'View']).map(b => `<span data-b="${b}">${b}</span>`).join('')}</div><div class="fb"><span class="nm"></span><span class="fx"></span></div>
      <div class="sg"></div><div class="tb"><span>Sheet1</span><span>+</span></div></div><div class="cards"></div><div class="pan"></div><div class="nt"></div><div class="dot"></div><button class="big" aria-label="Play"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg></button></div>
      <p class="cap" aria-live="off"></p><div class="ctl"><button class="pp">Play</button><input type="range" min="0" max="${total}" step="0.05" value="0" aria-label="Position in the video"><span class="tm"></span><button class="sp" aria-label="Playback speed">1x</button></div>
      <div class="chap">${heads.map(h => `<button data-t="${T[h.i][0] - .3}">${esc(h.h)}</button>`).join('')}</div>`;
    const q = s => root.querySelector(s), au = new Audio(src); au.preload = 'metadata';
    let t = opt.start > 0 && opt.start < total - 5 ? opt.start : 0, on = false, last = 0, silent = false, rate = 1, raf = 0, idx = -1, ended = false;
    // State of the sheet once steps 0..i-1 are finished, plus the lasting parts of step i.
    function base(i) {
      const s = { cells: { ...A.cells }, f: { ...A.f0 }, fmt: { ...A.fmt }, w: {}, sel: '', kind: 'sheet' };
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
    // Columns get room for their longest value, unless the lesson sets the widths itself.
    const long = {}, ownW = S.some(p => p.w); if (!ownW) S.forEach((_, i) => { const c = base(i).cells; for (const id in c) long[id[0]] = Math.max(long[id[0]] || 0, String(c[id]).length); });
    const wOf = (c, s) => ownW ? s.w[c] || 1 : (5 + Math.min(28, long[c] || 0)) / 12;
    // Makes the text of the sheet smaller if a value would be cut off.
    function fit(sg) {
      const all = [...sg.querySelectorAll('span')], fs = all[0] && parseFloat(getComputedStyle(all[0]).fontSize); if (!fs) return; let k = Math.min(1, all[0].clientHeight / (fs * 1.2));
      if (!ownW) for (const e of all) if (e.textContent && !e.querySelector('u') && e.scrollWidth > e.clientWidth + 1) { const pd = parseFloat(getComputedStyle(e).paddingLeft) * 2; k = Math.min(k, (e.clientWidth - pd) / (e.scrollWidth - pd)); }
      if (k < .99) sg.style.setProperty('--k', (+(sg.style.getPropertyValue('--k') || 1) * Math.max(.6, k * .99)).toFixed(3));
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
      const sg = q('.sg'); sg.style.gridTemplateColumns = `.35fr ${cols.map(c => wOf(c, s).toFixed(3) + 'fr').join(' ')}`;
      let h = '<i></i>' + cols.map(c => `<i class="${c === hc ? 'hi' : ''}">${c}</i>`).join('');
      for (let r = 1; r <= (A.rows || 0); r++) {
        h += `<i class="${String(r) === hr ? 'hi' : ''}">${r}</i>`;
        for (const c of cols) {
          const id = c + r, v = s.cells[id] ?? '', f = s.fmt[id] || '';
          const num = /^[-$]?[\d,.]+%?$|^#+$|^\d+-\w+-\d+$|^(TRUE|FALSE)$/.test(v) && !(typing && id === s.sel && bar?.[0] === '=');
          h += `<span data-c="${id}" class="${num ? 'num ' : ''}${f === 'h' ? 'head ' : f === 'b' ? 'bold ' : ''}${selIds.includes(id) ? 'sel ' : ''}${markIds.includes(id) ? 'mark ' : ''}${c === hc || String(r) === hr ? 'hl ' : ''}${/^#[A-Z]/.test(v) ? 'err ' : ''}">${esc(v)}${typing && id === s.sel ? '<u></u>' : ''}${id === s.sel && p.hi === 'handle' ? '<em></em>' : ''}</span>`;
        }
      }
      if (sg._h !== h) { sg.innerHTML = h; sg._h = h; if (!cards) fit(sg); }
      const first = s.sel.split(':')[0];
      q('.nm').textContent = first; q('.fx').textContent = bar ?? s.f[first] ?? s.cells[first] ?? '';
      q('.fb').className = 'fb' + (p.hi === 'bar' ? ' hbar' : '') + (p.hi === 'name' ? ' hname' : '');
      q('.tb').classList.toggle('on', p.hi === 'tabs');
      root.querySelectorAll('.rib span').forEach(el => el.classList.toggle('on', el.dataset.b === p.press && u > .12));
      const cd = q('.cards'), list = p.kind === 'bars' ? p.bars : p.kind === 'title' ? [p.big, p.sub] : p.cards || [];
      const scene = p.kind === 'x' || p.kind === 'graph', prev = S[i - 1] || {};
      if (jump) {
        if (cards) cd.dataset.bg = p.bg || '';
        const top = p.kind === 'bars' ? Math.max(...p.bars.map(x => x[1])) : 0;
        cd.innerHTML = !cards ? '' : scene ? `${p.t ? `<h6>${esc(p.t)}</h6>` : ''}${p.code ? `<pre class="${p.code.split('\n').length > 5 || p.code.split('\n').some(l => l.length > 38) ? 'sm' : ''}"></pre>` : ''}${p.out ? `<div class="rt2 ${p.out.length > 6 || p.out[0].length > 4 ? 'sm' : ''}"${p.code ? '' : ` style="font-size:max(10.500px,${big(p.out)}cqw)"`}>${tbl(p.out, p.hl)}</div>` : ''}${p.g ? graph(p.g) : ''}` : p.kind === 'title' ? `<h4>${esc(p.big)}</h4><h5>${esc(p.sub)}</h5>` : `${p.t ? `<h6>${esc(p.t)}</h6>` : ''}` + (p.kind === 'bars' ? p.bars.map(x => `<div class="row"><span>${esc(x[0])}</span><s style="--w:${x[1] / top * 100}%"></s><span>${x[1]}</span></div>`) : list.map(x => `<b class="${list.length > 4 ? 'sml' : ''}">${esc(x)}</b>`)).join('');
      }
      if (jump) { if (scene && p.code) cd.querySelector('pre').innerHTML = paint(p.code); // a long query with its result: side by side, then smaller if it still does not fit
        cd.classList.toggle('side', !!(scene && p.code && p.out && p.code.split('\n').length + p.out.length > 11 && p.code.split('\n').every(l => l.length < 37)));
        if (cd.matches('.side')) cd.querySelector('pre').style.fontSize = `max(9.500px,${Math.min(2.6, 45 / (.61 * Math.max(...p.code.split('\n').map(l => l.length)))).toFixed(2)}cqw)`;
        const rt = cd.querySelector('.rt2'); if (rt && rt.scrollWidth > rt.clientWidth + 1) rt.style.zoom = (rt.clientWidth / rt.scrollWidth * .98).toFixed(3);
        if (cards) { const box = q('.stage').getBoundingClientRect(), kids = [...cd.children], rc = kids.map(e => e.getBoundingClientRect()), hh = Math.max(...rc.map(x => x.bottom)) - Math.min(...rc.map(x => x.top)), z = Math.min(1, box.height * .94 / hh); if (scene && z < 1) kids.forEach(e => { e.style.zoom = ((+e.style.zoom || 1) * z).toFixed(3); }); }
      }
      [...cd.querySelectorAll('h4,h5,b,.row')].forEach((el, k) => el.classList.toggle('in', (!i && t < a) || (t >= a - .1 && u >= (k / list.length) * .8)));
      if (scene) {
        const pre = cd.querySelector('pre'), old = p.code === prev.code, n = old ? 1e4 : Math.round(Math.min(1, u / .5) * (p.code?.length || 0));
        if (pre && pre._n !== n) { pre._n = n; pre.innerHTML = paint(p.code.slice(0, n)) + (n < p.code.length ? `<span class="gh">${esc(p.code.slice(n))}</span>` : ''); }
        cd.querySelector('.rt2')?.classList.toggle('in', JSON.stringify(p.out) === JSON.stringify(prev.out) || u >= (p.code && !old ? .55 : .05));
        const gi = cd.querySelectorAll('.gi'), seen = p.g === prev.g; gi.forEach((el, k) => el.classList.toggle('in', seen || u >= k / gi.length * .6));
      }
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
    const kill = () => { opt.onLeave?.(t >= total - 3 ? 0 : t); pause(); cancelAnimationFrame(raf); removeEventListener('resize', render); if (stop === kill) stop = halt = null; };
    au.onplay = () => { if (!on) au.pause(); }; // the phone's lock screen must not start the sound without the picture
    au.onerror = () => { silent = true; last = performance.now(); };
    q('.stage').onclick = q('.pp').onclick = e => { e.stopPropagation(); on ? pause() : play(); };
    q('input').oninput = e => seek(+e.target.value);
    q('.sp').onclick = e => { rate = { 1: 1.25, 1.25: 1.5, 1.5: .75, .75: 1 }[rate]; au.playbackRate = rate; e.target.textContent = rate + 'x'; };
    q('.chap').onclick = e => { const b = e.target.closest('button'); if (b) { seek(+b.dataset.t); if (!on) play(); } };
    addEventListener('resize', render); render(); stop = kill; halt = () => { if (on) { pause(); opt.onLeave?.(t); } }; if (opt.auto) play();
    return { seek, play, pause, kill, get t() { return t; } };
  }
  return { mount, stop: () => stop?.(), pause: () => halt?.() };
})();
