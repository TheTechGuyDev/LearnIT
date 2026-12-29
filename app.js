// LearnIT: screens, routing and progress. The course map is in course.js and index.js; lessons load from content/ when needed.
{
const $ = s => document.querySelector(s), app = $('#app');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NQ = 10, PASS = 8, KEY = 'learnit-v1';
const fresh = () => ({ v: 3, quiz: {}, prac: {}, sheet: {}, theory: {}, days: [], name: '', pos: {}, seen: {}, last: 'excel', cert: {} });
let db = fresh();
try { const old = JSON.parse(localStorage.getItem(KEY) || 'null'); if (old) { db = { ...db, ...old, v: 3 }; if (!old.v) db.quiz = {}; /* scores from the old 5-question quizzes do not count */
  if (old.v !== 3) { db.last = 'excel'; db.cert = {}; db.theory = Object.keys(old.theory || {}).length ? { 1: old.theory } : {}; for (const x of ['prac', 'sheet']) if (db[x].project) { db[x].p1 = db[x].project; delete db[x].project; } } } } catch { /* storage unavailable: progress lasts until the page closes */ }
const dayStr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* as above */ } };
const active = () => { const d = dayStr(new Date()); if (!db.days.includes(d)) db.days.push(d); save(); };
function streak() { const d = new Date(); let n = 0; if (!db.days.includes(dayStr(d))) d.setDate(d.getDate() - 1); while (db.days.includes(dayStr(d))) { n++; d.setDate(d.getDate() - 1); } return n; }

// Lessons are numbered 1 to N across all courses. MODS[k] = { t, first, L: [[title, minutes, has practice]], theory, project, tasks, final }
const course = k => COURSES.find(c => c.k === k), modsOf = c => c.levels.flatMap(l => l[2]), courseOfMod = k => COURSES.find(c => modsOf(c).includes(k));
const modOf = i => +Object.keys(MODS).find(k => i >= MODS[k].first && i < MODS[k].first + MODS[k].L.length) || 0, range = m => m.L.map((_, j) => m.first + j);
const lessonsOf = c => modsOf(c).flatMap(k => range(MODS[k])), title = i => { const m = MODS[modOf(i)]; return m.L[i - m.first][0]; };
const passed = i => (db.quiz[i] || 0) >= PASS, numIn = i => i - lessonsOf(courseOfMod(modOf(i)))[0] + 1;
const open = i => numIn(i) === 1 || passed(i - 1); // the first lesson of each course is open; the rest open when the quiz before is passed
const nextIn = i => lessonsOf(courseOfMod(modOf(i))).includes(i + 1) ? i + 1 : null, modDone = k => range(MODS[k]).every(passed);
const levelOf = k => courseOfMod(k).levels.find(l => l[2].includes(k)), finalKey = lv => lv[2].at(-1), finalOpen = lv => lv[2].every(modDone);
const theoryDone = k => Array.from({ length: MODS[k].theory }, (_, i) => db.theory[k]?.[i]?.pts).every(Boolean);
const mstat = k => { const m = MODS[k], q = range(m).filter(passed).length, ps = range(m).filter((_, j) => m.L[j][2]), p = ps.filter(i => db.prac[i]).length, t = theoryDone(k), pr = !!db.prac['p' + k]; return { q, p, ps: ps.length, t, pr, n: q + p + t + pr, of: m.L.length + ps.length + 2, get pct() { return Math.floor(this.n / this.of * 100); } }; };
const cstat = c => { const a = modsOf(c).map(mstat), f = c.levels.filter(l => db.prac['f' + finalKey(l)]).length, sum = x => a.reduce((s, y) => s + y[x], 0), n = sum('n') + f, of = sum('of') + c.levels.length; return { q: sum('q'), lessons: lessonsOf(c).length, p: sum('p') + a.filter(x => x.pr).length + f, ps: sum('ps') + a.length + c.levels.length, pct: n ? Math.max(1, Math.floor(n / of * 100)) : 0 }; };
const nextLesson = c => lessonsOf(c).find(i => !passed(i)) || null;
// The next thing to do in a course: [link, small text, title, button]
function nextUp(c) {
  const n = nextLesson(c); if (n) { const k = modOf(n); return [`lesson-${n}`, `${c.n}: ${MODS[k].t}. Lesson ${n - MODS[k].first + 1} of ${MODS[k].L.length}`, title(n), db.days.length ? 'Continue' : 'Start lesson 1', k]; }
  for (const l of c.levels) { for (const k of l[2]) { if (!theoryDone(k)) return [`theory-${k}`, `${c.n}: ${MODS[k].t}`, 'Theory questions', 'Continue', k]; if (!db.prac['p' + k]) return [`project-${k}`, `${c.n}: ${MODS[k].t}`, MODS[k].project, 'Continue', k]; } if (!db.prac['f' + finalKey(l)]) return [`final-${finalKey(l)}`, `${c.n} ${l[0]}`, MODS[finalKey(l)].final, 'Continue', finalKey(l)]; }
  return ['progress', c.n, `You reached the end of ${c.n}`, 'See your progress', modsOf(c).at(-1)];
}
const bar = (p, c = '') => `<div class="bar ${c}" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" aria-label="${p}% complete"><i style="width:${p}%"></i></div>`;
const I = { lock: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>', ok: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>', play: '<svg class="ic fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>' };
// A new learner sees the welcome video first. After that, or with any saved progress, the app opens on the home page.
const isNew = () => !db.intro && !db.days.length && !Object.keys(db.quiz).length && !Object.keys(db.pos).some(i => +i) && !Object.keys(db.seen).length;
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
// Text in the content files uses **bold**, `code`, "- " lists, "1. " lists and ``` blocks. Older lessons use HTML.
const inline = t => /<(b|p|ul)>/.test(t) ? t : esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const md = t => t.startsWith('<') ? t : t.split('\n\n').map(b => { if (b.startsWith('```')) return `<pre class="code">${esc(b.replace(/^```\w*\n?|\n?```$/g, ''))}</pre>`; const out = []; let list = ''; for (const l of b.split('\n')) { const u = l.startsWith('- ') ? 'ul' : /^\d+\. /.test(l) ? 'ol' : ''; if (u !== list) { if (list) out.push(`</${list}>`); if (u) out.push(`<${u}>`); list = u; } out.push(u ? `<li>${inline(l.replace(/^(- |\d+\. )/, ''))}</li>` : `<p>${inline(l)}</p>`); } if (list) out.push(`</${list}>`); return out.join(''); }).join('');
const pad = k => String(k).padStart(2, '0'), got = {};
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(); }; document.head.append(s); });
const load = k => got[k] ??= Promise.all([script(`content/m${pad(k || 1)}.js`), script(`content/t${pad(k || 1)}.js`), ...(k > 10 && !window.DBS ? [script('content/db.js')] : [])]).then(() => prepare(k)).catch(e => { delete got[k]; throw e; });

const row = (cls, href, t, sub, ok, ic = ok ? I.play : I.lock) => `<li class="${cls}">${ok ? `<a href="#${href}">` : '<div class="shut">'}<span><b>${t}</b><small>${sub}</small></span>${cls === 'done' ? I.ok : ic}${ok ? '</a>' : '</div>'}</li>`;
const V = {
  home() {
    const started = db.days.length > 0, c = course(db.last) || COURSES[0], s = cstat(c), go = nextUp(c), m = MODS[go[4]], mins = MODS[0].L[0][1];
    const welcome = `<a class="wel" href="#welcome"><span class="pbtn">${I.play}</span><span><strong>${db.seen[0] ? 'Watch the welcome video again' : 'Watch the welcome video'}</strong><small>Meet Temidayo Hassan and see how LearnIT works. ${mins} min</small></span></a>`;
    return `<section class="hero"><div class="wrap"><div class="hi"><h1 tabindex="-1">${started ? 'Welcome back' : 'Learn Excel, SQL and Data Analysis'}</h1><p>${started ? 'Pick up where you stopped.' : 'Start from zero with narrated videos, clear steps, quizzes and real practice. Free, with no account needed.'}</p></div>
      <a class="cont" href="#${go[0]}"><small>${go[1]}</small><strong>${esc(go[2])}</strong><span class="btn white">${go[3]}</span></a></div></section>
      <div class="wrap lift"><section class="card pcard" aria-label="Your progress"><div class="ptop"><h2>${c.n} progress</h2><b class="pct">${s.pct}%</b></div>${bar(s.pct)}
        <p class="segt">${m.t}</p><div class="seg" style="--n:${m.L.length}">${range(m).map((i, j) => open(i) || passed(i) ? `<a href="#lesson-${i}" class="${passed(i) ? 'done' : 'now'}" aria-label="Lesson ${j + 1}: ${passed(i) ? 'completed' : 'open'}">${passed(i) ? I.ok : j + 1}</a>` : `<span aria-label="Lesson ${j + 1}: locked">${I.lock}</span>`).join('')}</div>
        <div class="mini"><span><b>${s.q}</b> of ${s.lessons} lessons</span><span><b>${s.p}</b> of ${s.ps} practicals</span><span><b>${streak()}</b> day streak</span></div></section>${welcome}
      <h2>Courses</h2>${V.cards()}<p class="by">LearnIT is created by Temidayo Hassan.</p></div>`;
  },
  cards: () => `<div class="courses">${COURSES.map((c, i) => { const s = cstat(c); return `<a href="#${c.k}" class="c${i + 1}"><h3>${c.n}</h3><p>${c.d}</p><span>${s.lessons} lessons${s.pct ? `. ${s.pct}% done` : ''}</span></a>`; }).join('')}</div>`,
  learn: () => `<div class="wrap"><h1 tabindex="-1">Choose a course</h1><p class="lead">The suggested order is Excel, SQL, then Data Analysis. You can start with any of them.</p>${V.cards()}</div>`,
  welcome: () => `<div class="wrap lesson">${isNew() ? '<a class="btn line skip" href="#home">Skip</a>' : '<a class="back" href="#home">Home</a>'}<h1 tabindex="-1">Welcome to LearnIT</h1><p class="lead">Meet Temidayo Hassan, see what you will learn, and find out how the lessons work.</p><div id="media" class="player"></div><div class="next"><a class="btn" href="#lesson-1">Start Excel</a><a class="btn line" href="#learn">Choose a course</a></div></div>`,
  course(c) {
    const s = cstat(c), n = nextLesson(c), cur = n && modOf(n);
    return `<div class="wrap"><a class="back" href="#learn">All courses</a><h1 tabindex="-1">${c.n}</h1><p class="lead">${c.d} Score ${PASS} out of ${NQ} in each quiz to unlock the next lesson.</p><div class="ptop"><span>${s.q} of ${s.lessons} lessons completed</span><b>${s.pct}%</b></div>${bar(s.pct)}
      ${c.levels.map(l => `<h2>${l[0]} <small>${l[1]}</small></h2><ol class="path">${l[2].map(k => { const x = mstat(k), m = MODS[k]; return row(x.q === m.L.length ? 'done' : k === cur ? 'now' : 'locked', 'module-' + k, m.t, `${plural(m.L.length, 'lesson')}${x.n ? `. ${x.pct}% done` : ''}`, true, x.q || k === cur || open(m.first) ? I.play : I.lock); }).join('')}${row(db.prac['f' + finalKey(l)] ? 'done' : finalOpen(l) ? 'now' : 'locked', 'final-' + finalKey(l), `${l[0]} project: ${MODS[finalKey(l)].final}`, finalOpen(l) ? 'Use everything from this level' : 'Opens when the lessons above are passed', finalOpen(l))}</ol>`).join('')}</div>`;
  },
  module(k) {
    const m = MODS[k], c = courseOfMod(k), s = mstat(k), n = nextLesson(c), all = modDone(k), before = open(m.first) || passed(m.first);
    return `<div class="wrap"><a class="back" href="#${c.k}">${c.n}</a><h1 tabindex="-1">${m.t}</h1><p class="lead">${c.n}, ${levelOf(k)[0]}. ${before ? `Score ${PASS} out of ${NQ} in each quiz to unlock the next lesson.` : 'This module opens when you pass the lessons before it.'}</p><div class="ptop"><span>${s.q} of ${m.L.length} lessons completed</span><b>${s.pct}%</b></div>${bar(s.pct)}<ol class="path">${range(m).map((i, j) => row(passed(i) ? 'done' : i === n ? 'now' : 'locked', 'lesson-' + i, `${j + 1}. ${esc(title(i))}`, `${m.L[j][1]} min video${m.L[j][2] ? ', practice' : ''}, quiz${passed(i) ? `. Score ${db.quiz[i]}/${NQ}` : i === n ? '. Next' : ''}`, open(i) || passed(i))).join('')}
      ${row(s.t ? 'done' : all ? 'now' : 'locked', 'theory-' + k, 'Theory questions', `${m.theory} written answers`, all)}${row(s.pr ? 'done' : all ? 'now' : 'locked', 'project-' + k, m.project, `${plural(m.tasks, 'task')}`, all)}</ol></div>`;
  },
  locked(b, what) { return `<div class="wrap narrow lockpage"><span class="lk">${I.lock}</span><h1 tabindex="-1">${what}</h1><p class="lead">Score at least ${PASS} out of ${NQ} in each quiz before it to unlock it.</p><a class="btn" href="#lesson-${b}">Go to ${esc(title(b))}</a></div>`; },
  lesson(i, l) {
    const k = modOf(i), m = MODS[k], nx = nextIn(i), end = i === m.first + m.L.length - 1, what = nx ? 'the next lesson' : 'the theory questions and practical';
    return `<div class="wrap lesson"><a class="back" href="#module-${k}">${m.t}</a><h1 tabindex="-1">${esc(l.t)}</h1><p class="lead"><b>Lesson ${i - m.first + 1} of ${m.L.length}.</b> ${inline(l.goal)}</p>
      <div class="steps" id="steps"></div>
      <div class="tabs" role="tablist"><button role="tab" id="tab-a" aria-controls="media" aria-selected="true">LearnIT video</button><button role="tab" id="tab-y" aria-controls="media" aria-selected="false">YouTube</button></div><div id="media" role="tabpanel"></div>
      <div class="cols" id="read"><article>${l.body.map(b => `<h2>${inline(b[0])}</h2>${md(b[1])}`).join('')}</article>
      <aside><h2>${l.tryt || (courseOfMod(k).k === 'excel' ? 'Try it in Excel' : 'Try it yourself')}</h2><ol>${l.steps.map(s => `<li>${inline(s)}</li>`).join('')}</ol>${l.file ? fileBtn(l.file) : ''}<div class="warn"><b>Common mistake</b><p>${inline(l.mistake)}</p></div></aside></div>
      ${l.practice ? `<section class="prac"><h2>Practise here</h2><p>${inline(l.practice.intro)}</p><div id="prac"></div></section>` : ''}
      <section class="card gate"><div><h2>${passed(i) ? 'Lesson complete' : 'Ready for the quiz?'}</h2><p>${passed(i) ? `Your best score is ${db.quiz[i]} out of ${NQ}.` : `${NQ} questions. Score ${PASS} or more to unlock ${what}.`}</p></div><div class="next"><a class="btn${passed(i) ? ' line' : ''}" href="#quiz-${i}">${db.quiz[i] ? 'Take the quiz again' : 'Take the quiz'}</a>${passed(i) ? `<a class="btn line" href="#certificate-${i}">Certificate</a>` : ''}${end && passed(i) ? `<a class="btn line" href="#theory-${k}">Theory questions</a>` : ''}${nx ? passed(i) ? `<a class="btn" href="#lesson-${nx}">Next lesson</a>` : `<span class="btn off">${I.lock}Next lesson</span>` : ''}</div></section></div>`;
  },
  certificate: i => `<div class="wrap narrow"><a class="back" href="#lesson-${i}">Back to the lesson</a><h1 tabindex="-1">Your certificate</h1><p class="lead">${esc(title(i))}. Type your name as it should appear, then download it as an image.</p><div id="certs"></div></div>`,
  quiz: (i, l) => `<div class="wrap narrow"><a class="back" href="#lesson-${i}">Back to the lesson</a><h1 tabindex="-1">Quiz: ${esc(l.t)}</h1><div id="quiz"></div></div>`,
  theory: k => `<div class="wrap narrow"><a class="back" href="#module-${k}">${MODS[k].t}</a><h1 tabindex="-1">Theory questions</h1><p class="lead">Write your answer, compare it with the model answer, then tick the points you covered. Your own marking counts, so be honest.</p>${MC[k].theory.map((q, i) => { const a = db.theory[k]?.[i] || {}; return `<section class="th" data-i="${i}"><h2>${i + 1}. ${inline(q[0])}</h2><textarea id="th-${i}" rows="5" aria-label="Your answer to question ${i + 1}">${esc(a.text)}</textarea><div class="ans">${a.pts ? model(k, i) : '<button class="btn line" data-show>Compare with the model answer</button>'}</div></section>`; }).join('')}<div class="next"><a class="btn" href="#project-${k}">Go to the module practical</a></div></div>`,
  project: (k, p) => `<div class="wrap narrow"><a class="back" href="#module-${k}">${MODS[k].t}</a><h1 tabindex="-1">${esc(p.t)}</h1><p class="lead">${inline(p.intro)}</p>${p.file ? fileBtn(p.file) : ''}<div id="prac"></div></div>`,
  progress() {
    const all = Object.values(db.quiz), avg = all.length ? Math.round(all.reduce((a, v) => a + v, 0) / all.length / NQ * 100) : 0, total = COURSES.reduce((a, c) => a + cstat(c).q, 0), weak = Object.entries(db.quiz).filter(([, v]) => v < 9).sort((a, b) => a[1] - b[1]).slice(0, 4);
    const cs = certs(), near = COURSES.flatMap(modsOf).filter(k => mstat(k).n && mstat(k).pct < 100).map(k => { const s = mstat(k), left = [s.q < MODS[k].L.length && plural(MODS[k].L.length - s.q, 'quiz').replace('quizs', 'quizzes'), s.p < s.ps && plural(s.ps - s.p, 'practice sheet'), !s.t && 'theory questions', !s.pr && 'module practical'].filter(Boolean); return `<li><a href="#module-${k}">${MODS[k].t}</a> <small>To do: ${left.join(', ')}</small></li>`; });
    return `<div class="wrap"><h1 tabindex="-1">Your progress</h1><div class="nums"><div><b>${total}</b>lessons passed</div><div><b>${all.length ? avg + '%' : '0'}</b>best quiz average</div><div><b>${streak()}</b>day streak</div></div>
      <div class="rows">${COURSES.map(c => { const s = cstat(c); return `<div><span><a href="#${c.k}">${c.n}</a> <small>${s.q} of ${s.lessons} lessons, ${s.p} of ${s.ps} practicals</small></span><b>${s.pct}%</b>${bar(s.pct)}</div>`; }).join('')}</div>
      ${weak.length ? `<h2>Worth another look</h2><ul class="weak">${weak.map(([k, v]) => `<li><a href="#lesson-${k}">${esc(title(k))}</a> <small>Quiz ${v}/${NQ}</small></li>`).join('')}</ul>` : ''}
      <h2>Certificates</h2>${cs.length ? '<p>Choose a certificate and type your name as it should appear.</p><div id="certs"></div>' : `<p>You earn a certificate for every quiz you pass with ${PASS} out of ${NQ} or more. There is also one for every module you complete, and one for each level.</p>`}${near.length ? `<h3 class="mt">Modules you have started</h3><ul class="weak">${near.join('')}</ul>` : ''}
      <h2>Your data</h2><p>Progress is saved in this browser on this device. Clearing your browser data removes it.</p><button class="btn line" id="wipe">Reset my progress</button></div>`;
  }
};
const fileBtn = f => `<button class="btn line file" data-file>Download ${esc(f.n)}</button>`;
function download(f) { const rows = typeof f.rows === 'function' ? f.rows() : f.rows, q = v => { v = String(v ?? ''); return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = f.n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const today = () => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const stamp = id => { if (!db.cert[id]) { db.cert[id] = today(); save(); } return db.cert[id]; };
const lessonCert = i => { const k = modOf(i), c = courseOfMod(k), q = db.quiz[i]; return { group: 'Lessons', label: `${c.n}: ${title(i)}`, title: title(i), get date() { return stamp('q' + i); }, text: `For passing the lesson quiz with ${q} out of ${NQ} (${q * 100 / NQ}%). This is lesson\u00a0${i - MODS[k].first + 1} of the module “${MODS[k].t}” in the LearnIT ${c.n} course.` }; };
function certs() {
  const levels = [], mods = []; for (const c of COURSES) for (const l of c.levels) { const ks = l[2].filter(k => mstat(k).pct === 100), sum = f => l[2].reduce((a, k) => a + f(k), 0); if (ks.length === l[2].length && db.prac['f' + finalKey(l)]) levels.push({ group: 'Levels', label: `${c.n}: ${l[0]} level`, title: `${c.n}: ${l[0]} level`, get date() { return stamp(`${c.k}-${l[0]}`); }, text: `For completing the whole ${l[0]} level of the LearnIT ${c.n} course: ${sum(k => MODS[k].L.length)} lessons, ${sum(k => mstat(k).ps + 1)} practicals, the theory questions and the level project.` }); ks.forEach(k => mods.push({ group: 'Modules', label: `${c.n}: ${MODS[k].t}`, title: `${c.n}: ${MODS[k].t}`, get date() { return stamp('m' + k); }, text: `For completing this module of the LearnIT ${c.n} course: ${plural(MODS[k].L.length, 'lesson')}, ${plural(mstat(k).ps + 1, 'practical')} and the theory questions.` })); }
  return [...levels, ...mods, ...COURSES.flatMap(lessonsOf).filter(passed).map(lessonCert)];
}
const showCerts = list => { const r = $('#certs'); if (r) Cert.mount(r, list, t => { if (t !== undefined) { db.name = t; save(); } return db.name || ''; }); };
const model = (k, i) => `<div class="msg"><b>Model answer</b>${md(MC[k].theory[i][1])}</div><fieldset><legend>I mentioned that:</legend>${MC[k].theory[i][2].map((p, j) => `<label><input type="checkbox" data-p="${j}" ${db.theory[k]?.[i]?.pts?.[j] ? 'checked' : ''}><span>${inline(p)}</span></label>`).join('')}</fieldset>`;

// Shows what comes next over a finished video and goes there after a countdown, unless the learner stops it.
let nextTimer = 0, autoplay = false;
const stopNext = () => { clearInterval(nextTimer); document.querySelector('.upnext')?.remove(); };
function upNext(box, { label, title, go, other }) {
  stopNext(); let n = 6; const d = document.createElement('div'); d.className = 'upnext';
  d.innerHTML = `<small>${label}</small><strong>${title}</strong><button class="ring" aria-label="Go now"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="35"/><circle class="run" cx="40" cy="40" r="35" pathLength="100"/></svg><b>${n}</b></button><div><button class="btn white" data-go>Go now</button>${other ? `<button class="btn ghost" data-other>${other.label}</button>` : ''}<button class="btn ghost" data-stay>Stay here</button></div><p class="sr" role="status">${title} starts in ${n} seconds.</p>`;
  const leave = f => { stopNext(); f?.(); };
  d.onclick = e => { e.stopPropagation(); if (e.target.closest('[data-go],.ring')) leave(go); else if (e.target.closest('[data-other]')) leave(other.go); else if (e.target.closest('[data-stay]')) leave(); };
  box.append(d); const r = box.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight - 80) box.scrollIntoView({ block: 'center' }); d.querySelector('[data-go]').focus({ preventScroll: true });
  nextTimer = setInterval(() => { if (!d.isConnected) return stopNext(); if (document.hidden) return; d.querySelector('.ring b').textContent = --n; if (n <= 0) leave(go); }, 1000);
}
const goTo = (h, play) => () => { autoplay = !!play; location.hash = h; };
// After a lesson video: its practice sheet if not done yet, then its quiz, then the next lesson.
function afterVideo(i, l) {
  if (!i) return { label: 'Up next', title: 'Lesson 1: ' + title(1), go: goTo('lesson-1', true) };
  const quizGo = goTo('quiz-' + i), nx = nextIn(i);
  if (passed(i)) return nx ? { label: 'Up next', title: title(nx), go: goTo('lesson-' + nx, true) } : { label: 'Up next', title: 'Theory questions', go: goTo('theory-' + modOf(i)) };
  if (l.practice && !db.prac[i]) return { label: 'Up next', title: 'Practise what you saw', go: () => $('.prac').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }), other: { label: 'Go to the quiz', go: quizGo } };
  return { label: 'Up next', title: `Quiz: ${NQ} questions`, go: quizGo };
}
const times = i => { const k = modOf(i); return i ? TM[k].times[i - MODS[k].first] : TM[0].times[0]; };
function video(i, l, box, auto) {
  Player.mount(box, { ...l.video, t: l.t }, times(i), `audio/lesson-${i}.mp3`, { auto, start: db.pos[i], onPlay: stopNext, onLeave: t => { db.pos[i] = Math.round(t); save(); }, onEnd: () => { db.seen[i] = 1; active(); if (i) steps(i, l); upNext(box.querySelector('.stage'), afterVideo(i, l)); } });
}
function steps(i, l) {
  const it = [['media', 'Watch', db.seen[i]], ['read', 'Read'], ...(l.practice ? [['prac', 'Practise', db.prac[i]]] : []), ['quiz', 'Quiz', passed(i)]];
  $('#steps').innerHTML = it.map(x => `<button data-to="${x[0]}" class="${x[2] ? 'ok' : ''}">${x[2] ? I.ok : ''}${x[1]}</button>`).join('');
  $('#steps').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.to === 'quiz') location.hash = 'quiz-' + i; else (b.dataset.to === 'prac' ? $('.prac') : $('#' + b.dataset.to)).scrollIntoView({ behavior: 'smooth' }); };
}

// Videos stop at the same place when the learner leaves the browser or opens another tab.
let ytPlayer = null;
const away = () => { Player.pause(); try { if ([1, 3].includes(ytPlayer?.getPlayerState?.())) ytPlayer.pauseVideo(); } catch { /* the YouTube player is gone */ } };
document.addEventListener('visibilitychange', () => document.hidden && away()); addEventListener('pagehide', away);

let ytReady;
const loadYT = () => ytReady ??= new Promise((ok, no) => { if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = no; document.head.append(s); setTimeout(no, 10000); }).catch(e => { ytReady = null; throw e; });
function media(i, l, yt, auto) {
  Player.stop(); stopNext(); ytPlayer = null; const m = $('#media');
  $('#tab-a').setAttribute('aria-selected', !yt); $('#tab-y').setAttribute('aria-selected', !!yt); m.setAttribute('aria-labelledby', yt ? 'tab-y' : 'tab-a');
  m.className = yt ? 'yt' : 'player';
  if (!yt) { video(i, l, m, auto); return; }
  const k0 = modOf(i); l = { ...l, yt: l.yt || TM[k0].yt[i - MODS[k0].first] };
  const mm = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), start = v => 'https://www.youtube.com/watch?v=' + v[0] + (v[1] ? '&t=' + v[1] + 's' : '');
  m.innerHTML = `<div class="frame"><div class="slot"></div><div class="ytmsg" role="status">Loading the video...</div></div><div class="list">${l.yt.map((v, k) => `<button data-k="${k}"><b>${esc(v[3])}</b><small>${esc(v[4])}${v[2] ? `, ${mm(v[1])} to ${mm(v[2])}` : ''}</small></button>`).join('')}</div><p class="small">Made by the channels named above. <a id="ytl" target="_blank" rel="noopener">Open this one on YouTube</a></p>`;
  let cur = 0, player = null, ready = false; const box = m.querySelector('.frame'), note = m.querySelector('.ytmsg');
  const fail = () => { if (!m.isConnected) return; note.hidden = false; note.innerHTML = `This video cannot play here. <a class="btn white" target="_blank" rel="noopener" href="${start(l.yt[cur])}">Watch on YouTube</a>`; };
  const mark = () => { $('#ytl').href = start(l.yt[cur]); m.querySelectorAll('.list button').forEach((b, j) => b.setAttribute('aria-pressed', j === cur)); };
  const show = k => { cur = k; stopNext(); mark(); if (ready) { note.hidden = true; const v = l.yt[k]; player.loadVideoById({ videoId: v[0], startSeconds: v[1], ...(v[2] ? { endSeconds: v[2] } : {}) }); } };
  const ended = () => { active(); upNext(box, cur + 1 < l.yt.length ? { label: 'Next video', title: l.yt[cur + 1][3], go: () => show(cur + 1) } : afterVideo(i, l)); };
  m.querySelector('.list').onclick = e => { const b = e.target.closest('button'); if (b) show(+b.dataset.k); }; mark();
  loadYT().then(() => {
    if (!box.isConnected) return; const v = l.yt[cur]; let playing = false;
    player = ytPlayer = new YT.Player(m.querySelector('.slot'), { width: '100%', height: '100%', videoId: v[0], playerVars: { start: v[1], ...(v[2] ? { end: v[2] } : {}), rel: 0, playsinline: 1, cc_load_policy: 1, ...(location.origin.startsWith('http') ? { origin: location.origin } : {}) },
      events: { onReady: () => { ready = true; note.hidden = true; if (l.yt[cur] !== v) show(cur); }, onError: fail, onStateChange: e => { if (e.data === 1) { playing = true; note.hidden = true; stopNext(); } if (e.data === 0 && playing) { playing = false; ended(); } } } });
  }).catch(fail);
}

// key: a lesson number, 'p' + module for a module practical, 'f' + module for a level project.
async function practice(def, key) {
  const root = $('#prac'), lesson = typeof key === 'number', k = lesson ? 0 : +key.slice(1), items = def.tasks || def.todo.map(q => ({ q })), sql = !!def.db;
  root.innerHTML = `<div class="${def.todo ? '' : 'two'}">${def.todo ? '' : '<div class="sheetbox"></div>'}<div class="tasks"></div></div>`;
  const box = root.querySelector('.tasks'); let hints = {}, msg = '';
  const old = db.sheet[key]?.done, done = db.prac[key] ? items.map(() => true) : old?.length === items.length ? old : items.map(() => false);
  const store = s => { db.sheet[key] = { ...db.sheet[key], ...s, done }; save(); };
  const next = lesson ? ['quiz-' + key, 'Take the quiz'] : key[0] === 'p' ? finalKey(levelOf(k)) === k && finalOpen(levelOf(k)) ? ['final-' + k, `Go to the ${levelOf(k)[0]} project`] : nextIn(range(MODS[k]).at(-1)) ? ['lesson-' + nextIn(range(MODS[k]).at(-1)), 'Next module'] : ['progress', 'See your progress'] : ['progress', 'See your certificate'];
  const finish = () => { db.prac[key] = 1; if (lesson) steps(key, MC[modOf(key)].lessons[key - MODS[modOf(key)].first]); };
  let sh = null;
  function draw() {
    const cur = done.indexOf(false);
    box.innerHTML = def.todo ? `<ol class="todo">${items.map((t, i) => `<li><label><input type="checkbox" data-do="${i}" ${done[i] ? 'checked' : ''}><span>${inline(t.q)}</span></label></li>`).join('')}</ol>` : `<ol>${items.map((t, i) => `<li class="${done[i] ? 'done' : i === cur ? 'now' : ''}">${inline(t.q)}${i === cur ? `<div class="tb2"><button class="btn sm" data-check>Check</button><button class="btn line sm" data-hint>Hint</button></div>${hints[i] ? `<p class="hint">${inline(t.hint)}</p>` : ''}` : ''}</li>`).join('')}</ol>`;
    box.innerHTML += `<p class="res" role="status">${cur < 0 ? '<b>All tasks done. Well done!</b>' : msg}</p>${cur < 0 ? `<a class="btn" href="#${next[0]}">${next[1]}</a>` : ''}`;
  }
  // Keep the sheet from losing an unfinished entry when Check is pressed.
  box.onpointerdown = () => sh?.commit?.();
  box.onchange = e => { const i = e.target.dataset.do; if (i === undefined) return; done[i] = e.target.checked; active(); if (done.every(Boolean)) finish(); store({}); draw(); box.querySelector(`[data-do="${i}"]`).focus(); };
  box.onclick = e => {
    const cur = done.indexOf(false);
    if (e.target.closest('[data-hint]')) { hints[cur] = 1; msg = ''; draw(); }
    if (e.target.closest('[data-check]')) {
      if (!sh) return; const t = items[cur]; let ok; msg = '';
      if (sql) { const r = sh.check(cur); ok = r.ok; msg = r.err ? 'The database could not run that. Read the message under your query, fix it and try again.' : r.msg || 'Not yet. Check your query and try again, or use the hint.'; }
      else { sh.commit(); ok = Sheet.check(t, sh.st); }
      if (ok) { done[cur] = true; msg = '<b>Correct.</b> On to the next one.'; active(); const n = items[cur + 1]; if (sql) { if (n) sh.clear(); store({ q: sh.q }); } else { store({ cells: sh.st.cells, fmt: sh.st.fmt }); if (n?.c && !n.c2) sh.select(n.c); } if (!n) finish(); save(); }
      else if (!sql) { const v = String(sh.st.cells[t.c] ?? ''); msg = t.eq && v && v[0] !== '=' ? 'Start with an equals sign, so Excel calculates the answer.' : t.eq && /^=[\d\s.+*/()-]+$/.test(v) ? 'Use cell addresses, not typed numbers.' : t.use && t.c && Sheet.check({ ...t, use: 0 }, sh.st) ? `Right answer. Now try it with ${[].concat(t.use).join(' and ')}, as the task asks.` : 'Not yet. Check the cell and try again, or use the hint.'; }
      draw(); box.querySelector('[data-check]')?.focus({ preventScroll: true });
    }
  };
  draw(); if (def.todo) return; const el = root.querySelector('.sheetbox');
  if (sql) sh = await SqlPad.mount(el, def, db.sheet[key], store, () => { const c = done.indexOf(false); return c < 0 ? items.length : c; });
  else sh = Sheet.mount(el, def, db.sheet[key]?.cells ? { cells: db.sheet[key].cells, fmt: db.sheet[key].fmt || {} } : null, store);
}

function quiz(i, l) {
  const mix = a => a.map(o => [Math.random(), o]).sort((x, y) => x[0] - y[0]).map(x => x[1]), box = $('#quiz'), qs = mix(l.quiz).map(q => ({ q: q[0], right: q[1], why: q[5], opts: mix(q.slice(1, 5)) })); let k = 0, score = 0; const miss = [];
  const ask = () => { const q = qs[k]; box.innerHTML = `${bar(k * 100 / qs.length)}<p class="small">Question ${k + 1} of ${qs.length}</p><h2 tabindex="-1">${esc(q.q)}</h2><div class="opts">${q.opts.map((o, j) => `<button data-o="${j}">${esc(o)}</button>`).join('')}</div><div id="fb" role="status"></div>`; if (k) box.querySelector('h2').focus({ preventScroll: true }); };
  box.onclick = e => {
    const b = e.target.closest('[data-o]');
    if (b && !b.disabled) { const q = qs[k], pick = q.opts[b.dataset.o], ok = pick === q.right; if (ok) score++; else miss.push(q); box.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; const o = q.opts[x.dataset.o]; x.className = o === q.right ? 'y' : x === b ? 'n' : ''; }); $('#fb').innerHTML = `<div class="msg"><b>${ok ? 'Correct.' : 'Not quite.'}</b> ${esc(q.why)}</div><button class="btn" data-n>${k + 1 < qs.length ? 'Next question' : 'See my score'}</button>`; $('#fb button').focus({ preventScroll: true }); $('#fb').scrollIntoView({ block: 'nearest' }); }
    else if (e.target.closest('[data-n]')) { if (++k < qs.length) ask(); else end(); }
    else if (e.target.closest('[data-again]')) quiz(i, l);
  };
  function end() {
    const nx = nextIn(i), k = modOf(i), lastOne = i === MODS[k].first + MODS[k].L.length - 1;
    db.quiz[i] = Math.max(db.quiz[i] || 0, score); active(); const ok = score >= PASS; if (ok) stamp('q' + i);
    box.innerHTML = `<div class="score ${ok ? 'ok' : ''}"><b>${score * 100 / NQ}%</b><p>${score} out of ${NQ}. ${ok ? `${score === NQ ? 'Full marks' : 'You passed'}. ${lastOne ? `The theory questions and module practical are unlocked${nx ? ', and so is the next module' : ''}.` : 'The next lesson is unlocked.'}` : `You need ${PASS} out of ${NQ} to unlock the next lesson. Look at this lesson again, then retry.`}</p></div>${ok ? '<section class="card certbox"><h2>You earned a certificate</h2><p>Type your name as it should appear, then download it as an image.</p><div id="certs"></div></section>' : ''}${miss.length ? `<h2>Review these</h2>${miss.map(q => `<div class="msg"><b>${esc(q.q)}</b><p>${esc(q.right)}. ${esc(q.why)}</p></div>`).join('')}` : ''}<div class="next">${ok ? (lastOne ? `<a class="btn" href="#theory-${k}">Theory questions</a>` : '') + (nx ? `<a class="btn${lastOne ? ' line' : ''}" href="#lesson-${nx}">${lastOne ? 'Next module' : 'Next lesson'}</a>` : '') : `<a class="btn" href="#lesson-${i}">Back to the lesson</a>`}<button class="btn line" data-again>Try again</button></div>`;
    if (ok) showCerts([lessonCert(i)]); scrollTo(0, 0);
  }
  ask();
}

function theory(k) {
  app.querySelectorAll('.th').forEach(s => {
    const i = +s.dataset.i, rec = () => ((db.theory[k] ??= {})[i] ??= {});
    s.oninput = e => { if (e.target.matches('textarea')) { rec().text = e.target.value; save(); } };
    s.onchange = e => { if (e.target.dataset.p) { rec().pts[+e.target.dataset.p] = e.target.checked; active(); } };
    s.onclick = e => { if (!e.target.closest('[data-show]')) return; if (s.querySelector('textarea').value.trim().split(/\s+/).length < 5) { let p = s.querySelector('.need'); if (!p) { p = document.createElement('p'); p.className = 'need'; p.setAttribute('role', 'status'); s.querySelector('.ans').append(p); } p.textContent = 'Write at least one sentence first.'; return; } rec().pts = MC[k].theory[i][2].map(() => false); active(); s.querySelector('.ans').innerHTML = model(k, i); };
  });
}

let turn = 0;
async function route(first) {
  Player.stop(); stopNext(); ytPlayer = null; const me = ++turn, auto = autoplay; autoplay = false; let h = location.hash.slice(1); if (first === true && /^(home)?$/.test(h) && isNew()) { history.replaceState(null, '', '#welcome'); h = 'welcome'; } else if (h !== 'welcome' && !db.intro) { db.intro = 1; save(); } h = { theory: 'theory-1', project: 'project-1' }[h] || h; const m = h.match(/^(lesson|quiz|certificate|module|theory|project|final)-(\d+)$/), i = m && +m[2];
  let v = 'home', html, after = () => {}, tab = 'learn'; const c0 = course(h), lesson = m && /lesson|quiz|cert/.test(m[1]);
  if (c0) { v = 'course'; db.last = c0.k; save(); html = V.course(c0); }
  else if (['learn', 'progress'].includes(h)) { v = h; html = V[h](); if (h === 'progress') tab = h; }
  else if (h === 'welcome') { v = 'lesson'; tab = 'home'; }
  else if (lesson && modOf(i)) { v = m[1]; db.last = courseOfMod(modOf(i)).k; save(); if (!open(i) && !passed(i)) html = V.locked(nextLesson(courseOfMod(modOf(i))), 'This lesson is locked'); else if (v === 'certificate') { if (passed(i)) { html = V.certificate(i); after = () => showCerts([lessonCert(i)]); } else { location.replace('#lesson-' + i); return; } } }
  else if (m && !lesson && MODS[i] && i && (m[1] !== 'final' || MODS[i].final)) { v = m[1]; db.last = courseOfMod(i).k; save(); if (v === 'module') html = V.module(i); else if (v === 'final' ? !finalOpen(levelOf(i)) : !modDone(i)) html = V.locked(nextLesson(courseOfMod(i)), 'This part is locked'); }
  if (v === 'home') { tab = 'home'; html = V.home(); }
  if (!html) { // these screens need a content file
    const k = h === 'welcome' ? 0 : lesson ? modOf(i) : i, slow = setTimeout(() => { if (me === turn) app.innerHTML = '<div class="wrap"><h1 tabindex="-1">Loading...</h1></div>'; }, 250); let mc;
    try { mc = await load(k); } catch { /* handled below */ } clearTimeout(slow); if (me !== turn) return;
    if (!mc) html = '<div class="wrap narrow"><h1 tabindex="-1">This page could not load</h1><p class="lead">Check your internet connection, then try again.</p><button class="btn" onclick="location.reload()">Try again</button></div>';
    else if (h === 'welcome') { html = V.welcome(); after = () => video(0, mc.lessons[0], $('#media'), first !== true); }
    else if (lesson) { const l = mc.lessons[i - MODS[k].first]; html = V[v](i, l); after = v === 'quiz' ? () => quiz(i, l) : () => { steps(i, l); media(i, l, 0, auto); $('#tab-a').onclick = () => media(i, l); $('#tab-y').onclick = () => media(i, l, 1); if (l.practice) practice(l.practice, i); if (l.file) $('[data-file]').onclick = () => download(l.file); }; }
    else if (v === 'theory') { html = V.theory(k); after = () => theory(k); }
    else { const p = v === 'final' ? mc.final : mc.project; html = V.project(k, p); after = () => { practice(p, v[0] + k); if (p.file) $('[data-file]').onclick = () => download(p.file); }; }
  }
  app.innerHTML = html; after();
  if (h === 'progress') { showCerts(certs()); let sure = 0; $('#wipe').onclick = e => { if (!sure++) { e.target.textContent = 'Tap again to delete everything'; return; } db = fresh(); save(); route(); }; }
  document.querySelectorAll('nav a').forEach((a, k) => { const on = a.hash === '#' + tab; if (on) { a.setAttribute('aria-current', 'page'); $('nav').style.setProperty('--at', k); } else a.removeAttribute('aria-current'); });
  document.title = (v === 'home' ? '' : app.querySelector('h1').textContent + ' | ') + 'LearnIT';
  if (first !== true) { scrollTo(0, 0); app.querySelector('h1').focus({ preventScroll: true }); }
}
// Two open tabs share the same progress.
addEventListener('storage', e => { if (e.key === KEY && e.newValue) try { db = { ...fresh(), ...JSON.parse(e.newValue) }; } catch { /* keep what we have */ } });
addEventListener('hashchange', route); route(true);
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) navigator.serviceWorker.register('sw.js').catch(() => {});
}
