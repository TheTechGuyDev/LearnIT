// Mini spreadsheet for practicals: a small formula engine, a tap-friendly grid and task checking.
window.Sheet = (() => {
  const FN = {
    SUM: a => a.reduce((x, y) => x + y, 0), COUNT: a => a.length,
    AVERAGE: a => { if (!a.length) throw '#DIV/0!'; return a.reduce((x, y) => x + y, 0) / a.length; },
    MIN: a => a.length ? Math.min(...a) : 0, MAX: a => a.length ? Math.max(...a) : 0
  };
  const isNum = v => v !== '' && v != null && !isNaN(String(v).replace(/,/g, ''));
  const range = (a, b) => {
    const p = r => [r.charCodeAt(0), +r.slice(1)], [c1, r1] = p(a), [c2, r2] = p(b), out = [];
    for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) out.push(String.fromCharCode(c) + r);
    return out;
  };
  // Value of a cell: number, text or ''. Throws an Excel-style error string.
  function value(cells, id, seen = []) {
    const raw = cells[id] ?? '';
    if (seen.includes(id)) throw 'Circular';
    if (raw[0] === '=' && raw.length > 1) return evaluate(cells, raw, [...seen, id]);
    if (/^-?[\d.,]+%$/.test(raw)) return parseFloat(raw.replace(/,/g, '')) / 100;
    return isNum(raw) ? +String(raw).replace(/,/g, '') : raw;
  }
  function evaluate(cells, f, seen) {
    const src = f.slice(1).toUpperCase().replace(/\$/g, '');
    const tok = src.match(/\s+|\d+\.?\d*|\.\d+|[A-Z]+\d+|[A-Z]+|[-+*/^%(),:]|./g).filter(t => t.trim());
    let i = 0;
    const eat = t => { if (tok[i] !== t) throw 'Error'; i++; };
    const num = v => { if (v === '') return 0; if (typeof v !== 'number') throw '#VALUE!'; return v; };
    const ref = t => /^[A-Z]\d+$/.test(t || '');
    function args(name) {
      const nums = []; let count = 0;
      do {
        if (ref(tok[i]) && (tok[i + 1] === ':' || tok[i + 1] === ',' || tok[i + 1] === ')')) {
          let list = [tok[i++]];
          if (tok[i] === ':') { i++; if (!ref(tok[i])) throw 'Error'; list = range(list[0], tok[i++]); }
          for (const id of list) { const v = value(cells, id, seen); if (v !== '') count++; if (typeof v === 'number') nums.push(v); }
        } else { nums.push(num(expr())); count++; }
      } while (tok[i] === ',' && ++i);
      eat(')');
      return name === 'COUNTA' ? count : FN[name](nums);
    }
    function atom() {
      const t = tok[i];
      if (t === undefined) throw 'Error';
      if (t === '-') { i++; return -num(atom()); }
      if (t === '+') { i++; return num(atom()); }
      if (t === '(') { i++; const v = expr(); eat(')'); return v; }
      if (/^[\d.]/.test(t)) { i++; return +t; }
      if (ref(t)) { i++; if (tok[i] === ':') throw '#VALUE!'; return value(cells, t, seen); }
      if (/^[A-Z]+$/.test(t)) { i++; if (!(t in FN) && t !== 'COUNTA') throw '#NAME?'; eat('('); return args(t); }
      throw 'Error';
    }
    const post = () => { let v = atom(); while (tok[i] === '%') { i++; v = num(v) / 100; } return v; };
    const pow = () => { let v = post(); while (tok[i] === '^') { i++; v = num(v) ** num(post()); } return v; };
    const mul = () => { let v = pow(); while (tok[i] === '*' || tok[i] === '/') { const o = tok[i++], b = num(pow()); if (o === '/' && !b) throw '#DIV/0!'; v = o === '*' ? num(v) * b : num(v) / b; } return v; };
    function expr() { let v = mul(); while (tok[i] === '+' || tok[i] === '-') { const o = tok[i++], b = num(mul()); v = o === '+' ? num(v) + b : num(v) - b; } return v; }
    const v = expr();
    if (i < tok.length) throw 'Error';
    return v === '' ? 0 : v;
  }
  const calc = (cells, id) => { try { return value(cells, id); } catch (e) { return typeof e === 'string' ? e : 'Error'; } };
  const shift = f => f.replace(/(\$?[A-Za-z])(\$?)(\d+)/g, (m, c, d, r) => d ? m : c + (+r + 1));
  function show(v, fmt = '') {
    if (typeof v !== 'number') return v;
    if (fmt.includes('$')) return (v < 0 ? '-' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (fmt.includes('%')) return +(v * 100).toFixed(1) + '%';
    return String(+v.toFixed(4));
  }
  // A formula passes if it matches the model formula on this data AND on changed data, so typed-in answers fail.
  function sameFormula(cells, id, eq) {
    const raw = cells[id] || '';
    if (raw[0] !== '=' || !/[A-Za-z]\d/.test(raw)) return false;
    const test = set => { const a = calc(set, id), b = calc({ ...set, _: eq }, '_'); return typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6; };
    if (!test(cells)) return false;
    return [1, 2, 3].every(k => {
      const alt = { ...cells }; let n = 0;
      for (const c of Object.keys(alt).sort()) if (isNum(alt[c])) alt[c] = String(+alt[c] + ((++n * 7919 * k) % 97) + k);
      return test(alt);
    });
  }
  function check(task, st) {
    if (task.order) return task.order.every((v, i) => st.cells[task.col + (i + 2)] === v) && st.intact();
    return [['c', 'is', 'eq', 'fmt'], ['c2', 'is2', 'eq2', 'fmt2'], ['c3', 'is3', 'eq3', 'fmt3']].every(([c, is, eq, fm]) => {
      const id = task[c]; if (!id) return true;
      if (task[is] != null && String(st.cells[id] ?? '').trim().toLowerCase() !== task[is].toLowerCase()) return false;
      if (task[eq] && !sameFormula(st.cells, id, task[eq])) return false;
      return !task[fm] || (st.fmt[id] || '').includes(task[fm]);
    });
  }

  function mount(root, def, saved, onChange) {
    const cols = [...def.cols], rows = def.rows;
    const st = { cells: { ...def.cells }, fmt: {}, ...(saved || {}) };
    const rowKey = r => cols.map(c => def.cells[c + r] || '').join('|'), orig = [];
    for (let r = 2; r <= rows; r++) orig.push(rowKey(r));
    st.intact = () => { const now = []; for (let r = 2; r <= rows; r++) now.push(cols.map(c => st.cells[c + r] || '').join('|')); return now.sort().join() === [...orig].sort().join(); };
    let sel = def.tasks[0].c || cols[0] + 2, editing = false, drag = null, undo = [], ins = null;
    root.innerHTML = `<div class="xl"><div class="xlbar"><b class="xlname"></b><input class="fld" aria-label="Contents of the selected cell" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button class="btn sm" data-x="ok">Enter</button></div>
      <div class="xltools">${def.fmtbar ? '<button data-x="b" aria-label="Bold"><b>B</b></button><button data-x="$" aria-label="Currency">$</button><button data-x="%" aria-label="Percent">%</button>' : ''}${def.fill ? '<button data-x="fill">Copy down</button>' : ''}${def.sort ? '<button data-x="az">A to Z</button><button data-x="za">Z to A</button>' : ''}<button data-x="undo">Undo</button><button data-x="reset">Start again</button></div>
      <table class="grid"><thead><tr><th></th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: rows }, (_, i) => `<tr><th>${i + 1}</th>${cols.map(c => `<td data-c="${c}${i + 1}" tabindex="-1"></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const inp = root.querySelector('input'), name = root.querySelector('.xlname'), $c = id => root.querySelector(`[data-c="${id}"]`);
    const snap = () => { undo.push(JSON.stringify([st.cells, st.fmt])); if (undo.length > 40) undo.shift(); };
    const emit = () => onChange({ cells: st.cells, fmt: st.fmt });
    function draw() {
      for (const td of root.querySelectorAll('td')) {
        const id = td.dataset.c, v = calc(st.cells, id), f = st.fmt[id] || '';
        td.textContent = editing && id === sel ? inp.value : show(v, f);
        td.className = (typeof v === 'number' ? 'num ' : '') + (f.includes('b') || (def.rows && id.slice(1) === '1' && !def.fmtbar) ? 'bold ' : '') + (id === sel ? 'sel ' : '') + (/^(#|Error|Circular)/.test(v) ? 'err' : '');
      }
      name.textContent = sel;
      if (!editing) inp.value = st.cells[sel] ?? '';
    }
    function commit(move) {
      if (editing) {
        let v = inp.value.trim();
        if (v[0] === '=') { v = v.replace(/[a-z]+/g, m => m.toUpperCase()); const open = (v.match(/\(/g) || []).length - (v.match(/\)/g) || []).length; if (open > 0) v += ')'.repeat(open); }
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
    const pointing = () => editing && inp.value[0] === '=' && (ins || /[=(,:+\-*/^]\s*$/.test(inp.value.slice(0, inp.selectionStart)));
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
      else if (x === 'reset') { snap(); st.cells = { ...def.cells }; st.fmt = {}; }
      else if (x === 'fill') { if (r < rows) { snap(); const nx = sel[0] + (r + 1), v = st.cells[sel] ?? ''; st.cells[nx] = v[0] === '=' ? shift(v) : v; if (f) st.fmt[nx] = f; sel = nx; } }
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
  return { mount, check, calc, shift, sameFormula };
})();
