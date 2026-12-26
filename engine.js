// Formula engine for the practice sheets. Works out Excel formulas, including ones that spill into several cells.
window.Calc = (() => {
  const isNum = v => v !== '' && v != null && !isNaN(String(v).replace(/,/g, ''));
  const L2N = c => [...c].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0), N2L = n => { let s = ''; while (n) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = (n - 1) / 26 | 0; } return s; };
  const serial = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5) + 25569, undate = n => new Date((Math.floor(n) - 25569) * 864e5);
  const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), DAY = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
  const MONL = 'January February March April May June July August September October November December'.split(' ');
  const parse = raw => {
    if (/^-?[\d.,]+%$/.test(raw)) return parseFloat(raw.replace(/,/g, '')) / 100;
    if (/^\d{4}-\d\d-\d\d$/.test(raw)) return serial(+raw.slice(0, 4), +raw.slice(5, 7), +raw.slice(8));
    if (/^\$-?[\d,.]+$/.test(raw)) return +raw.replace(/[$,]/g, '');
    if (/^true$/i.test(raw)) return true; if (/^false$/i.test(raw)) return false;
    return isNum(raw) ? +String(raw).replace(/,/g, '') : raw;
  };
  const date = n => { const d = undate(n); return `${d.getUTCDate()}-${MON[d.getUTCMonth()]}-${d.getUTCFullYear()}`; };

  /* ---- reading a formula ---- */
  const TOK = /\s+|"(?:[^"]|"")*"|\d+\.?\d*(?:E[+-]?\d+)?|\.\d+|\$?[A-Z]{1,2}\$?\d+(?![\w.(])|[A-Z_][A-Z0-9_.]*|<=|>=|<>|[-+*/^%(),:&=<>#{};]|./gi;
  function ast(f) {
    const tok = f.slice(1).match(TOK).filter(t => t.trim()).map(t => t[0] === '"' ? t : t.toUpperCase()); let i = 0;
    const eat = t => { if (tok[i] !== t) throw 'Error'; i++; }, isRef = t => /^\$?[A-Z]{1,2}\$?\d+$/.test(t || '');
    const list = end => { const a = []; if (tok[i] === end) { i++; return a; } for (;;) { a.push(tok[i] === ',' || tok[i] === end ? ['v', ''] : cmp()); if (tok[i] === ',') { i++; if (tok[i] === end) { a.push(['v', '']); i++; return a; } continue; } eat(end); return a; } };
    function atom() {
      const t = tok[i++]; if (t === undefined) throw 'Error'; let n;
      if (t === '-') return ['neg', atom()]; if (t === '+') return atom();
      if (t === '(') { n = cmp(); eat(')'); }
      else if (t[0] === '"') { if (t.length < 2 || t.at(-1) !== '"') throw 'Error'; n = ['v', t.slice(1, -1).replace(/""/g, '"')]; }
      else if (/^[\d.]/.test(t)) n = ['v', +t];
      else if (t === '{') { const rows = [[]]; for (;;) { let s = 1; if (tok[i] === '-') { s = -1; i++; } const x = tok[i++]; rows.at(-1).push(x[0] === '"' ? x.slice(1, -1) : +x * s); const e = tok[i++]; if (e === '}') break; if (e === ';') rows.push([]); else if (e !== ',') throw 'Error'; } n = ['v', rows]; }
      else if (isRef(t)) { const a = t.replace(/\$/g, ''); if (tok[i] === ':') { i++; if (!isRef(tok[i])) throw 'Error'; n = ['rng', a, tok[i++].replace(/\$/g, '')]; } else if (tok[i] === '#') { i++; n = ['spill', a]; } else n = ['ref', a]; }
      else if (/^[A-Z_]/.test(t)) { if (tok[i] === '(') { i++; n = ['fn', t, list(')')]; } else n = t === 'TRUE' ? ['v', true] : t === 'FALSE' ? ['v', false] : ['name', t]; }
      else throw 'Error';
      while (tok[i] === '(' && n[0] === 'fn') { i++; n = ['call', n, list(')')]; }
      return n;
    }
    const post = () => { let n = atom(); while (tok[i] === '%') { i++; n = ['bin', '/', n, ['v', 100]]; } return n; };
    const lvl = (next, ops) => () => { let n = next(); while (ops.includes(tok[i])) { const o = tok[i++]; n = ['bin', o, n, next()]; } return n; };
    function pow() { return lvl(post, ['^'])(); }
    const cmp = lvl(lvl(lvl(lvl(pow, ['*', '/']), ['+', '-']), ['&']), ['=', '<>', '<', '>', '<=', '>=']);
    const n = cmp(); if (i < tok.length) throw 'Error'; return n;
  }
  const memo = new Map(), tree = f => { let t = memo.get(f); if (t === undefined) { try { t = ast(f); } catch { t = null; } memo.set(f, t); } if (!t) throw 'Error'; return t; };

  /* ---- working it out ---- */
  const arr = v => Array.isArray(v), grid = v => arr(v) ? v : [[v]], flat = v => grid(v).flat();
  const num = v => { if (arr(v)) v = v[0][0]; if (v === '') return 0; if (v === true) return 1; if (v === false) return 0; if (typeof v === 'number') return v; if (isNum(v)) return +v; const d = parse(String(v)); if (typeof d === 'number') return d; throw '#VALUE!'; };
  const txt = v => { if (arr(v)) v = v[0][0]; return v === true ? 'TRUE' : v === false ? 'FALSE' : typeof v === 'number' ? String(+v.toFixed(10)) : v; };
  const bool = v => { if (arr(v)) v = v[0][0]; if (typeof v === 'string') { if (v === '') return false; throw '#VALUE!'; } return !!v; };
  const rank = v => typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2;
  const cmpv = (a, b) => { if (a === '' && typeof b === 'number') a = 0; if (b === '' && typeof a === 'number') b = 0; if (rank(a) !== rank(b)) return rank(a) - rank(b); if (typeof a === 'string') { a = a.toLowerCase(); b = b.toLowerCase(); } return a < b ? -1 : a > b ? 1 : 0; };
  const OPS = { '+': (a, b) => num(a) + num(b), '-': (a, b) => num(a) - num(b), '*': (a, b) => num(a) * num(b), '/': (a, b) => { const d = num(b); a = num(a); if (!d) throw '#DIV/0!'; return a / d; }, '^': (a, b) => num(a) ** num(b), '&': (a, b) => txt(a) + txt(b), '=': (a, b) => cmpv(a, b) === 0, '<>': (a, b) => cmpv(a, b) !== 0, '<': (a, b) => cmpv(a, b) < 0, '>': (a, b) => cmpv(a, b) > 0, '<=': (a, b) => cmpv(a, b) <= 0, '>=': (a, b) => cmpv(a, b) >= 0 };
  const each = (f, ...v) => { if (!v.some(arr)) return f(...v); const g = v.map(grid), R = Math.max(...g.map(x => x.length)), K = Math.max(...g.map(x => x[0].length)); return Array.from({ length: R }, (_, r) => Array.from({ length: K }, (_, c) => f(...g.map(x => { const row = x[x.length === 1 ? 0 : r]; const y = row?.[row.length === 1 ? 0 : c]; if (y === undefined) throw '#N/A'; return y; })))); };
  const nums = a => a.flatMap(v => arr(v) ? v.flat().filter(x => typeof x === 'number') : [num(v)]);
  // "Criteria" as SUMIFS and COUNTIFS use them: a value, ">50", "<>North" or "A*".
  function crit(c) {
    if (arr(c)) c = c[0][0]; if (typeof c !== 'string') return x => x !== '' && cmpv(x, c) === 0;
    const m = c.match(/^(<=|>=|<>|=|<|>)?(.*)$/s), o = m[1] || '=', v = parse(m[2]);
    if (typeof v === 'string' && /[*?]/.test(v)) { const re = new RegExp('^' + v.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i'); return x => re.test(txt(x)) === (o === '='); }
    return x => o === '=' ? cmpv(x, v) === 0 : o === '<>' ? cmpv(x, v) !== 0 : rank(x) === rank(v) && x !== '' && OPS[o](x, v);
  }
  const ifs = (pairs, vals) => { const keys = []; for (let i = 0; i < pairs.length; i += 2) keys.push([flat(pairs[i]), crit(pairs[i + 1])]); const n = keys[0][0].length; if (keys.some(k => k[0].length !== n) || (vals && vals.length !== n)) throw '#VALUE!'; const out = []; for (let r = 0; r < n; r++) if (keys.every(([k, t]) => t(k[r]))) out.push(vals ? vals[r] : 1); return out; };
  const mean = a => { if (!a.length) throw '#DIV/0!'; return a.reduce((x, y) => x + y, 0) / a.length; };
  const vari = (a, s) => { if (a.length - s < 1) throw '#DIV/0!'; const m = mean(a); return a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - s); };
  const pct = (a, p) => { a = [...a].sort((x, y) => x - y); const k = (a.length - 1) * p, f = Math.floor(k); return a[f] + (k - f) * ((a[f + 1] ?? a[f]) - a[f]); };
  const pairs = (y, x) => { const a = flat(y), b = flat(x), out = []; a.forEach((v, i) => { if (typeof v === 'number' && typeof b[i] === 'number') out.push([b[i], v]); }); return out; };
  const line = p => { const mx = mean(p.map(q => q[0])), my = mean(p.map(q => q[1])); let sxy = 0, sxx = 0, syy = 0; for (const [x, y] of p) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; } return { b: sxy / sxx, a: my - sxy / sxx * mx, r: sxy / Math.sqrt(sxx * syy) }; };
  const cdf = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), p = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t * (.31938153 + t * (-.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; };
  const inv = p => { let a = -10, b = 10; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (cdf(m) < p) a = m; else b = m; } return (a + b) / 2; };
  const round = (x, n = 0) => { const k = 10 ** n; return Math.sign(x) * Math.round(Math.abs(x) * k + 1e-9) / k; };
  const lookup = (v, list, mode = 0) => { if (arr(v)) v = v[0][0]; if (!mode) { const i = typeof v === 'string' && /[*?]/.test(v) ? list.findIndex(crit(v)) : list.findIndex(x => x !== '' && cmpv(x, v) === 0); if (i < 0) throw '#N/A'; return i; } let k = -1; list.forEach((x, i) => { if (x !== '' && rank(x) === rank(v) && (mode > 0 ? cmpv(x, v) <= 0 : cmpv(x, v) >= 0) && (k < 0 || (mode > 0 ? cmpv(x, list[k]) >= 0 : cmpv(x, list[k]) < 0))) k = i; }); if (k < 0) throw '#N/A'; return k; };
  const fmtText = (v, f) => { if (/[dy]|m{2,}/i.test(f)) { const d = undate(num(v)); return f.replace(/dddd|ddd|dd|d|mmmm|mmm|mm|m|yyyy|yy/gi, m => ({ dddd: DAY[d.getUTCDay()], ddd: DAY[d.getUTCDay()].slice(0, 3), dd: String(d.getUTCDate()).padStart(2, 0), d: d.getUTCDate(), mmmm: MONL[d.getUTCMonth()], mmm: MON[d.getUTCMonth()], mm: String(d.getUTCMonth() + 1).padStart(2, 0), m: d.getUTCMonth() + 1, yyyy: d.getUTCFullYear(), yy: String(d.getUTCFullYear()).slice(2) }[m.toLowerCase()])); } const p = f.includes('%'), dp = (f.split('.')[1] || '').replace(/[^0#]/g, '').length; return (f.includes('$') ? '$' : '') + (num(v) * (p ? 100 : 1)).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp, useGrouping: f.includes(',') }) + (p ? '%' : ''); };
  const one = f => (...a) => each(f, ...a), sorted = (rows, by, dir) => rows.map((r, i) => [r, by(r, i), i]).sort((a, b) => cmpv(a[1], b[1]) * dir || a[2] - b[2]).map(x => x[0]);
  const flip = m => m[0].map((_, c) => m.map(r => r[c]));
  const FN = {
    SUM: (...a) => nums(a).reduce((x, y) => x + y, 0), COUNT: (...a) => a.flatMap(flat).filter(x => typeof x === 'number').length, COUNTA: (...a) => a.flatMap(flat).filter(x => x !== '').length, COUNTBLANK: a => flat(a).filter(x => x === '').length,
    AVERAGE: (...a) => mean(nums(a)), MIN: (...a) => { a = nums(a); return a.length ? Math.min(...a) : 0; }, MAX: (...a) => { a = nums(a); return a.length ? Math.max(...a) : 0; },
    MEDIAN: (...a) => pct(nums(a), .5), 'MODE.SNGL': (...a) => { const m = new Map(); for (const x of nums(a)) m.set(x, (m.get(x) || 0) + 1); let b = null; for (const [k, n] of m) if (n > 1 && (b == null || n > m.get(b))) b = k; if (b == null) throw '#N/A'; return b; },
    'STDEV.S': (...a) => Math.sqrt(vari(nums(a), 1)), 'STDEV.P': (...a) => Math.sqrt(vari(nums(a), 0)), 'VAR.S': (...a) => vari(nums(a), 1), 'VAR.P': (...a) => vari(nums(a), 0),
    'PERCENTILE.INC': (a, p) => pct(nums([a]), num(p)), 'QUARTILE.INC': (a, q) => pct(nums([a]), num(q) / 4), LARGE: (a, k) => { const v = nums([a]).sort((x, y) => y - x)[num(k) - 1]; if (v === undefined) throw '#NUM!'; return v; }, SMALL: (a, k) => { const v = nums([a]).sort((x, y) => x - y)[num(k) - 1]; if (v === undefined) throw '#NUM!'; return v; },
    'RANK.EQ': (v, a, o = 0) => { v = num(v); return 1 + nums([a]).filter(x => num(o) ? x < v : x > v).length; },
    PRODUCT: (...a) => nums(a).reduce((x, y) => x * y, 1), SUMPRODUCT: (...a) => { const g = a.map(flat); return g[0].reduce((s, _, i) => s + g.reduce((p, x) => p * (typeof x[i] === 'number' ? x[i] : x[i] === true ? 1 : 0), 1), 0); },
    ROUND: one((x, n) => round(num(x), num(n))), ROUNDUP: one((x, n) => { const k = 10 ** num(n); return Math.sign(num(x)) * Math.ceil(Math.abs(num(x)) * k - 1e-9) / k; }), ROUNDDOWN: one((x, n) => { const k = 10 ** num(n); return Math.trunc(num(x) * k + 1e-9) / k; }), INT: one(x => Math.floor(num(x))), ABS: one(x => Math.abs(num(x))), SQRT: one(x => { if (num(x) < 0) throw '#NUM!'; return Math.sqrt(num(x)); }), MOD: one((a, b) => num(a) - num(b) * Math.floor(num(a) / num(b))), POWER: one((a, b) => num(a) ** num(b)), EXP: one(x => Math.exp(num(x))), LN: one(x => Math.log(num(x))),
    AND: (...a) => a.flatMap(flat).filter(x => x !== '').every(bool), OR: (...a) => a.flatMap(flat).filter(x => x !== '').some(bool), NOT: one(x => !bool(x)),
    SUMIF: (r, c, s) => ifs([r, c], flat(s ?? r)).filter(x => typeof x === 'number').reduce((x, y) => x + y, 0), SUMIFS: (s, ...p) => ifs(p, flat(s)).filter(x => typeof x === 'number').reduce((x, y) => x + y, 0), COUNTIF: (r, c) => arr(c) ? each(k => ifs([r, k]).length, c) : ifs([r, c]).length, COUNTIFS: (...p) => ifs(p).length, AVERAGEIF: (r, c, s) => mean(ifs([r, c], flat(s ?? r)).filter(x => typeof x === 'number')), AVERAGEIFS: (s, ...p) => mean(ifs(p, flat(s)).filter(x => typeof x === 'number')), MAXIFS: (s, ...p) => Math.max(0, ...ifs(p, flat(s)).filter(x => typeof x === 'number')), MINIFS: (s, ...p) => { const a = ifs(p, flat(s)).filter(x => typeof x === 'number'); return a.length ? Math.min(...a) : 0; },
    VLOOKUP: (v, t, c, m = true) => { c = num(c); t = grid(t); if (c < 1) throw '#VALUE!'; if (c > t[0].length) throw '#REF!'; return t[lookup(v, t.map(r => r[0]), bool(m) ? 1 : 0)][c - 1]; },
    HLOOKUP: (v, t, c, m = true) => { t = flip(grid(t)); return t[lookup(v, t.map(r => r[0]), bool(m) ? 1 : 0)][num(c) - 1]; },
    MATCH: (v, r, m = 1) => 1 + lookup(v, flat(r), num(m)), INDEX: (t, r, c) => { t = grid(t); r = r === undefined || r === '' ? 0 : num(r); c = c === undefined ? undefined : num(c); if (c === undefined) { if (t.length === 1) { c = r; r = 1; } else c = t[0].length === 1 ? 1 : 0; } if (r > t.length || c > t[0].length) throw '#REF!'; if (!r) return t.map(x => c ? [x[c - 1]] : x); return c ? t[r - 1][c - 1] : [t[r - 1]]; },
    XLOOKUP: (v, k, o, none, mode = 0) => { const f = x => { k = grid(k); const g = grid(o), tall = k.length > 1 || k[0].length === 1; let i; try { i = lookup(x, flat(k), num(mode) === -1 ? 1 : num(mode) === 1 ? -1 : 0); } catch (e) { if (none !== undefined && none !== '') return none; throw e; } const row = tall ? g[i] : g.map(r => r[i]); return row.length === 1 ? row[0] : tall ? [row] : row.map(z => [z]); }; return arr(v) && flat(v).length > 1 ? grid(v).map(r => r.map(f)) : f(arr(v) ? v[0][0] : v); },
    XMATCH: (v, r, m = 0) => 1 + lookup(v, flat(r), num(m) === -1 ? 1 : num(m) === 1 ? -1 : 0), CHOOSE: (i, ...a) => { const v = a[num(i) - 1]; if (v === undefined) throw '#VALUE!'; return v; },
    LEFT: one((t, n = 1) => txt(t).slice(0, num(n))), RIGHT: one((t, n = 1) => num(n) ? txt(t).slice(-num(n)) : ''), MID: one((t, s, n) => txt(t).substr(num(s) - 1, num(n))), LEN: one(t => txt(t).length), TRIM: one(t => txt(t).replace(/ +/g, ' ').replace(/^ | $/g, '')), UPPER: one(t => txt(t).toUpperCase()), LOWER: one(t => txt(t).toLowerCase()), PROPER: one(t => txt(t).toLowerCase().replace(/(^|[^a-z])([a-z])/g, (m, a, b) => a + b.toUpperCase())),
    SUBSTITUTE: one((t, a, b, n) => { let k = 0; return n === undefined ? txt(t).split(txt(a)).join(txt(b)) : txt(t).split(txt(a)).reduce((s, x) => s + (++k === num(n) ? txt(b) : txt(a)) + x); }), REPLACE: one((t, s, n, r) => txt(t).slice(0, num(s) - 1) + txt(r) + txt(t).slice(num(s) - 1 + num(n))), FIND: one((a, t, s = 1) => { const i = txt(t).indexOf(txt(a), num(s) - 1); if (i < 0) throw '#VALUE!'; return i + 1; }), SEARCH: one((a, t, s = 1) => { const i = txt(t).toLowerCase().indexOf(txt(a).toLowerCase(), num(s) - 1); if (i < 0) throw '#VALUE!'; return i + 1; }),
    CONCAT: (...a) => a.flatMap(flat).map(txt).join(''), TEXTJOIN: (d, skip, ...a) => a.flatMap(flat).filter(x => !bool(skip) || x !== '').map(txt).join(txt(d)), TEXTBEFORE: one((t, d) => { const i = txt(t).indexOf(txt(d)); if (i < 0) throw '#N/A'; return txt(t).slice(0, i); }), TEXTAFTER: one((t, d) => { const i = txt(t).indexOf(txt(d)); if (i < 0) throw '#N/A'; return txt(t).slice(i + txt(d).length); }), TEXTSPLIT: (t, d) => [txt(t).split(txt(d))], VALUE: one(t => { const v = parse(txt(t).trim()); if (typeof v !== 'number') throw '#VALUE!'; return v; }), TEXT: one((v, f) => fmtText(v, txt(f))),
    DATE: one((y, m, d) => serial(num(y), num(m), num(d))), YEAR: one(d => undate(num(d)).getUTCFullYear()), MONTH: one(d => undate(num(d)).getUTCMonth() + 1), DAY: one(d => undate(num(d)).getUTCDate()), WEEKDAY: one((d, t = 1) => { const w = undate(num(d)).getUTCDay(); return num(t) === 2 ? (w + 6) % 7 + 1 : w + 1; }), TODAY: () => { const d = new Date(); return serial(d.getFullYear(), d.getMonth() + 1, d.getDate()); }, EOMONTH: one((d, m) => { const x = undate(num(d)); return serial(x.getUTCFullYear(), x.getUTCMonth() + 2 + num(m), 0); }), EDATE: one((d, m) => { const x = undate(num(d)), last = undate(serial(x.getUTCFullYear(), x.getUTCMonth() + 2 + num(m), 0)).getUTCDate(); return serial(x.getUTCFullYear(), x.getUTCMonth() + 1 + num(m), Math.min(last, x.getUTCDate())); }), DAYS: one((a, b) => num(a) - num(b)),
    DATEDIF: one((a, b, u) => { const x = undate(num(a)), y = undate(num(b)); let m = (y.getUTCFullYear() - x.getUTCFullYear()) * 12 + y.getUTCMonth() - x.getUTCMonth(); if (y.getUTCDate() < x.getUTCDate()) m--; u = txt(u).toUpperCase(); return u === 'D' ? num(b) - num(a) : u === 'M' ? m : Math.floor(m / 12); }), NETWORKDAYS: one((a, b) => { let n = 0; for (let d = num(a); d <= num(b); d++) { const w = undate(d).getUTCDay(); if (w && w < 6) n++; } return n; }),
    ISBLANK: one(x => x === ''), ISNUMBER: one(x => typeof x === 'number'), ISTEXT: one(x => typeof x === 'string' && x !== ''),
    FILTER: (t, keep, none) => { t = grid(t); const k = grid(keep), tall = k.length === t.length; const out = tall ? t.filter((_, i) => bool(k[i][0])) : t.map(r => r.filter((_, i) => bool(k[0][i]))); if (!out.length || !out[0].length) { if (none !== undefined) return none; throw '#CALC!'; } return out; },
    SORT: (t, c = 1, d = 1) => sorted(grid(t), r => r[(c === '' ? 1 : num(c)) - 1], num(d)), SORTBY: (t, ...by) => { let rows = grid(t).map((r, i) => [i, r]); for (let k = by.length - (by.length % 2 ? 1 : 2); k >= 0; k -= 2) { const b = flat(by[k]); rows = sorted(rows, r => b[r[0]], by[k + 1] === undefined ? 1 : num(by[k + 1])); } return rows.map(r => r[1]); },
    UNIQUE: t => { const s = new Set(); return grid(t).filter(r => { const k = JSON.stringify(r).toLowerCase(); return !s.has(k) && s.add(k); }); }, SEQUENCE: (r, c = 1, s = 1, st = 1) => Array.from({ length: num(r) }, (_, i) => Array.from({ length: num(c) }, (_, j) => num(s) + (i * num(c) + j) * num(st))), TRANSPOSE: t => flip(grid(t)), TAKE: (t, n) => { t = grid(t); return num(n) > 0 ? t.slice(0, num(n)) : t.slice(num(n)); }, ROWS: t => grid(t).length, COLUMNS: t => grid(t)[0].length, HSTACK: (...a) => grid(a[0]).map((_, i) => a.flatMap(x => grid(x)[i] ?? [''])),
    CORREL: (a, b) => line(pairs(a, b)).r, SLOPE: (y, x) => line(pairs(y, x)).b, INTERCEPT: (y, x) => line(pairs(y, x)).a, RSQ: (y, x) => line(pairs(y, x)).r ** 2, 'FORECAST.LINEAR': (v, y, x) => { const l = line(pairs(y, x)); return l.a + l.b * num(v); },
    'NORM.S.DIST': (z, c = true) => cdf(num(z)), 'NORM.S.INV': p => inv(num(p)), 'NORM.DIST': (x, m, s, c) => cdf((num(x) - num(m)) / num(s)), 'NORM.INV': (p, m, s) => num(m) + inv(num(p)) * num(s), 'CONFIDENCE.NORM': (a, s, n) => inv(1 - num(a) / 2) * num(s) / Math.sqrt(num(n))
  };
  // A list as the condition gives a list of answers, one for each value.
  for (const [n, at] of Object.entries({ SUMIF: 1, AVERAGEIF: 1, COUNTIFS: 1, SUMIFS: 2, AVERAGEIFS: 2, MAXIFS: 2, MINIFS: 2 })) {
    const f = FN[n], crit = i => (n.endsWith('IF') ? i === at : i >= at && (i - at) % 2 === 0);
    FN[n] = (...a) => { const v = a.filter((x, i) => crit(i)); return v.some(arr) ? each((...c) => { let k = 0; return f(...a.map((x, i) => crit(i) ? c[k++] : x)); }, ...v) : f(...a); };
  }
  Object.assign(FN, { STDEV: FN['STDEV.S'], MODE: FN['MODE.SNGL'], PERCENTILE: FN['PERCENTILE.INC'], QUARTILE: FN['QUARTILE.INC'], RANK: FN['RANK.EQ'], FORECAST: FN['FORECAST.LINEAR'], CONCATENATE: FN.CONCAT });

  function run(n, cx, env) {
    const go = x => run(x, cx, env), [k, a, b, c] = n;
    if (k === 'v') return a; if (k === 'ref') return value(cx, a); if (k === 'rng') return rng(cx, a, b);
    if (k === 'spill') return cellResult(cx, a);
    if (k === 'neg') return each(x => -num(x), go(a));
    if (k === 'bin') return each(OPS[a], go(b), go(c));
    if (k === 'name') { if (env && a in env) return env[a]; const nm = Object.keys(cx.names || {}).find(x => x.toUpperCase() === a); if (nm) return go(tree('=' + cx.names[nm])); throw '#NAME?'; }
    const call = (f, args) => { if (typeof f !== 'function') throw '#CALC!'; return f(...args); };
    if (k === 'call') return call(go(a), b.map(go));
    // Functions that decide which of their arguments to work out.
    if (a === 'IF') { const t = go(b[0]); if (arr(t)) { const y = go(b[1]), z = b[2] ? go(b[2]) : false; return each((p, q, r) => bool(p) ? q : r, t, y, z); } return bool(t) ? (b[1] ? go(b[1]) : true) : b[2] ? go(b[2]) : false; }
    if (a === 'IFS') { for (let i = 0; i < b.length; i += 2) if (bool(go(b[i]))) return go(b[i + 1]); throw '#N/A'; }
    if (a === 'SWITCH') { const v = go(b[0]); let i = 1; for (; i + 1 < b.length; i += 2) if (cmpv(v, go(b[i])) === 0) return go(b[i + 1]); if (i < b.length) return go(b[i]); throw '#N/A'; }
    if (a === 'IFERROR' || a === 'IFNA') { try { return go(b[0]); } catch (e) { if (typeof e !== 'string' || e === 'Error' || e === 'Circular' || (a === 'IFNA' && e !== '#N/A')) throw e; return go(b[1]); } }
    if (a === 'ISERROR' || a === 'ISNA') { try { go(b[0]); return false; } catch (e) { return a === 'ISERROR' || e === '#N/A'; } }
    if (a === 'LET') { const e = { ...env }; for (let i = 0; i + 1 < b.length; i += 2) { if (b[i][0] !== 'name') throw 'Error'; e[b[i][1]] = run(b[i + 1], cx, e); } return run(b.at(-1), cx, e); }
    if (a === 'LAMBDA') return (...v) => run(b.at(-1), cx, { ...env, ...Object.fromEntries(b.slice(0, -1).map((p, i) => [p[1], v[i]])) });
    if (a === 'MAP') { const f = go(b.at(-1)); return each((...v) => call(f, v), ...b.slice(0, -1).map(go)); }
    if (a === 'BYROW') { const f = go(b[1]); return grid(go(b[0])).map(r => [call(f, [[r]])]); }
    const nm = env && a in env ? env[a] : cx.names && Object.keys(cx.names).find(x => x.toUpperCase() === a && /^LAMBDA/i.test(cx.names[x]));
    if (typeof nm === 'function') return nm(...b.map(go)); if (nm) return call(go(tree('=' + cx.names[nm])), b.map(go));
    if (!FN[a]) throw '#NAME?'; return FN[a](...b.map(go));
  }
  const split = id => { const m = id.match(/^([A-Z]+)(\d+)$/); return [L2N(m[1]), +m[2]]; };
  function rng(cx, a, b) { const [c1, r1] = split(a), [c2, r2] = split(b), out = []; for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) { const row = []; for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) row.push(value(cx, N2L(c) + r)); out.push(row); } return out; }
  function cellResult(cx, id) { if (cx.busy.has(id)) throw 'Circular'; if (cx.done.has(id)) { const v = cx.done.get(id); if (v?.err) throw v.err; return v; } cx.busy.add(id); try { const v = run(tree(cx.cells[id]), cx); cx.done.set(id, v); return v; } catch (e) { const s = typeof e === 'string' ? e : 'Error'; if (s !== 'Circular') cx.done.set(id, { err: s }); throw s; } finally { cx.busy.delete(id); } }
  const SPILLS = /FILTER|SORT|UNIQUE|SEQUENCE|TRANSPOSE|TEXTSPLIT|TAKE|MAP|BYROW|STACK|LOOKUP|#|:/i;
  function value(cx, id) {
    const raw = cx.cells[id] ?? '';
    if (raw[0] === '=' && raw.length > 1) { const v = cellResult(cx, id); if (typeof v === 'function') throw '#CALC!'; const x = arr(v) ? v[0][0] : v; return x === '' && /^=\$?[A-Z]+\$?\d+$/i.test(raw) ? 0 : x; }
    if (raw !== '') return parse(raw);
    const [c, r] = split(id); // An empty cell may be showing part of a spilled result.
    for (const a of cx.anchors ??= Object.keys(cx.cells).filter(x => /^[A-Z]+\d+$/.test(x) && cx.cells[x]?.[0] === '=' && SPILLS.test(cx.cells[x]))) { const [ac, ar] = split(a); if (ac > c || ar > r || cx.busy.has(a)) continue; try { const v = cellResult(cx, a); if (arr(v) && r - ar < v.length && c - ac < v[0].length) return v[r - ar][c - ac]; } catch { /* that formula has its own error */ } }
    return '';
  }
  const context = (cells, names) => ({ cells, names, busy: new Set(), done: new Map() });
  const calc = (cells, id, names, cx = context(cells, names)) => { try { return value(cx, id); } catch (e) { return typeof e === 'string' ? e : 'Error'; } };
  const full = (cells, f, names) => { try { return run(tree(f), context(cells, names)); } catch (e) { return typeof e === 'string' ? e : 'Error'; } };
  const shift = (f, dr = 1, dc = 0) => f.split(/("[^"]*")/).map((p, i) => i % 2 ? p : p.replace(/(\$?)\b([A-Za-z]{1,2})(\$?)(\d+)\b(?![.(])/g, (m, a, c, d, r) => a + (a ? c : N2L(L2N(c.toUpperCase()) + dc)) + d + (d ? r : +r + dr))).join('');
  const same = (a, b) => arr(a) || arr(b) ? (a = grid(a), b = grid(b), a.length === b.length && a.every((r, i) => r.length === b[i].length && r.every((x, j) => same(x, b[i][j])))) : typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)) : a === b;
  // A formula passes if it matches the model formula on this data AND on changed data, so typed-in answers fail.
  function sameFormula(cells, id, eq, names, free) {
    const raw = cells[id] || ''; if (raw[0] !== '=' || (!free && !/[A-Za-z]\$?\d/.test(raw) && !Object.keys(names || {}).some(n => raw.toUpperCase().includes(n.toUpperCase())))) return false;
    const err = v => typeof v === 'string' && /^(#|Error|Circular)/.test(v);
    const test = (set, first) => { const rest = { ...set, [id]: '' }, a = set[id] === raw && calc(set, id, names) === 'Circular' ? 'Circular' : full(rest, raw, names), b = full(rest, eq, names); return first && err(a) ? false : same(a, b); };
    if (!test(cells, true)) return false;
    return [1, 2, 3].every(k => { const alt = { ...cells }; let n = 0; for (const c of Object.keys(alt).sort()) if (c !== id && isNum(alt[c])) alt[c] = String(+String(alt[c]).replace(/,/g, '') + ((++n * 7919 * k) % 97) + k); return test(alt); });
  }
  return { calc, context, shift, sameFormula, isNum, date, arr, full, FN };
})();
