// SQL practice: a real SQLite database in the browser (lib/sql-wasm), a query box and task checking.
window.SqlPad = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const script = src => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  let lib; const load = () => lib ??= script('lib/sql-wasm.js').then(() => initSqlJs({ locateFile: f => 'lib/' + f })).catch(e => { lib = null; throw e; });
  const last = r => r.length ? r.at(-1) : null;
  const cell = v => typeof v === 'number' ? +v.toFixed(6) : v;
  // Same rows and values. Column names do not matter; row order matters only if the task asks for one.
  function same(a, b, order) { if (!a || !b) return !a && !b; if (a.values.length !== b.values.length || (a.columns.length !== b.columns.length)) return false; const k = r => { const x = r.values.map(v => JSON.stringify(v.map(cell))); return (order ? x : x.sort()).join('\n'); }; return k(a) === k(b); }
  const clean = q => q.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim();
  // A fresh copy of the database with the finished steps of this practical already applied.
  function make(SQL, def, upto) { const db = new SQL.Database(); db.run(DBS[def.db]); if (def.setup) db.run(def.setup); def.tasks.slice(0, upto).forEach(t => { if (t.probe) db.run(t.sql); }); return db; }
  function check(SQL, def, i, q) {
    const t = def.tasks[i]; if (!clean(q)) return { msg: 'Write a query first.' };
    const a = make(SQL, def, i), b = make(SQL, def, i);
    try {
      let out; try { out = last(a.exec(q)); } catch (e) { return { err: e.message }; }
      const want = last(b.exec(t.sql)); if (t.probe) { let p; try { p = last(a.exec(t.probe)); } catch (e) { return { out, msg: 'Not yet. ' + e.message + '.' }; } return { out, ok: same(p, last(b.exec(t.probe)), true) }; }
      if (t.use && ![].concat(t.use).every(u => clean(q).toUpperCase().includes(u.toUpperCase()))) return { out, msg: `This task is about ${[].concat(t.use).join(' and ')}. Use it in your query.` };
      if (!/\b(FROM|WITH)\b/i.test(clean(q)) && /\bFROM\b/i.test(t.sql)) return { out, msg: 'Read the answer from the table with FROM.' };
      if (same(out, want, /ORDER BY[^)]*$/i.test(t.sql))) return { out, ok: true };
      const w = want?.values.length ?? 0, n = out?.values.length ?? 0;
      return { out, msg: out && want && out.columns.length !== want.columns.length ? `Not yet. Your result has ${out.columns.length} column${out.columns.length === 1 ? '' : 's'}, but the task needs ${want.columns.length}.` : n !== w ? `Not yet. Your result has ${n} row${n === 1 ? '' : 's'}, but the task needs ${w}.` : same(out, want) ? 'Nearly. The rows are right, but the order is not.' : 'Not yet. The number of rows is right, but some values are different.' };
    } finally { a.close(); b.close(); }
  }
  const table = r => !r ? '<p class="small">Done. This statement does not return any rows.</p>' : `<div class="scroll"><table class="rt"><thead><tr>${r.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.values.slice(0, 50).map(v => `<tr>${v.map(x => `<td class="${typeof x === 'number' ? 'num' : ''}">${x === null ? '<i>NULL</i>' : esc(cell(x))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${r.values.length > 50 ? `<p class="small">Showing 50 of ${r.values.length} rows.</p>` : !r.values.length ? '<p class="small">No rows match.</p>' : `<p class="small">${r.values.length} row${r.values.length === 1 ? '' : 's'}</p>`}`;
  async function mount(root, def, saved, onChange, step) {
    root.innerHTML = '<p class="small" role="status">Loading the database...</p>'; let SQL;
    try { SQL = await load(); } catch { root.innerHTML = '<p class="need">The database could not load. Check your connection, then open this page again.</p>'; return null; }
    const db0 = make(SQL, def, 0), names = last(db0.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite%' ORDER BY rowid")).values.map(x => x[0]).filter(n => !def.tables || def.tables.includes(n));
    root.innerHTML = `<div class="sqlp"><p class="small">Tables. Tap one to see its rows.</p><div class="tbls">${names.map(n => `<button data-tb="${n}"><b>${n}</b> <small>${db0.exec(`PRAGMA table_info(${n})`)[0].values.map(c => c[1]).join(', ')}</small></button>`).join('')}</div><textarea class="fld code" rows="5" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Your SQL query" placeholder="SELECT ...">${esc(saved?.q || '')}</textarea><div class="xltools"><button class="btn sm" data-run>Run</button><small>or Ctrl + Enter</small></div><div class="out" role="status"></div></div>`;
    db0.close(); const ta = root.querySelector('textarea'), out = root.querySelector('.out');
    const show = r => { out.innerHTML = r.err ? `<p class="need">${esc(r.err)}</p>` : table(r.out); };
    const run = q => { const db = make(SQL, def, step()); try { const r = db.exec(q); show({ out: last(r) }); } catch (e) { show({ err: e.message }); } finally { db.close(); } };
    ta.oninput = () => onChange({ q: ta.value });
    ta.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(ta.value); } };
    root.querySelector('.sqlp').onclick = e => { const t = e.target.closest('[data-tb]'); if (t) run(`SELECT * FROM ${t.dataset.tb}`); else if (e.target.closest('[data-run]')) clean(ta.value) ? run(ta.value) : show({ err: 'Write a query first.' }); };
    return { check: i => { const r = check(SQL, def, i, ta.value); if (r.out !== undefined || r.err) show(r); return r; }, get q() { return ta.value; }, clear: () => { ta.value = ''; onChange({ q: '' }); } };
  }
  return { mount, load, check, make, last, same };
})();
