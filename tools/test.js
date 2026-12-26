// Run node tools/serve.js, then: node tools/test.js [folder for screenshots] [parts: engine,pointing,video,locks,desk,phone,anim1,anim2]
const { chromium } = require('playwright'), out = process.argv[2] || '.', want = (process.argv[3] || 'engine,pointing,video,locks,desk,phone,anim1,anim2').split(','), assert = require('assert');
const U = 'http://localhost:8123/index.html', errs = [];
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const mk = async (o) => { const c = await b.newContext(o), p = await c.newPage(); await p.route(/iframe_api/, r => r.fulfill({ contentType: 'text/javascript', body: `window.YT={Player:function(el,o){window.yt={o,loads:[],end(){o.events.onStateChange({data:1});o.events.onStateChange({data:0})}};this.loadVideoById=v=>yt.loads.push(v);setTimeout(()=>o.events.onReady(),20)}};window.onYouTubeIframeAPIReady()` })); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); return p; };
  const unlock = p => p.evaluate(() => localStorage.setItem('learnit-v1', JSON.stringify({ v: 2, quiz: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [i, 10])) })));
  async function engine() {
    const p = await mk({}); await p.goto(U);
    const r = await p.evaluate(() => { const c = { A1: '10', A2: '20', A3: '', A4: 'x', B1: '=A1/A3', B2: '=SUM(A1:A4)', B3: '=average(a1:a4)', B4: '=2+3*4', B5: '=(2+3)*4', B6: '=COUNT(A1:A4)', B7: '=COUNTA(A1:A4)', B8: '=A1+A4', B9: '=B9+1', C1: '=-A1+50%', C2: '=FOO(A1)', C3: '=SUM(A1,A2,5)', C4: '=2^3', C5: '=10-3-2', C6: '=MAX(A1:A2)-MIN(A1:A2)' }; return Object.fromEntries(Object.keys(c).filter(k => k[0] > 'A').map(k => [k, Sheet.calc(c, k)])); });
    assert.deepStrictEqual(r, { B1: '#DIV/0!', B2: 30, B3: 15, B4: 14, B5: 20, B6: 2, B7: 3, B8: '#VALUE!', B9: 'Circular', C1: -9.5, C2: '#NAME?', C3: 35, C4: 8, C5: 5, C6: 10 });
    const s = await p.evaluate(() => { const c = { A1: '10', A2: '20', A3: '30' }, f = x => Sheet.sameFormula({ ...c, B1: x }, 'B1', '=SUM(A1:A3)'); return [f('=SUM(A1:A3)'), f('=A1+A2+A3'), f('=60'), f('60'), f('=SUM(A1:A2)+30')]; });
    assert.deepStrictEqual(s, [true, true, false, false, false]); console.log('engine ok');
  }
  // One learner completes the whole module.
  async function journey(o, tag) {
    const p = await mk(o); await p.goto(U); await p.screenshot({ path: `${out}/${tag}-home.png` });
    const wide = async w => { const x = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (x > 0) errs.push(`${tag} ${w} overflows by ${x}`); };
    const go = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(60); await wide(h); };
    const solve = async key => {
      const tasks = await p.evaluate(k => (k === 'project' ? PROJECT : LESSONS[k - 1].practice).tasks, key), bar = p.locator('.xlbar input');
      const put = async (c, v) => { await p.click(`td[data-c="${c}"]`); await bar.fill(v); await bar.press('Enter'); };
      await p.click('[data-check]'); assert.match(await p.textContent('.res'), /Not yet|equals|addresses/);
      for (const t of tasks) {
        if (t.order) { await p.click(`td[data-c="${t.col}3"]`); await p.click(`[data-x="${t.order[0] === '91' ? 'za' : 'az'}"]`); }
        else if (t.q.includes('Copy')) { await p.click('td[data-c="D2"]'); for (let i = 0; i < 3; i++) await p.click('[data-x="fill"]'); }
        else for (const n of ['', '2', '3']) { const c = t['c' + n]; if (!c) continue; if (t['is' + n]) await put(c, t['is' + n]); if (t['eq' + n]) await put(c, t['eq' + n]); if (t['fmt' + n]) { await p.click(`td[data-c="${c}"]`); await p.click(`[data-x="${t['fmt' + n]}"]`); } }
        await p.click('[data-check]'); assert.match(await p.textContent('.res'), /Correct|All tasks/, key + ' ' + t.q);
      }
    };
    for (let i = 1; i <= 9; i++) {
      await go('lesson-' + i); if (i === 6) await p.screenshot({ path: `${out}/${tag}-lesson.png`, fullPage: true });
      if (await p.locator('.sheetbox').count()) await solve(i); if (i === 7) await p.locator('.prac').screenshot({ path: `${out}/${tag}-prac.png` });
      await go('quiz-' + i);
      for (let k = 0; k < 10; k++) { const q = await p.textContent('#quiz h2'), right = await p.evaluate(([i, q]) => LESSONS[i - 1].quiz.find(x => x[0] === q)[1], [i, q]), wrong = i === 3 && k < 2; const os = p.locator('[data-o]'); for (let j = 0; j < 4; j++) if ((await os.nth(j).textContent() === right) !== wrong) { await os.nth(j).click(); break; } if (i === 1 && !k) await p.screenshot({ path: `${out}/${tag}-quiz.png` }); await p.click('[data-n]'); }
      assert.match(await p.textContent('.score'), i === 3 ? /80%/ : /100%/); if (i === 4) { await go('home'); await p.screenshot({ path: `${out}/${tag}-home2.png`, fullPage: true }); await go('excel'); await p.screenshot({ path: `${out}/${tag}-course.png`, fullPage: true }); }
    }
    await go('theory'); for (let i = 0; i < 5; i++) { await p.fill(`#th-${i}`, 'This is my own written <b>answer</b> here'); await p.click(`.th[data-i="${i}"] [data-show]`); for (const c of await p.locator(`.th[data-i="${i}"] input`).all()) await c.check(); }
    await go('project'); await solve('project');
    await p.reload(); await go('progress'); assert.match(await p.textContent('.nums'), /100%/); await p.fill('#cname', 'Sample Learner'); await p.waitForTimeout(200); await p.screenshot({ path: `${out}/${tag}-progress.png`, fullPage: true });
    for (const h of ['sql', 'data', 'home', 'lesson-99', 'nope']) await go(h);
    console.log(tag, 'journey ok');
  }
  // Locks, the 80% rule, old saved data.
  async function locks() {
    const p = await mk({ viewport: { width: 1100, height: 800 } }); await p.goto(U);
    const at = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(60); return p.textContent('h1'); };
    for (const h of ['lesson-2', 'quiz-2', 'lesson-9', 'theory', 'project']) assert.match(await at(h), /locked/, h);
    const quiz = async good => { for (let k = 0; k < 10; k++) { const q = await p.textContent('#quiz h2'), right = await p.evaluate(q => LESSONS[0].quiz.find(x => x[0] === q)[1], q), os = p.locator('[data-o]'); for (let j = 0; j < 4; j++) if ((await os.nth(j).textContent() === right) === (k < good)) { await os.nth(j).click(); break; } await p.click('[data-n]'); } };
    await at('quiz-1'); await quiz(7); assert.match(await p.textContent('.score'), /70%.*You need 8/s); assert.match(await at('lesson-2'), /locked/);
    await at('quiz-1'); await quiz(8); assert.match(await p.textContent('.score'), /80%.*Lesson 2 is unlocked/s); assert.doesNotMatch(await at('lesson-2'), /locked/); assert.match(await at('lesson-3'), /locked/);
    await p.evaluate(() => localStorage.setItem('learnit-v1', JSON.stringify({ quiz: { 1: 5, 2: 5 }, prac: { 3: 1 }, days: ['2026-12-26'], last: 3 }))); await p.reload(); assert.match(await at('lesson-2'), /locked/); console.log('locks ok');
  }
  // Countdown after a video, cancel, and YouTube sections one after another.
  async function video() {
    const p = await mk({ viewport: { width: 1000, height: 800 } }); await p.goto(U + '#welcome');
    const toEnd = async i => { if (await p.textContent('.pp') === 'Play') await p.click('.pp'); await p.waitForTimeout(400); await p.$eval('.ctl input', (e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, await p.evaluate(i => TIMING[i][1] - 1, i)); await p.waitForSelector('.upnext', { timeout: 6000 }); };
    await toEnd(0); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/next.png` }); assert.match(await p.textContent('.upnext'), /Lesson 1/); await p.waitForFunction(() => location.hash === '#lesson-1', null, { timeout: 9000 }); await p.waitForTimeout(1500); assert(+await p.inputValue('.ctl input') > .5, 'next lesson plays by itself');
    await toEnd(1); assert.match(await p.textContent('.upnext'), /Quiz/); await p.click('[data-stay]'); await p.waitForTimeout(7000); assert.strictEqual(await p.evaluate(() => location.hash), '#lesson-1');
    await p.click('#tab-y'); await p.waitForFunction(() => window.yt); await p.waitForTimeout(60); assert.strictEqual(await p.evaluate(() => yt.o.videoId), '3ff8a_q0ztg'); await p.evaluate(() => yt.end()); assert.match(await p.textContent('.upnext'), /Next video/); await p.click('[data-go]'); assert.strictEqual(await p.evaluate(() => yt.loads[0].videoId), 'QiSCaEHQ7Yo'); await p.evaluate(() => yt.end()); assert.match(await p.textContent('.upnext'), /Quiz/); await p.waitForFunction(() => location.hash === '#quiz-1', null, { timeout: 9000 });
    const c = await b.newContext(), x = await c.newPage(); await x.route(/youtube/, r => r.abort()); await x.goto(U + '#lesson-1'); await x.click('#tab-y'); await x.waitForSelector('.ytmsg a'); console.log('video ok');
  }
  // Pointing at cells while typing a formula, like Excel.
  async function pointing() {
    const p = await mk({ viewport: { width: 1100, height: 900 } }); await p.goto(U); await unlock(p); await p.goto(U + '#lesson-7'); await p.reload(); await p.click('td[data-c="B6"]'); await p.keyboard.type('=SUM(');
    const a = await p.locator('td[data-c="B2"]').boundingBox(), z = await p.locator('td[data-c="B5"]').boundingBox(); await p.mouse.move(a.x + 20, a.y + 9); await p.mouse.down(); await p.mouse.move(z.x + 20, z.y + 9, { steps: 5 }); await p.mouse.up(); await p.keyboard.press('Enter');
    assert.strictEqual(await p.textContent('td[data-c="B6"]'), '285'); console.log('pointing ok');
  }
  // Every step of every video is drawn once for review.
  async function anim(W, H, tag, list) {
    const p = await mk({ viewport: { width: W, height: H } }); await p.goto(U); await unlock(p); await p.reload();
    const c = await mk({ viewport: { width: 1500, height: 1000 } });
    for (const i of list) { const all = []; await p.evaluate(h => { location.hash = h; }, i ? 'lesson-' + i : 'welcome'); await p.waitForTimeout(150); if (!i) await p.click('.pp'); await p.addStyleTag({ content: '*{transition:none!important}.big,.top,nav{display:none!important}' }); const T = await p.evaluate(i => TIMING[i][0], i); for (const [a, z] of T) { await p.$eval('.ctl input', (e, v) => { e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('input')); }, a + (z - a) * .93); const over = await p.evaluate(() => { const s = document.querySelector('.cards'), r = document.querySelector('.stage').getBoundingClientRect(); return [...s.children].some(e => { const q = e.getBoundingClientRect(); return q.width && (q.top < r.top || q.bottom > r.bottom || q.right > r.right); }); }); if (over) errs.push(`${tag} video ${i} card overflows at ${a}`); all.push((await p.locator('.stage').screenshot({ type: 'jpeg', quality: 60 })).toString('base64')); }
      await c.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(7,1fr);gap:5px;background:#333">${all.map(x => `<img style="width:100%" src="data:image/jpeg;base64,${x}">`).join('')}`); await c.screenshot({ path: `${out}/${tag}-v${i}.png`, fullPage: true }); } console.log(tag, 'animation ok', list.join());
  }
  const parts = { engine, pointing, video, locks, desk: () => journey({ viewport: { width: 1200, height: 850 } }, 'desk'), phone: () => journey({ viewport: { width: 375, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, 'phone'), anim1: () => anim(1000, 800, 'desk', [0, 1, 2, 3, 4]), anim2: () => anim(1000, 800, 'desk', [5, 6, 7, 8, 9]), anim3: () => anim(375, 780, 'phone', [0, 3, 5]), anim4: () => anim(375, 780, 'phone', [7, 8, 9]) };
  const r = await Promise.allSettled(want.map(k => parts[k]()));
  r.filter(x => x.status === 'rejected').forEach(x => console.log('FAIL', x.reason.message.slice(0, 900))); console.log('page errors:', [...new Set(errs)]); await b.close(); process.exit(r.some(x => x.status === 'rejected') || errs.length ? 1 : 0);
})();
