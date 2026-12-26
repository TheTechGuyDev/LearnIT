// Short names used by the content files. See tools/AUTHORING.md.
window.MC = {}; window.TM = {};
window.M = (k, m) => { MC[k] = m; };
{
const g = window;
g.C = (say, t, ...cards) => ({ kind: 'cards', t, cards, say });            // cards that appear one by one
g.T = (say, big, sub, bg) => ({ kind: 'title', big, sub, bg, say });       // full-screen title
g.Q = (say, t, ...cards) => ({ kind: 'cards', t, cards, say, bg: 'amber', wait: 2.6 }); // pause and think
g.S = (say, o) => ({ kind: 'sheet', say, ...o });                          // the animated sheet
g.B = (say, t, bars) => ({ kind: 'bars', t, bars, say });                  // horizontal bars
g.X = (say, code, out, o) => ({ kind: 'x', say, code, out, ...o });        // code that types itself, then its result table
g.D = (say, t, out, hl) => ({ kind: 'x', say, t, out, hl });               // a table on its own
g.G = (say, t, gr) => ({ kind: 'graph', say, t, g: gr });                  // a chart
g.H = (h, s) => ({ h, ...s });                                             // starts a named section
const head = g.head = (...c) => Object.fromEntries(c.map(x => [x, 'h']));
// Repeatable "random" numbers for practice files.
g.rnd = seed => () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };

// 'Item,Cost|Rent,500' becomes { A1: 'Item', B1: 'Cost', A2: 'Rent', B2: '500' }.
const cells = t => Object.fromEntries(t.split('|').flatMap((r, y) => r.split(',').map((v, x) => [String.fromCharCode(65 + x) + (y + 1), v.trim()])).filter(c => c[1] !== ''));
const wide = t => Math.max(...t.split('|').map(r => r.split(',').length)), LET = 'ABCDEFGHIJKL';
const heads = c => head(...Object.keys(c).filter(k => /^[A-Z]1$/.test(k)));
function show(v, f = '') {
  if (v === true || v === false) return String(v).toUpperCase(); if (typeof v !== 'number') return String(v ?? '');
  const n = +(f.match(/\d/)?.[0] ?? (f[0] === '%' ? 0 : 2)), num = x => Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: f.match(/\d/) ? n : 0, maximumFractionDigits: n });
  if (f[0] === 'd') return Calc.date(v); if (f[0] === '$') return (v < 0 ? '-' : '') + '$' + num(v); if (f[0] === '%') return +(v * 100).toFixed(n) + '%'; if (f[0] === ',') return (v < 0 ? '-' : '') + num(v); return String(+v.toFixed(f.match(/\d/) ? n : 2));
}
// Works out every formula in a sheet animation, so the scripts only hold the formulas.
function sheetVideo(v) {
  if (v.data !== undefined) { v.cells = cells(v.data); v.fmt = { ...heads(v.cells), ...v.fmt }; v.cols ??= LET.slice(0, wide(v.data)); v.rows ??= v.data.split('|').length + 1; }
  let raw = { ...v.cells }, nf = { ...v.nf }, f = {}, names = v.names || {}; const cols = [...(v.cols || '')];
  const all = () => { const cx = Calc.context(raw, names), o = {}; for (const c of cols) for (let r = 1; r <= v.rows; r++) { const id = c + r, x = Calc.calc(raw, id, names, cx); if (x !== '' || raw[id]) o[id] = show(typeof x === 'number' && !(id in nf) && !(c in nf) && raw[id]?.[0] !== '=' && raw[id] && !/^\d{4}-/.test(raw[id]) ? raw[id] : x, r === 1 ? '' : nf[id] ?? nf[c] ?? (/^\d{4}-\d\d-\d\d$/.test(raw[id] || '') ? 'd' : '')); } return o; };
  let shown = all(); v.f0 = Object.fromEntries(Object.entries(raw).filter(x => x[1][0] === '=')); v.cells = { ...shown };
  for (const p of v.steps) {
    if (typeof p.reset === 'string') p.reset = cells(p.reset); if (p.reset) { raw = { ...p.reset }; shown = {}; }
    if (p.nf) Object.assign(nf, p.nf); if (p.names) Object.assign(names, p.names);
    const before = { ...shown }, set = { ...p.set }; Object.assign(raw, p.set);
    if (p.set || p.reset || p.nf || p.names) { const now = all(); p.f = { ...p.f, ...Object.fromEntries(Object.entries({ ...p.reset, ...set }).filter(x => String(x[1])[0] === '=')) }; if (p.reset) p.reset = { ...now }; const ch = { ...set }; for (const k of new Set([...Object.keys(now), ...Object.keys(before)])) if (now[k] !== before[k]) ch[k] = now[k] ?? ''; for (const k in ch) ch[k] = now[k] ?? ''; for (const k in raw) if (k in ch && raw[k][0] === '=') p.f[k] = raw[k]; if (!p.reset) p.set = ch; shown = now; }
    if (p.type) { const [c, t] = p.type; raw[c] = t; const now = all(); p.type = [c, t, now[c] ?? '']; const ch = {}; for (const k of new Set([...Object.keys(now), ...Object.keys(shown)])) if (k !== c && now[k] !== shown[k]) ch[k] = now[k] ?? ''; p.after = ch; shown = now; }
    if (p.down) { const [a, b] = p.down.split(':'), list = []; const right = a.slice(1) === b.slice(1); const ids = right ? cols.slice(cols.indexOf(a[0]) + 1, cols.indexOf(b[0]) + 1).map(c => c + a.slice(1)) : Array.from({ length: +b.slice(1) - +a.slice(1) }, (_, i) => a[0] + (+a.slice(1) + i + 1)); ids.forEach((id, i) => { raw[id] = raw[a]?.[0] === '=' ? Calc.shift(raw[a], right ? 0 : i + 1, right ? i + 1 : 0) : raw[a]; }); const now = all(); ids.forEach(id => list.push([id, now[id] ?? '', raw[id][0] === '=' ? raw[id] : undefined])); p.fill = list; p.sel = p.down; p.after = {}; for (const k in now) if (now[k] !== shown[k] && !ids.includes(k)) p.after[k] = now[k]; shown = now; }
  }
}
g.prepare = k => {
  const m = MC[k], t = TM[k]; if (m.ready) return m; m.ready = true;
  const prac = p => { if (p?.data !== undefined) { p.cells = cells(p.data); p.cols ??= LET.slice(0, wide(p.data)); p.rows ??= p.data.split('|').length; } };
  m.lessons.forEach((l, i) => { if (k > 1) sheetVideo(l.video); l.video.steps.forEach((s, j) => { if (s.out === 1) s.out = t?.out?.[i]?.[j] || [['']]; }); prac(l.practice); });
  prac(m.project); prac(m.final); return m;
};
}
