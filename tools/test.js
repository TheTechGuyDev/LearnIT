// Run node tools/serve.js, then: node tools/test.js [folder for screenshots] [parts, see the end of this file]
const { chromium } = require('playwright'), out = process.argv[2] || '.', want = (process.argv[3] || 'engine,pointing,video,locks,old,certs,intro,leave,excel,sql,data,phone,anim').split(','), assert = require('assert');
const U = 'http://localhost:8123/index.html', errs = [], bad = [];
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const mk = async (o) => { const c = await b.newContext(o), p = await c.newPage(); await p.route(/iframe_api/, r => r.fulfill({ contentType: 'text/javascript', body: `window.YT={Player:function(el,o){window.yt={o,loads:[],end(){o.events.onStateChange({data:1});o.events.onStateChange({data:0})}};this.loadVideoById=v=>yt.loads.push(v);this.getPlayerState=()=>yt.state;this.pauseVideo=()=>{yt.paused=1};setTimeout(()=>o.events.onReady(),20)}};window.onYouTubeIframeAPIReady()` })); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); return p; };
  const unlock = p => p.evaluate(() => localStorage.setItem('learnit-v1', JSON.stringify({ v: 3, quiz: Object.fromEntries(Array.from({ length: 116 }, (_, i) => [i + 1, 10])) })));
  const wide = async (p, w) => { const x = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 0) bad.push(`${w} is ${x} wider than the screen`); };
  const go = async (p, h) => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForFunction(() => { const h = document.querySelector('#app h1'); return h && h.textContent !== 'Loading...' && document.title.startsWith(location.hash === '#home' ? 'LearnIT' : h.textContent); }, null, { timeout: 15000 }); await p.waitForTimeout(40); await wide(p, h); };
  async function engine() {
    const p = await mk({}); await p.goto(U);
    const r = await p.evaluate(() => { const c = { A1: '10', A2: '20', A3: '', A4: 'x', B1: '=A1/A3', B2: '=SUM(A1:A4)', B3: '=average(a1:a4)', B4: '=2+3*4', B5: '=(2+3)*4', B6: '=COUNT(A1:A4)', B7: '=COUNTA(A1:A4)', B8: '=A1+A4', B9: '=B9+1', C1: '=-A1+50%', C2: '=FOO(A1)', C3: '=SUM(A1,A2,5)', C4: '=2^3', C5: '=10-3-2', C6: '=MAX(A1:A2)-MIN(A1:A2)' }; return Object.fromEntries(Object.keys(c).filter(k => k[0] > 'A').map(k => [k, Calc.calc(c, k)])); });
    assert.deepStrictEqual(r, { B1: '#DIV/0!', B2: 30, B3: 15, B4: 14, B5: 20, B6: 2, B7: 3, B8: '#VALUE!', B9: 'Circular', C1: -9.5, C2: '#NAME?', C3: 35, C4: 8, C5: 5, C6: 10 });
    const s = await p.evaluate(() => { const c = { A1: '10', A2: '20', A3: '30' }, f = x => Calc.sameFormula({ ...c, B1: x }, 'B1', '=SUM(A1:A3)'); return [f('=SUM(A1:A3)'), f('=A1+A2+A3'), f('=60'), f('60'), f('=SUM(A1:A2)+30')]; });
    assert.deepStrictEqual(s, [true, true, false, false, false]); console.log('engine ok');
  }
  // Solves every task on the open page the way a learner would: typing, copying down, sorting, ticking, querying.
  async function solve(p, key) {
    const def = await p.evaluate(k => { const n = +String(k).replace(/\D/g, ''), m = typeof k === 'number' ? Object.keys(MODS).find(x => n >= MODS[x].first && n < MODS[x].first + MODS[x].L.length) : n, c = MC[m]; const d = typeof k === 'number' ? c.lessons[n - MODS[m].first].practice : k[0] === 'p' ? c.project : c.final; return { tasks: d.tasks, todo: d.todo, db: d.db, fill: d.fill }; }, key), wrong = [];
    if (def.todo) { for (let i = 0; i < def.todo.length; i++) await p.locator(`[data-do="${i}"]`).check(); assert.match(await p.textContent('.res'), /All tasks/, key); return; }
    await p.waitForSelector(def.db ? '.sqlp textarea' : '.xlbar input'); const res = () => p.textContent('.res'), chk = () => p.click('[data-check]');
    await chk(); if (!/Not yet|equals|addresses|Write a|This task/.test(await res())) bad.push(`${key}: first Check without an answer said "${await res()}"`);
    const inp = p.locator('.xlbar input'), put = async (c, v) => { await p.click(`td[data-c="${c}"]`); await inp.fill(v); await inp.press('Enter'); };
    for (const t of def.tasks) {
      if (def.db) await p.fill('.sqlp textarea', t.sql);
      else if (t.order) { await p.click(`td[data-c="${t.col}3"]`); await p.click(`[data-x="${await p.evaluate(o => (Calc.isNum(o[0]) ? +o[0] > +o.at(-1) : o[0].localeCompare(o.at(-1)) > 0), t.order) ? 'za' : 'az'}"]`); }
      else {
        const ends = ['c3', 'c2'].find(x => t[x] && t['eq' + x[1]]), e = ends && t[ends], down = e && e[0] === t.c[0], right = e && !down && e.slice(1) === t.c.slice(1), n = down ? +e.slice(1) - +t.c.slice(1) : right ? e.charCodeAt(0) - t.c.charCodeAt(0) : 0;
        const same = n > 0 && t.eq && await p.evaluate(([a, z, r, d]) => { let x = a; for (let i = 0; i < Math.abs(r || d); i++) x = r ? Calc.shift(x) : Calc.shift(x, 0, 1); return x.replace(/ /g, '') === z.replace(/ /g, ''); }, [t.eq, t['eq' + ends[1]], down ? n : 0, right ? n : 0]);
        if (same && (down ? def.fill : def.fill === 2)) { await put(t.c, t.eq); await p.click(`td[data-c="${t.c}"]`); for (let i = 0; i < n; i++) await p.click(`[data-x="${down ? 'fill' : 'right'}"]`); }
        for (const x of ['', '2', '3']) { const c = t['c' + x]; if (!c) continue; const now = await p.textContent(`td[data-c="${c}"]`); if (t['is' + x] != null) { if (t['is' + x]) await put(c, t['is' + x]); else { await p.click(`td[data-c="${c}"]`); await p.keyboard.press('Delete'); } } if (t['eq' + x] && !(same && now)) await put(c, t['eq' + x]); if (t['fmt' + x]) { await p.click(`td[data-c="${c}"]`); await p.click(`[data-x="${t['fmt' + x]}"]`); } }
      }
      await chk(); const r = await res(); if (!/Correct|All tasks/.test(r)) { wrong.push(t.q); bad.push(`${key}: "${t.q.slice(0, 90)}" said ${r}`); break; }
    }
    const err = await p.locator('.grid td.err').allTextContents(); if (err.length) bad.push(`${key}: error values left in the sheet: ${err}`);
  }
  const quiz = async (p, good) => { for (let k = 0; k < 10; k++) { const o = await p.evaluate(ok => { const i = +location.hash.split('-')[1], m = Object.keys(MODS).find(x => i >= MODS[x].first && i < MODS[x].first + MODS[x].L.length), l = MC[m].lessons[i - MODS[m].first], q = document.querySelector('#quiz h2').textContent, right = l.quiz.find(x => x[0] === q)[1]; return [...document.querySelectorAll('[data-o]')].findIndex(x => (x.textContent === right) === ok); }, k < good); await p.click(`[data-o="${o}"]`); await p.click('[data-n]'); } };
  // One learner completes a whole course.
  async function course(k) {
    const p = await mk({ viewport: { width: 1200, height: 850 } }), errs0 = errs.length; await p.goto(U); if (k === 'excel') await p.screenshot({ path: `${out}/desk-home.png`, fullPage: true });
    const mods = await p.evaluate(k => { const c = COURSES.find(c => c.k === k); return c.levels.flatMap(l => l[2].map(m => [m, MODS[m], !!MODS[m].final])); }, k); await go(p, k);
    for (const [m, M, final] of mods) {
      for (let i = M.first; i < M.first + M.L.length; i++) {
        await go(p, 'lesson-' + i); if (/locked/.test(await p.textContent('h1'))) { bad.push(`lesson ${i} is still locked`); continue; }
        if (M.L[i - M.first][2]) await solve(p, i); await go(p, 'quiz-' + i); await quiz(p, 10); assert.match(await p.textContent('.score'), /100%/);
      }
      await go(p, 'theory-' + m); for (const t of await p.locator('.th').all()) { await t.locator('textarea').fill('This is my own written <b>answer</b> here'); await t.locator('[data-show]').click(); for (const c of await t.locator('input').all()) await c.check(); }
      await go(p, 'project-' + m); await solve(p, 'p' + m); if (final) { await go(p, 'final-' + m); await solve(p, 'f' + m); }
      await go(p, 'module-' + m); if (!/100%/.test(await p.textContent('.ptop'))) bad.push(`module ${m} is not at 100%`);
    }
    await p.reload(); await go(p, k); if (!/100%/.test(await p.textContent('.ptop'))) bad.push(`${k} is not at 100%`); await p.screenshot({ path: `${out}/desk-${k}.png`, fullPage: true });
    await go(p, 'progress'); await p.fill('#cname', 'Sample Learner'); const n = await p.locator('#cpick option').count(); if (n !== mods.length + 3 + mods.reduce((a, m) => a + m[1].L.length, 0)) bad.push(`${k}: ${n} certificates`); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/desk-${k}-progress.png`, fullPage: true }); await go(p, 'home'); console.log(k, 'course done');
  }
  // Every page on a phone.
  async function phone() {
    const p = await mk({ viewport: { width: 375, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await p.goto(U); await p.screenshot({ path: `${out}/phone-home.png`, fullPage: true }); await unlock(p); await p.reload();
    for (const h of ['learn', 'excel', 'sql', 'data', 'progress', 'lesson-999', 'nope']) await go(p, h === 'lesson-999' || h === 'nope' ? 'home' : h);
    for (let i = 1; i <= 116; i++) { await go(p, 'lesson-' + i); if (await p.locator('#prac').count()) { await p.waitForSelector('.xl, .sqlp, .todo'); await wide(p, 'practice ' + i); } if ([19, 53, 58, 90].includes(i)) await p.screenshot({ path: `${out}/phone-lesson-${i}.png`, fullPage: true }); }
    for (let m = 1; m <= 28; m++) for (const x of ['module', 'theory', 'project']) await go(p, `${x}-${m}`); for (const m of [3, 7, 10, 13, 16, 19, 22, 25, 28]) await go(p, 'final-' + m); console.log('phone ok');
  }
  async function locks() {
    const p = await mk({ viewport: { width: 1100, height: 800 } }); await p.goto(U); const at = async h => { await go(p, h); return p.textContent('h1'); };
    for (const h of ['lesson-2', 'quiz-2', 'lesson-10', 'lesson-49', 'lesson-84', 'theory-1', 'project-1', 'project-20', 'final-3', 'final-28']) assert.match(await at(h), /locked/, h);
    for (const h of ['lesson-1', 'lesson-48', 'lesson-83']) assert.doesNotMatch(await at(h), /locked/, h);
    await at('quiz-48'); await quiz(p, 7); assert.match(await p.textContent('.score'), /70%.*You need 8/s); assert.match(await at('lesson-49'), /locked/);
    await at('quiz-48'); await quiz(p, 8); assert.match(await p.textContent('.score'), /80%.*unlocked/s); assert.doesNotMatch(await at('lesson-49'), /locked/); assert.match(await at('lesson-50'), /locked/); console.log('locks ok');
  }
  // Progress saved by the first two versions of the app is kept.
  async function old() {
    const p = await mk({}); await p.goto(U); await p.evaluate(() => localStorage.setItem('learnit-v1', JSON.stringify({ v: 2, name: 'Sample', quiz: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [i, 9])), prac: { 3: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1, project: 1 }, sheet: {}, theory: Object.fromEntries([0, 1, 2, 3, 4].map(i => [i, { text: 'my answer', pts: [true] }])), days: ['2026-12-20'], pos: {}, seen: {}, last: 9, cert: '1 December 2026' })));
    await p.reload(); await go(p, 'module-1'); assert.match(await p.textContent('.ptop'), /9 of 9.*100%/s); await go(p, 'lesson-10'); assert.doesNotMatch(await p.textContent('h1'), /locked/); await go(p, 'theory-1'); assert.strictEqual(await p.inputValue('#th-0'), 'my answer'); await go(p, 'progress'); assert.strictEqual(await p.locator('#cpick option').count(), 10);
    await p.evaluate(() => localStorage.setItem('learnit-v1', JSON.stringify({ quiz: { 1: 5, 2: 5 }, prac: { 3: 1 }, days: ['2026-12-26'], last: 3 }))); await p.reload(); await go(p, 'lesson-2'); assert.match(await p.textContent('h1'), /locked/); console.log('old progress ok');
  }
  // Countdown after a video, cancel, and YouTube sections one after another.
  async function video() {
    const p = await mk({ viewport: { width: 1000, height: 800 } }); await p.goto(U + '#welcome');
    const toEnd = async i => { if (await p.textContent('.pp') === 'Play') await p.click('.pp'); await p.waitForTimeout(400); await p.$eval('.ctl input', (e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, +await p.getAttribute('.ctl input', 'max') - 1); await p.waitForSelector('.upnext', { timeout: 6000 }); };
    await toEnd(0); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/next.png` }); assert.match(await p.textContent('.upnext'), /Lesson 1/); await p.waitForFunction(() => location.hash === '#lesson-1', null, { timeout: 9000 }); await p.waitForTimeout(1500); assert(+await p.inputValue('.ctl input') > .5, 'next lesson plays by itself');
    await toEnd(1); assert.match(await p.textContent('.upnext'), /Quiz/); await p.click('[data-stay]'); await p.waitForTimeout(7000); assert.strictEqual(await p.evaluate(() => location.hash), '#lesson-1');
    await p.click('#tab-y'); await p.waitForFunction(() => window.yt); await p.waitForTimeout(60); assert.strictEqual(await p.evaluate(() => yt.o.videoId), '3ff8a_q0ztg'); await p.evaluate(() => yt.end()); assert.match(await p.textContent('.upnext'), /Next video/); await p.click('[data-go]'); assert.strictEqual(await p.evaluate(() => yt.loads[0].videoId), 'QiSCaEHQ7Yo'); await p.evaluate(() => yt.end()); assert.match(await p.textContent('.upnext'), /Quiz/); await p.waitForFunction(() => location.hash === '#quiz-1', null, { timeout: 9000 });
    const c = await b.newContext(), x = await c.newPage(); await x.route(/youtube/, r => r.abort()); await x.goto(U + '#lesson-1'); await x.click('#tab-y'); await x.waitForSelector('.ytmsg a'); console.log('video ok');
  }
  // Pointing at cells while typing a formula, like Excel.
  async function pointing() {
    const p = await mk({ viewport: { width: 1100, height: 900 } }); await p.goto(U); await unlock(p); await p.reload(); await go(p, 'lesson-7'); await p.click('td[data-c="B6"]'); await p.keyboard.type('=SUM(');
    const a = await p.locator('td[data-c="B2"]').boundingBox(), z = await p.locator('td[data-c="B5"]').boundingBox(); await p.mouse.move(a.x + 20, a.y + 9); await p.mouse.down(); await p.mouse.move(z.x + 20, z.y + 9, { steps: 5 }); await p.mouse.up(); await p.keyboard.press('Enter');
    assert.strictEqual(await p.textContent('td[data-c="B6"]'), '285'); console.log('pointing ok');
  }
  // Every step of every video, on a computer and a phone: nothing may be cut off. Draws one picture for each lesson.
  async function anim() {
    const only = (process.argv[4] || '').split(',').filter(Boolean).map(Number), list = only.length ? only : Array.from({ length: 117 }, (_, i) => i);
    await Promise.all([[1000, 800, 'desk'], [375, 780, 'phone']].map(async ([w, h, tag]) => {
      const p = await mk({ viewport: { width: w, height: h } }), c = await mk({ viewport: { width: 1500, height: 200 } }); await p.goto(U); await unlock(p); await p.reload();
      for (const i of list) {
        await go(p, i ? 'lesson-' + i : 'welcome'); if (!i) await p.click('.pp'); await p.addStyleTag({ content: '*{transition:none!important;animation:none!important}.big{display:none!important}' }); const all = [], ends = await p.evaluate(i => { const m = i ? Object.keys(MODS).find(x => i >= MODS[x].first && i < MODS[x].first + MODS[x].L.length) : 0; return TM[m].times[i ? i - MODS[m].first : 0][0].map(x => x[1]); }, i);
        for (let k = 0; k < ends.length; k++) {
          const r = await p.evaluate(v => { const e = document.querySelector('.ctl input'); e.value = v; e.dispatchEvent(new Event('input')); const st = document.querySelector('.stage'), R = st.getBoundingClientRect(), o = []; const vis = x => { for (let y = x; y && y !== st; y = y.parentElement) { const s = getComputedStyle(y); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; } return true; };
            const sheet = !st.classList.contains('blue'); for (const x of st.querySelectorAll(sheet ? '.sg span,.fx,.pan span,.nt' : '.cards *')) { if (x.closest('svg') && x.tagName !== 'text') continue; if (!vis(x)) continue; const q = x.getBoundingClientRect(); if (!q.width) continue; if (q.right > R.right + 1 || q.bottom > R.bottom + 1 || q.left < R.left - 1 || q.top < R.top - 1) o.push('outside: ' + x.textContent.slice(0, 40)); else if (sheet && x.matches('.sg span') && x.scrollWidth > x.clientWidth + 2) o.push('cut: ' + x.dataset.c + ' ' + x.textContent); } return o; }, Math.max(0, ends[k] - .05));
          if (r.length) bad.push(`video ${i} step ${k + 1} ${tag}: ${r.slice(0, 2).join(' | ')}${r.length > 2 ? ` and ${r.length - 2} more` : ''}`);
          if (tag === 'desk') all.push((await p.locator('.stage').screenshot({ type: 'jpeg', quality: 55 })).toString('base64'));
        }
        if (tag === 'desk') { await c.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(6,1fr);gap:5px;align-content:start;background:#333">${all.map(x => `<img style="width:100%" src="data:image/jpeg;base64,${x}">`).join('')}`); await c.screenshot({ path: `${out}/anim-${i}.png`, fullPage: true }); }
      }
    })); console.log('videos drawn');
  }
  // A certificate for each passed quiz, saved as an image. No pass, no certificate.
  async function certs() {
    const p = await mk({ viewport: { width: 1100, height: 900 }, acceptDownloads: true }); await p.goto(U); await go(p, 'quiz-1'); await quiz(p, 7); assert.strictEqual(await p.locator('#cdl').count(), 0); await p.evaluate(() => { location.hash = 'certificate-1'; }); await p.waitForFunction(() => location.hash === '#lesson-1');
    await go(p, 'quiz-1'); await quiz(p, 9); await p.click('#cdl'); assert.ok(await p.locator('.certbox .need').isVisible()); await p.fill('#cname', 'Adébáyọ̀ Ṣọlá'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#cdl')]); assert.strictEqual(d.suggestedFilename(), 'LearnIT-What-Excel-is-and-what-it-is-used-for.png'); await d.saveAs(`${out}/cert-lesson.png`);
    await p.waitForTimeout(300); await p.screenshot({ path: `${out}/cert-result.png`, fullPage: true }); await go(p, 'lesson-1'); await p.click('text=Certificate'); await p.waitForSelector('#cert'); assert.match(await p.inputValue('#cname'), /Ad/); await go(p, 'progress'); assert.strictEqual(await p.locator('#cdl').count(), 1);
    const c = await b.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' }), f = await c.newPage(); await f.addInitScript(() => { navigator.canShare = () => true; navigator.share = async x => { window.shared = [x.files[0].name, x.files[0].type, x.files[0].size]; }; }); f.on('pageerror', e => errs.push(e.message)); await f.goto(U); await go(f, 'quiz-48'); await quiz(f, 8); await f.fill('#cname', 'Oluwatobiloba Christopher Adekunle-Smith'); await f.waitForTimeout(400); await f.screenshot({ path: `${out}/cert-phone.png`, fullPage: true }); await f.click('#cdl'); const h = await f.evaluate(() => window.shared); assert.ok(h[2] > 50000 && h[1] === 'image/png', String(h));
    // The longest title and text still fit.
    await unlock(f); await f.reload(); const long = await f.evaluate(() => { let m = 1; for (let i = 1; i <= 116; i++) { const k = Object.keys(MODS).find(x => i >= MODS[x].first && i < MODS[x].first + MODS[x].L.length), k2 = Object.keys(MODS).find(x => m >= MODS[x].first && m < MODS[x].first + MODS[x].L.length); if (MODS[k].L[i - MODS[k].first][0].length > MODS[k2].L[m - MODS[k2].first][0].length) m = i; } return m; }); await go(f, 'certificate-' + long); await f.waitForTimeout(300); require('fs').writeFileSync(`${out}/cert-long.png`, Buffer.from((await f.evaluate(() => document.querySelector('#cert').toDataURL())).split(',')[1], 'base64')); console.log('certificates ok');
  }
  // New learners start with the welcome video and can skip it. Everyone else starts on the home page.
  async function intro() {
    const p = await mk({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await p.goto(U + '#home'); await p.waitForSelector('.pp'); assert.strictEqual(await p.evaluate(() => location.hash), '#welcome'); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/intro.png` }); await p.reload(); await p.waitForSelector('.skip'); await p.click('.skip'); await p.waitForSelector('.hero'); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/home-nav.png` });
    await p.goto(U + '?again'); await p.waitForSelector('.hero'); await go(p, 'welcome'); assert.strictEqual(await p.locator('.skip').count(), 0);
    const q = await mk({}); await q.goto(U + '#lesson-1'); await q.waitForSelector('.pp'); await q.goto(U + '?2'); await q.waitForSelector('.hero'); console.log('intro ok');
  }
  // Videos stop at the same place when the page is hidden, and stay stopped.
  async function leave() {
    const p = await mk({}), hide = v => p.evaluate(v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v), at = () => p.inputValue('.ctl input'); await p.goto(U + '#lesson-1'); await p.waitForSelector('.pp'); await p.click('.pp'); await p.waitForTimeout(2500); await hide(true); const a = +await at(); assert.ok(a > 1, 'plays: ' + a); assert.strictEqual(await p.textContent('.pp'), 'Play'); await p.waitForTimeout(800); await hide(false); assert.strictEqual(+await at(), a); assert.strictEqual(await p.textContent('.pp'), 'Play'); assert.strictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('learnit-v1')).pos[1]), Math.round(a)); await p.click('.pp'); await p.waitForTimeout(900); assert.ok(+await at() > a);
    await p.click('#tab-y'); await p.waitForFunction(() => window.yt); await p.waitForTimeout(60); await p.evaluate(() => { yt.state = 1; }); await hide(true); assert.strictEqual(await p.evaluate(() => yt.paused), 1); console.log('leave ok');
  }
  const parts = { certs, intro, leave, engine, pointing, video, locks, old, excel: () => course('excel'), sql: () => course('sql'), data: () => course('data'), phone, anim };
  const r = await Promise.allSettled(want.map(k => parts[k]()));
  r.forEach((x, i) => x.status === 'rejected' && bad.push(want[i] + ' stopped: ' + (x.reason.stack || x.reason).slice(0, 700)));
  console.log(bad.length ? bad.join('\n') : 'No problems found'); if (errs.length) console.log('page errors:', [...new Set(errs)].slice(0, 12)); await b.close(); process.exit(bad.length || errs.length ? 1 : 0);
})();
