// Mini spreadsheet for practicals: a tap-friendly grid and task checking. Formulas are worked out in engine.js.
window.Sheet = (() => {
  const { calc, context, shift, sameFormula, isNum, date } = Calc;
  function show(v, fmt = '') {
    if (v === true || v === false) return String(v).toUpperCase();
    if (typeof v !== 'number') return v;
    if (fmt.includes('d')) return date(v);
    if (fmt.includes('$')) return (v < 0 ? '-' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (fmt.includes('%')) return +(v * 100).toFixed(1) + '%';
    return String(+v.toFixed(4));
  }
  function check(task, st) {
    if (task.order) return task.order.every((v, i) => st.cells[task.col + (i + 2)] === v) && st.intact();
    if (task.use && ![].concat(task.use).every(u => String(st.cells[task.c] || '').toUpperCase().includes(u))) return false;
    return [['c', 'is', 'eq', 'fmt'], ['c2', 'is2', 'eq2', 'fmt2'], ['c3', 'is3', 'eq3', 'fmt3']].every(([c, is, eq, fm]) => {
      const id = task[c]; if (!id) return true;
      if (task[is] != null && String(st.cells[id] ?? '').trim().toLowerCase() !== task[is].toLowerCase()) return false;
      if (task[eq] && !sameFormula(st.cells, id, task[eq], st.names, task.free)) return false;
      return !task[fm] || (st.fmt[id] || '').includes(task[fm]);
    });
  }

  function mount(root, def, saved, onChange) {
    const cols = [...def.cols], rows = def.rows;
    const st = { cells: { ...def.cells }, fmt: { ...def.fmt }, ...(saved || {}), names: def.names };
    const rowKey = r => cols.map(c => def.cells[c + r] || '').join('|'), orig = [];
    for (let r = 2; r <= rows; r++) orig.push(rowKey(r));
    st.intact = () => { const now = []; for (let r = 2; r <= rows; r++) now.push(cols.map(c => st.cells[c + r] || '').join('|')); return now.sort().join() === [...orig].sort().join(); };
    let sel = def.tasks[0].c || cols[0] + 2, editing = false, drag = null, undo = [], ins = null;
    root.innerHTML = `<div class="xl"><div class="xlbar"><b class="xlname"></b><input class="fld" aria-label="Contents of the selected cell" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button class="btn sm" data-x="ok">Enter</button></div>
      <div class="xltools">${def.fmtbar ? '<button data-x="b" aria-label="Bold"><b>B</b></button><button data-x="$" aria-label="Currency">$</button><button data-x="%" aria-label="Percent">%</button>' : ''}${def.fill ? '<button data-x="fill">Copy down</button>' : ''}${def.fill === 2 ? '<button data-x="right">Copy right</button>' : ''}${def.sort ? '<button data-x="az">A to Z</button><button data-x="za">Z to A</button>' : ''}<button data-x="undo">Undo</button><button data-x="reset">Start again</button></div>
      <table class="grid"><thead><tr><th></th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: rows }, (_, i) => `<tr><th>${i + 1}</th>${cols.map(c => `<td data-c="${c}${i + 1}" tabindex="-1"></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const inp = root.querySelector('input'), name = root.querySelector('.xlname'), $c = id => root.querySelector(`[data-c="${id}"]`);
    const snap = () => { undo.push(JSON.stringify([st.cells, st.fmt])); if (undo.length > 40) undo.shift(); };
    const emit = () => onChange({ cells: st.cells, fmt: st.fmt });
    function draw() {
      const cx = context(st.cells, st.names);
      for (const td of root.querySelectorAll('td')) {
        const id = td.dataset.c, v = calc(st.cells, id, st.names, cx), f = (st.fmt[id] || '') + (/^\d{4}-\d\d-\d\d$/.test(st.cells[id] || '') ? 'd' : '');
        td.textContent = editing && id === sel ? inp.value : show(v, f);
        td.className = (typeof v === 'number' ? 'num ' : '') + (f.includes('b') || (def.rows && id.slice(1) === '1' && !def.fmtbar) ? 'bold ' : '') + (id === sel ? 'sel ' : '') + (st.cells[id]?.[0] === '=' && /^(#[A-Z]|Error|Circular)/.test(v) ? 'err' : '');
      }
      name.textContent = sel;
      if (!editing) inp.value = st.cells[sel] ?? '';
    }
    function commit(move) {
      if (editing) {
        let v = inp.value.trim();
        if (v[0] === '=') { v = v.split(/("[^"]*")/).map((p, i) => i % 2 ? p : p.toUpperCase()).join(''); const open = (v.match(/\(/g) || []).length - (v.match(/\)/g) || []).length; if (open > 0) v += ')'.repeat(open); }
        if (v !== (st.cells[sel] ?? '')) { snap(); st.cells[sel] = v; emit(); }
      }
      editing = false; ins = null;
      if (move) go(move); else draw();
    }
    function go([dc, dr]) { const c = cols.indexOf(sel[0]) + dc, r = +sel.slice(1) + dr; if (cols[c] && r >= 1 && r <= rows) sel = cols[c] + r; draw(); }
    function putRef(text) {
      const s = ins ? ins[0] : inp.selectionStart, e = ins ? ins[1] : inp.selectionEnd;
      inp.value = inp.value.slice(0, s) + text + inp.value.slice(e); ins = [s, s + text.length];
      inp.setSelectionRange(ins[1], ins[1]); draw();
    }
    const pointing = () => editing && inp.value[0] === '=' && (ins || /[=(,:+\-*/^&<>]\s*$/.test(inp.value.slice(0, inp.selectionStart)));
    root.querySelector('tbody').addEventListener('pointerdown', e => {
      const td = e.target.closest('td'); if (!td) return;
      if (pointing()) { e.preventDefault(); drag = td.dataset.c; putRef(drag); inp.focus({ preventScroll: true }); return; }
      if (editing) commit();
      sel = td.dataset.c; draw(); td.focus({ preventScroll: true });
    });
    root.addEventListener('pointermove', e => {
      if (!drag) return; const td = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('td[data-c]');
      if (td && root.contains(td)) putRef(td.dataset.c === drag ? drag : drag + ':' + td.dataset.c);
    });
    for (const ev of ['pointerup', 'pointercancel']) root.addEventListener(ev, () => { drag = null; });
    root.querySelector('tbody').addEventListener('dblclick', () => { editing = true; inp.focus(); });
    root.querySelector('tbody').addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
    inp.addEventListener('focus', () => { editing = true; draw(); });
    inp.addEventListener('input', () => { editing = true; ins = null; draw(); });
    inp.addEventListener('blur', () => { setTimeout(() => { if (editing && !drag && document.activeElement !== inp) commit(); }, 120); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); commit([0, 1]); $c(sel).focus({ preventScroll: true }); }
      else if (e.key === 'Escape') { editing = false; inp.blur(); draw(); }
    });
    root.querySelector('tbody').addEventListener('keydown', e => {
      const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], Enter: [0, 1] }[e.key];
      if (mv) { e.preventDefault(); go(mv); $c(sel).focus({ preventScroll: true }); }
      else if (e.key === 'F2') { e.preventDefault(); inp.focus(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); snap(); st.cells[sel] = ''; emit(); draw(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); act('undo'); }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); inp.focus(); inp.value = e.key; inp.setSelectionRange(1, 1); draw(); }
    });
    function act(x) {
      if (x === 'ok') { commit([0, 1]); return; }
      if (editing) commit();
      const r = +sel.slice(1), f = st.fmt[sel] || '';
      if (x === 'undo') { const u = undo.pop(); if (u) [st.cells, st.fmt] = JSON.parse(u); }
      else if (x === 'reset') { snap(); st.cells = { ...def.cells }; st.fmt = { ...def.fmt }; }
      else if (x === 'fill') { if (r < rows) { snap(); const nx = sel[0] + (r + 1), v = st.cells[sel] ?? ''; st.cells[nx] = v[0] === '=' ? shift(v) : v; if (f) st.fmt[nx] = f; sel = nx; } }
      else if (x === 'right') { const nx = cols[cols.indexOf(sel[0]) + 1]; if (nx) { snap(); const v = st.cells[sel] ?? ''; st.cells[nx + r] = v[0] === '=' ? shift(v, 0, 1) : v; if (f) st.fmt[nx + r] = f; sel = nx + r; } }
      else if (x === 'az' || x === 'za') {
        snap(); const c = sel[0], list = [];
        for (let i = 2; i <= rows; i++) list.push(cols.map(k => st.cells[k + i] ?? ''));
        const k = cols.indexOf(c);
        list.sort((a, b) => (isNum(a[k]) && isNum(b[k]) ? a[k] - b[k] : a[k].localeCompare(b[k])) * (x === 'az' ? 1 : -1));
        list.forEach((row, i) => row.forEach((v, j) => { st.cells[cols[j] + (i + 2)] = v; }));
      } else { snap(); const other = x === 'b' ? '' : x === '$' ? '%' : '$'; st.fmt[sel] = f.includes(x) ? f.replace(x, '') : (other ? f.replace(other, '') : f) + x; }
      emit(); draw();
    }
    root.querySelector('.xl').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) act(b.dataset.x); });
    draw();
    return { st, select: id => { if (editing) commit(); sel = id; draw(); }, commit: () => editing && commit() };
  }
  return { mount, check };
})();
