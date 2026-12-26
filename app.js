// LearnIT: screens, routing and progress. Content is in lessons.js.
{
const L = LESSONS, $ = s => document.querySelector(s), app = $('#app');
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NQ = 10, PASS = 8, KEY = 'learnit-v1';
const fresh = () => ({ v: 2, quiz: {}, prac: {}, sheet: {}, theory: {}, days: [], name: '', pos: {}, seen: {} });
let db = fresh();
try { const old = JSON.parse(localStorage.getItem(KEY) || 'null'); if (old) { db = { ...db, ...old, v: 2 }; if (old.v !== 2) db.quiz = {}; /* scores from the old 5-question quizzes do not count */ } } catch { /* storage unavailable: progress lasts until the page closes */ }
const dayStr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* as above */ } };
const active = () => { const d = dayStr(new Date()); if (!db.days.includes(d)) db.days.push(d); save(); };
function streak() { const d = new Date(); let n = 0; if (!db.days.includes(dayStr(d))) d.setDate(d.getDate() - 1); while (db.days.includes(dayStr(d))) { n++; d.setDate(d.getDate() - 1); } return n; }

const passed = i => (db.quiz[i] || 0) >= PASS, pracs = L.map((l, i) => l.practice && i + 1).filter(Boolean);
const open = i => i === 1 || passed(i - 1), allPassed = () => passed(L.length); // a lesson opens when the quiz before it is passed
const theoryDone = () => THEORY.every((_, i) => db.theory[i]?.pts);
const stats = () => { const q = L.filter((_, i) => passed(i + 1)).length, p = pracs.filter(i => db.prac[i]).length, t = theoryDone(), m = !!db.prac.project; return { q, p, t, m, pct: Math.round((q + p + t + m) / (L.length + pracs.length + 2) * 100) }; };
const nextLesson = () => { const i = L.findIndex((_, i) => !passed(i + 1)); return i < 0 ? null : i + 1; };
const bar = (p, c = '') => `<div class="bar ${c}" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" aria-label="${p}% complete"><i style="width:${p}%"></i></div>`;
const I = { lock: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>', ok: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>', play: '<svg class="ic fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>' };
const mins = i => Math.max(1, Math.round(TIMING[i][1] / 60));
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

// Upcoming courses. Outline only.
const SOON = { sql: { n: 'SQL', d: 'Ask questions of a database and get answers in seconds.', l: [['Beginner', 'Databases explained', 'Asking questions with SELECT and WHERE', 'Summaries with GROUP BY'], ['Intermediate', 'Joining tables', 'Smarter queries', 'Changing data safely'], ['Advanced', 'Window functions', 'Design and speed', 'Analysis patterns']] },
  data: { n: 'Data Analysis', d: 'Turn raw data into findings people can act on.', l: [['Beginner', 'Thinking like an analyst', 'Collecting and cleaning', 'Describing data'], ['Intermediate', 'Exploring data', 'Showing data', 'Business measures'], ['Advanced', 'Statistics for decisions', 'Predicting', 'Working as an analyst']] } };
const EXCEL_NEXT = [['Beginner', 'Working with lists', 'First charts', 'Project: monthly budget tracker'], ['Intermediate', 'Formulas that decide', 'Looking things up', 'Cleaning data', 'PivotTables'], ['Advanced', 'Modern Excel', 'Power Query and Power Pivot', 'Models and automation']];
const outline = l => `<div class="outline">${l.map(x => `<div><h3>${x[0]}</h3><ul>${x.slice(1).map(y => `<li>${y}</li>`).join('')}</ul></div>`).join('')}</div>`;

const V = {
  home() {
    const s = stats(), n = nextLesson(), started = db.days.length > 0, st = streak();
    const go = n ? [`lesson-${n}`, `Lesson ${n} of ${L.length}`, L[n - 1].t, started ? 'Continue' : 'Start lesson 1'] : !s.t ? ['theory', 'Next', 'Theory questions', 'Continue'] : !s.m ? ['project', 'Next', PROJECT.t, 'Continue'] : ['progress', 'Module', s.pct === 100 ? 'You finished the module' : 'A few practicals left', 'See your progress'];
    const welcome = `<a class="wel" href="#welcome"><span class="pbtn">${I.play}</span><span><strong>${db.seen[0] ? 'Watch the welcome video again' : 'Watch the welcome video'}</strong><small>Meet Temidayo and see how LearnIT works. ${mins(0)} min</small></span></a>`;
    return `<section class="hero"><div class="wrap"><div class="hi"><h1 tabindex="-1">${started ? 'Welcome back' : 'Learn Excel from zero'}</h1><p>${started ? 'Pick up where you stopped.' : 'Narrated videos, clear steps, quizzes and a real sheet to practise on. Free, with no account needed.'}</p></div>
      <a class="cont" href="#${go[0]}"><small>Excel: Getting started. ${go[1]}</small><strong>${go[2]}</strong><span class="btn white">${go[3]}</span></a></div></section>
      <div class="wrap lift"><section class="card pcard" aria-label="Your progress"><div class="ptop"><h2>Your progress</h2><b class="pct">${s.pct}%</b></div>${bar(s.pct)}
        <div class="seg">${L.map((l, i) => open(i + 1) ? `<a href="#lesson-${i + 1}" class="${passed(i + 1) ? 'done' : 'now'}" aria-label="Lesson ${i + 1}: ${passed(i + 1) ? 'completed' : 'open'}">${passed(i + 1) ? I.ok : i + 1}</a>` : `<span aria-label="Lesson ${i + 1}: locked">${I.lock}</span>`).join('')}</div>
        <div class="mini"><span><b>${s.q}</b> of ${L.length} lessons</span><span><b>${s.p + (s.m ? 1 : 0)}</b> of ${pracs.length + 1} practicals</span><span><b>${st}</b> day streak</span></div></section>${welcome}
      <h2>Courses</h2><div class="courses"><a href="#excel" class="c1"><h3>Excel</h3><p>Sheets, formulas and clear lists.</p><span>First module ready: ${L.length} lessons</span></a>${Object.entries(SOON).map(([k, c], i) => `<a href="#${k}" class="c${i + 2}"><h3>${c.n}</h3><p>${c.d}</p><span>Coming soon. See the outline</span></a>`).join('')}</div><p class="by">LearnIT is created by Temidayo.</p></div>`;
  },
  welcome() { return `<div class="wrap lesson"><a class="back" href="#home">Home</a><h1 tabindex="-1">Welcome to LearnIT</h1><p class="lead">Meet Temidayo, see what you will learn, and find out how the lessons work.</p><div id="media" class="player"></div><div class="next"><a class="btn" href="#lesson-1">Go to lesson 1</a></div></div>`; },
  excel() {
    const s = stats(), n = nextLesson(), row = (cls, href, t, sub, ok) => `<li class="${cls}">${ok ? `<a href="#${href}">` : '<div class="shut">'}<span><b>${t}</b><small>${sub}</small></span>${cls === 'done' ? I.ok : ok ? I.play : I.lock}${ok ? '</a>' : '</div>'}</li>`;
    return `<div class="wrap"><h1 tabindex="-1">Excel: Getting started</h1><p class="lead">For complete beginners. Score ${PASS} out of ${NQ} in each quiz to unlock the next lesson.</p><div class="ptop"><span>${s.q} of ${L.length} lessons completed</span><b>${s.pct}%</b></div>${bar(s.pct)}<ol class="path">${L.map((l, i) => { const k = i + 1; return row(passed(k) ? 'done' : k === n ? 'now' : 'locked', 'lesson-' + k, `${k}. ${l.t}`, `${mins(k)} min video${l.practice ? ', practice' : ''}, quiz${passed(k) ? `. Score ${db.quiz[k]}/${NQ}` : k === n ? '. Next' : ''}`, open(k)); }).join('')}
      ${row(s.t ? 'done' : allPassed() ? 'now' : 'locked', 'theory', 'Theory questions', `${THEORY.length} written answers`, allPassed())}${row(s.m ? 'done' : allPassed() ? 'now' : 'locked', 'project', PROJECT.t, `${PROJECT.tasks.length} tasks in a live sheet`, allPassed())}</ol>
      <h2>Coming next in Excel</h2>${outline(EXCEL_NEXT)}</div>`;
  },
  locked(i) { const k = i || L.length + 1; return `<div class="wrap narrow lockpage"><span class="lk">${I.lock}</span><h1 tabindex="-1">${i ? `Lesson ${i} is locked` : 'This part is locked'}</h1><p class="lead">Score at least ${PASS} out of ${NQ} in the quiz for lesson ${k - 1} to unlock it.</p><a class="btn" href="#lesson-${nextLesson() || 1}">Go to lesson ${nextLesson() || 1}</a></div>`; },
  soon(k) { const c = SOON[k]; return `<div class="wrap"><h1 tabindex="-1">${c.n}</h1><p class="lead">${c.d} These lessons are not ready yet. Here is what the course will cover.</p>${outline(c.l)}<a class="btn" href="#excel">Start with Excel</a></div>`; },
  lesson(i) {
    const l = L[i - 1];
    return `<div class="wrap lesson"><a class="back" href="#excel">All lessons</a><h1 tabindex="-1">${l.t}</h1><p class="lead"><b>Lesson ${i} of ${L.length}.</b> ${l.goal}</p>
      <div class="steps" id="steps"></div>
      <div class="tabs" role="tablist"><button role="tab" id="tab-a" aria-controls="media" aria-selected="true">LearnIT video</button><button role="tab" id="tab-y" aria-controls="media" aria-selected="false">YouTube</button></div><div id="media" role="tabpanel"></div>
      <div class="cols" id="read"><article>${l.body.map(b => `<h2>${b[0]}</h2>${b[1]}`).join('')}</article>
      <aside><h2>Try it in Excel</h2><ol>${l.steps.map(s => `<li>${s}</li>`).join('')}</ol><div class="warn"><b>Common mistake</b><p>${l.mistake}</p></div></aside></div>
      ${l.practice ? `<section class="prac"><h2>Practise here</h2><p>${l.practice.intro}</p><div id="prac"></div></section>` : ''}
      <section class="card gate"><div><h2>${passed(i) ? 'Lesson complete' : 'Ready for the quiz?'}</h2><p>${passed(i) ? `Your best score is ${db.quiz[i]} out of ${NQ}.` : `${NQ} questions. Score ${PASS} or more to unlock ${i < L.length ? 'lesson ' + (i + 1) : 'the theory questions and final practical'}.`}</p></div><div class="next"><a class="btn${passed(i) ? ' line' : ''}" href="#quiz-${i}">${db.quiz[i] ? 'Take the quiz again' : 'Take the quiz'}</a>${passed(i) ? `<a class="btn" href="#${i < L.length ? 'lesson-' + (i + 1) : 'theory'}">${i < L.length ? 'Next lesson' : 'Theory questions'}</a>` : `<span class="btn off">${I.lock}${i < L.length ? 'Next lesson' : 'Theory questions'}</span>`}</div></section></div>`;
  },
  quiz(i) { return `<div class="wrap narrow"><a class="back" href="#lesson-${i}">Back to the lesson</a><h1 tabindex="-1">Quiz: ${L[i - 1].t}</h1><div id="quiz"></div></div>`; },
  theory() {
    return `<div class="wrap narrow"><a class="back" href="#excel">All lessons</a><h1 tabindex="-1">Theory questions</h1><p class="lead">Write your answer, compare it with the model answer, then tick the points you covered. Your own marking counts, so be honest.</p>${THEORY.map((q, i) => { const a = db.theory[i] || {}; return `<section class="th" data-i="${i}"><h2>${i + 1}. ${q[0]}</h2><textarea id="th-${i}" rows="5" aria-label="Your answer to question ${i + 1}">${esc(a.text)}</textarea><div class="ans">${a.pts ? model(i) : '<button class="btn line" data-show>Compare with the model answer</button>'}</div></section>`; }).join('')}<div class="next"><a class="btn" href="#project">Go to the module practical</a></div></div>`;
  },
  project() { return `<div class="wrap narrow"><a class="back" href="#excel">All lessons</a><h1 tabindex="-1">${PROJECT.t}</h1><p class="lead">${PROJECT.intro}</p><div id="prac"></div></div>`; },
  progress() {
    const s = stats(), qs = Object.entries(db.quiz).filter(([k]) => L[k - 1]), avg = qs.length ? Math.round(qs.reduce((a, [, v]) => a + v, 0) / qs.length / NQ * 100) : 0, weak = qs.filter(([, v]) => v < 9).sort((a, b) => a[1] - b[1]).slice(0, 3);
    const tp = THEORY.reduce((a, q, i) => a + (db.theory[i]?.pts?.filter(Boolean).length || 0), 0), tt = THEORY.reduce((a, q) => a + q[2].length, 0);
    return `<div class="wrap"><h1 tabindex="-1">Your progress</h1><div class="nums"><div><b>${s.pct}%</b>of the module</div><div><b>${qs.length ? avg + '%' : '0'}</b>best quiz average</div><div><b>${streak()}</b>day streak</div></div>
      <div class="rows">${[['Lessons completed', s.q, L.length], ['Practice sheets', s.p + s.m, pracs.length + 1], ['Theory points covered', tp, tt]].map(r => `<div><span>${r[0]}</span><b>${r[1]} of ${r[2]}</b>${bar(Math.round(r[1] / r[2] * 100))}</div>`).join('')}</div>
      ${weak.length ? `<h2>Worth another look</h2><ul class="weak">${weak.map(([k, v]) => `<li><a href="#lesson-${k}">${L[k - 1].t}</a> <small>Quiz ${v}/${NQ}</small></li>`).join('')}</ul>` : ''}
      <h2>Certificate</h2>${s.pct === 100 ? `<p>You completed every part of the module. Type your name as it should appear.</p><div class="cname"><input class="fld" id="cname" maxlength="40" aria-label="Name on the certificate" placeholder="Your full name" value="${esc(db.name)}"><a class="btn" id="cdl" download="LearnIT-certificate.png">Download</a></div><canvas id="cert" width="1600" height="1130" role="img" aria-label="Certificate of completion"></canvas>` : `<p>Complete all ${L.length} quizzes, ${pracs.length} practice sheets, the theory questions and the module practical to earn your certificate of completion.</p>`}
      <h2>Your data</h2><p>Progress is saved in this browser on this device. Clearing your browser data removes it.</p><button class="btn line" id="wipe">Reset my progress</button></div>`;
  }
};
const model = i => `<div class="msg"><b>Model answer</b><p>${THEORY[i][1]}</p></div><fieldset><legend>I mentioned that:</legend>${THEORY[i][2].map((p, k) => `<label><input type="checkbox" data-p="${k}" ${db.theory[i]?.pts?.[k] ? 'checked' : ''}>${p}</label>`).join('')}</fieldset>`;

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
function afterVideo(i) {
  if (!i) return { label: 'Up next', title: 'Lesson 1: ' + L[0].t, go: goTo('lesson-1', true) };
  const quizGo = goTo('quiz-' + i);
  if (passed(i)) return i < L.length ? { label: 'Up next', title: `Lesson ${i + 1}: ${L[i].t}`, go: goTo('lesson-' + (i + 1), true) } : { label: 'Up next', title: 'Theory questions', go: goTo('theory') };
  if (L[i - 1].practice && !db.prac[i]) return { label: 'Up next', title: 'Practise what you saw', go: () => $('.prac').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }), other: { label: 'Go to the quiz', go: quizGo } };
  return { label: 'Up next', title: `Quiz: ${NQ} questions`, go: quizGo };
}
function video(i, box, auto) {
  Player.mount(box, VIDEOS[i], TIMING[i], `audio/lesson-${i}.mp3`, { auto, start: db.pos[i], onPlay: stopNext, onLeave: t => { db.pos[i] = t; save(); }, onEnd: () => { db.seen[i] = 1; active(); if (i) steps(i); upNext(box.querySelector('.stage'), afterVideo(i)); } });
}
function steps(i) {
  const l = L[i - 1], it = [['media', 'Watch', db.seen[i]], ['read', 'Read'], ...(l.practice ? [['prac', 'Practise', db.prac[i]]] : []), ['quiz', 'Quiz', passed(i)]];
  $('#steps').innerHTML = it.map(x => `<button data-to="${x[0]}" class="${x[2] ? 'ok' : ''}">${x[2] ? I.ok : ''}${x[1]}</button>`).join('');
  $('#steps').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.to === 'quiz') location.hash = 'quiz-' + i; else (b.dataset.to === 'prac' ? $('.prac') : $('#' + b.dataset.to)).scrollIntoView({ behavior: 'smooth' }); };
}

let ytReady;
const loadYT = () => ytReady ??= new Promise((ok, no) => { if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = no; document.head.append(s); setTimeout(no, 10000); }).catch(e => { ytReady = null; throw e; });
function media(i, yt, auto) {
  Player.stop(); stopNext(); const l = L[i - 1], m = $('#media');
  $('#tab-a').setAttribute('aria-selected', !yt); $('#tab-y').setAttribute('aria-selected', !!yt); m.setAttribute('aria-labelledby', yt ? 'tab-y' : 'tab-a');
  m.className = yt ? 'yt' : 'player';
  if (!yt) { video(i, m, auto); return; }
  const mm = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), start = v => 'https://www.youtube.com/watch?v=' + v[0] + (v[1] ? '&t=' + v[1] + 's' : '');
  m.innerHTML = `<div class="frame"><div class="slot"></div><div class="ytmsg" role="status">Loading the video...</div></div><div class="list">${l.yt.map((v, k) => `<button data-k="${k}"><b>${v[3]}</b><small>${v[4]}${v[2] ? `, ${mm(v[1])} to ${mm(v[2])}` : ''}</small></button>`).join('')}</div><p class="small">Made by the channels named above. <a id="ytl" target="_blank" rel="noopener">Open this one on YouTube</a></p>`;
  let cur = 0, player = null, ready = false; const box = m.querySelector('.frame'), note = m.querySelector('.ytmsg');
  const fail = () => { if (!m.isConnected) return; note.hidden = false; note.innerHTML = `This video cannot play here. <a class="btn white" target="_blank" rel="noopener" href="${start(l.yt[cur])}">Watch on YouTube</a>`; };
  const mark = () => { $('#ytl').href = start(l.yt[cur]); m.querySelectorAll('.list button').forEach((b, j) => b.setAttribute('aria-pressed', j === cur)); };
  const show = k => { cur = k; stopNext(); mark(); if (ready) { note.hidden = true; const v = l.yt[k]; player.loadVideoById({ videoId: v[0], startSeconds: v[1], ...(v[2] ? { endSeconds: v[2] } : {}) }); } };
  const ended = () => { active(); upNext(box, cur + 1 < l.yt.length ? { label: 'Next video', title: l.yt[cur + 1][3], go: () => show(cur + 1) } : afterVideo(i)); };
  m.querySelector('.list').onclick = e => { const b = e.target.closest('button'); if (b) show(+b.dataset.k); }; mark();
  loadYT().then(() => {
    if (!box.isConnected) return; const v = l.yt[cur]; let playing = false;
    player = new YT.Player(m.querySelector('.slot'), { width: '100%', height: '100%', videoId: v[0], playerVars: { start: v[1], ...(v[2] ? { end: v[2] } : {}), rel: 0, playsinline: 1, cc_load_policy: 1, ...(location.origin.startsWith('http') ? { origin: location.origin } : {}) },
      events: { onReady: () => { ready = true; note.hidden = true; if (l.yt[cur] !== v) show(cur); }, onError: fail, onStateChange: e => { if (e.data === 1) { playing = true; note.hidden = true; stopNext(); } if (e.data === 0 && playing) { playing = false; ended(); } } } });
  }).catch(fail);
}

function practice(def, key) {
  const root = $('#prac'); root.innerHTML = `<div class="two"><div class="sheetbox"></div><div class="tasks"></div></div>`;
  const box = root.querySelector('.tasks'); let hints = {}, msg = '';
  const done = db.prac[key] ? def.tasks.map(() => true) : (db.sheet[key]?.done || def.tasks.map(() => false));
  const sh = Sheet.mount(root.querySelector('.sheetbox'), def, db.sheet[key], s => { db.sheet[key] = { ...s, done }; save(); });
  function draw() {
    const cur = done.indexOf(false);
    box.innerHTML = `<ol>${def.tasks.map((t, i) => `<li class="${done[i] ? 'done' : i === cur ? 'now' : ''}">${t.q}${i === cur ? `<div class="tb2"><button class="btn sm" data-check>Check</button><button class="btn line sm" data-hint>Hint</button></div>${hints[i] ? `<p class="hint">${t.hint}</p>` : ''}` : ''}</li>`).join('')}</ol><p class="res" role="status">${cur < 0 ? '<b>All tasks done. Well done!</b>' : msg}</p>${cur < 0 ? `<a class="btn" href="#${key === 'project' ? 'progress' : 'quiz-' + key}">${key === 'project' ? 'See your progress' : 'Take the quiz'}</a>` : ''}`;
  }
  // Keep the sheet from losing an unfinished entry when Check is pressed.
  box.onpointerdown = () => sh.commit();
  box.onclick = e => {
    const cur = done.indexOf(false);
    if (e.target.closest('[data-hint]')) { hints[cur] = 1; msg = ''; draw(); }
    if (e.target.closest('[data-check]')) {
      sh.commit(); const t = def.tasks[cur];
      if (Sheet.check(t, sh.st)) { done[cur] = true; msg = '<b>Correct.</b> On to the next one.'; active(); db.sheet[key] = { cells: sh.st.cells, fmt: sh.st.fmt, done }; const n = def.tasks[cur + 1]; if (n?.c && !n.c2) sh.select(n.c); if (!n) { db.prac[key] = 1; if (key !== 'project') steps(key); } save(); }
      else { const v = String(sh.st.cells[t.c] ?? ''); msg = t.eq && v && v[0] !== '=' ? 'Start with an equals sign, so Excel calculates the answer.' : t.eq && /^=[\d\s.+*/()-]+$/.test(v) ? 'Use cell addresses, not typed numbers.' : 'Not yet. Check the cell and try again, or use the hint.'; }
      draw(); box.querySelector('[data-check]')?.focus({ preventScroll: true });
    }
  };
  draw();
}

function quiz(i) {
  const mix = a => a.map(o => [Math.random(), o]).sort((x, y) => x[0] - y[0]).map(x => x[1]), box = $('#quiz'), qs = mix(L[i - 1].quiz).map(q => ({ q: q[0], right: q[1], why: q[5], opts: mix(q.slice(1, 5)) })); let k = 0, score = 0; const miss = [];
  const ask = () => { const q = qs[k]; box.innerHTML = `${bar(k * 100 / qs.length)}<p class="small">Question ${k + 1} of ${qs.length}</p><h2 tabindex="-1">${esc(q.q)}</h2><div class="opts">${q.opts.map((o, j) => `<button data-o="${j}">${esc(o)}</button>`).join('')}</div><div id="fb" role="status"></div>`; if (k) box.querySelector('h2').focus({ preventScroll: true }); };
  box.onclick = e => {
    const b = e.target.closest('[data-o]');
    if (b && !b.disabled) { const q = qs[k], pick = q.opts[b.dataset.o], ok = pick === q.right; if (ok) score++; else miss.push(q); box.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; const o = q.opts[x.dataset.o]; x.className = o === q.right ? 'y' : x === b ? 'n' : ''; }); $('#fb').innerHTML = `<div class="msg"><b>${ok ? 'Correct.' : 'Not quite.'}</b> ${esc(q.why)}</div><button class="btn" data-n>${k + 1 < qs.length ? 'Next question' : 'See my score'}</button>`; $('#fb button').focus({ preventScroll: true }); $('#fb').scrollIntoView({ block: 'nearest' }); }
    else if (e.target.closest('[data-n]')) { if (++k < qs.length) ask(); else end(); }
    else if (e.target.closest('[data-again]')) quiz(i);
  };
  function end() {
    db.quiz[i] = Math.max(db.quiz[i] || 0, score); active(); const ok = score >= PASS;
    box.innerHTML = `<div class="score ${ok ? 'ok' : ''}"><b>${score * 100 / NQ}%</b><p>${score} out of ${NQ}. ${ok ? `${score === NQ ? 'Full marks' : 'You passed'}. ${i < L.length ? `Lesson ${i + 1} is unlocked.` : 'The theory questions and final practical are unlocked.'}` : `You need ${PASS} out of ${NQ} to unlock the next lesson. Look at this lesson again, then retry.`}</p></div>${miss.length ? `<h2>Review these</h2>${miss.map(q => `<div class="msg"><b>${esc(q.q)}</b><p>${esc(q.right)}. ${esc(q.why)}</p></div>`).join('')}` : ''}<div class="next">${ok ? `<a class="btn" href="#${i < L.length ? 'lesson-' + (i + 1) : 'theory'}">${i < L.length ? 'Next lesson' : 'Theory questions'}</a>` : `<a class="btn" href="#lesson-${i}">Back to the lesson</a>`}<button class="btn line" data-again>Try again</button></div>`;
    scrollTo(0, 0);
  }
  ask();
}

function theory() {
  app.querySelectorAll('.th').forEach(s => {
    const i = +s.dataset.i, rec = () => (db.theory[i] ??= {});
    s.oninput = e => { if (e.target.matches('textarea')) { rec().text = e.target.value; save(); } };
    s.onchange = e => { if (e.target.dataset.p) { rec().pts[+e.target.dataset.p] = e.target.checked; active(); } };
    s.onclick = e => { if (!e.target.closest('[data-show]')) return; if (s.querySelector('textarea').value.trim().split(/\s+/).length < 5) { let p = s.querySelector('.need'); if (!p) { p = document.createElement('p'); p.className = 'need'; p.setAttribute('role', 'status'); s.querySelector('.ans').append(p); } p.textContent = 'Write at least one sentence first.'; return; } rec().pts = THEORY[i][2].map(() => false); active(); s.querySelector('.ans').innerHTML = model(i); };
  });
}

function cert() {
  const c = $('#cert'); if (!c) return; const x = c.getContext('2d');
  const draw = () => {
    const T = (t, y, f, col = '#111318') => { x.font = f + ' Figtree, sans-serif'; x.fillStyle = col; x.fillText(t, 800, y); };
    x.fillStyle = '#0a5cff'; x.fillRect(0, 0, 1600, 1130); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(50, 50, 1500, 1030, 30); x.fill(); x.textAlign = 'center';
    T('LearnIT', 185, '800 60px', '#0a5cff'); T('Certificate of completion', 320, '700 52px'); T('This certifies that', 420, '400 32px', '#565c69');
    let z = 96; const n = db.name || 'Your name'; do { x.font = `800 ${z}px Figtree, sans-serif`; z -= 4; } while (x.measureText(n).width > 1300); x.fillStyle = '#111318'; x.fillText(n, 800, 550);
    x.fillStyle = '#ffb400'; x.fillRect(650, 600, 300, 10); T('completed the LearnIT module', 700, '400 32px', '#565c69'); T('Excel: Getting started', 770, '700 48px'); T(`${L.length} lessons, ${pracs.length + 1} practicals and theory`, 835, '400 30px', '#565c69');
    T(db.cert, 970, '500 32px'); try { $('#cdl').href = c.toDataURL('image/png'); } catch { /* download not available */ }
  };
  if (!db.cert) { db.cert = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); save(); }
  $('#cname').oninput = e => { db.name = e.target.value; save(); draw(); }; draw(); document.fonts?.load('700 40px Figtree').then(draw, () => {});
}

function route(first) {
  Player.stop(); stopNext(); const auto = autoplay; autoplay = false; const h = location.hash.slice(1), m = h.match(/^(lesson|quiz)-(\d+)$/), i = m && +m[2];
  let v = m && L[i - 1] ? m[1] : ['welcome', 'excel', 'sql', 'data', 'theory', 'project', 'progress'].includes(h) ? h : 'home';
  const shut = (m && L[i - 1] && !open(i)) || (['theory', 'project'].includes(v) && !allPassed()); if (shut) v = 'locked';
  app.innerHTML = SOON[v] ? V.soon(v) : V[v](i);
  if (v === 'welcome') video(0, $('#media'), first !== true);
  if (v === 'lesson') { steps(i); media(i, false, auto); $('#tab-a').onclick = () => media(i); $('#tab-y').onclick = () => media(i, 1); if (L[i - 1].practice) practice(L[i - 1].practice, i); }
  if (v === 'quiz') quiz(i); if (v === 'theory') theory(); if (v === 'project') practice(PROJECT, 'project');
  if (v === 'progress') { cert(); let sure = 0; $('#wipe').onclick = e => { if (!sure++) { e.target.textContent = 'Tap again to delete everything'; return; } db = fresh(); save(); route(); }; }
  const tab = v === 'home' || v === 'welcome' ? 'home' : v === 'progress' ? 'progress' : 'excel';
  document.querySelectorAll('nav a').forEach((a, k) => { const on = a.hash === '#' + tab; if (on) { a.setAttribute('aria-current', 'page'); $('nav').style.setProperty('--at', k); } else a.removeAttribute('aria-current'); });
  document.title = (v === 'home' ? '' : app.querySelector('h1').textContent + ' | ') + 'LearnIT';
  if (first !== true) { scrollTo(0, 0); app.querySelector('h1').focus({ preventScroll: true }); }
}
addEventListener('hashchange', route); route(true);
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) navigator.serviceWorker.register('sw.js').catch(() => {});
}
