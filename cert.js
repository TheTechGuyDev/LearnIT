// Certificates, drawn on a canvas and saved as a PNG image.
window.Cert = (() => {
  const W = 2000, H = 1414, NAVY = '#0a1f8f', INK = '#111318', DIM = '#4a5060', sign = new Image(); sign.src = 'signature.png';
  const ready = Promise.all([sign.decode?.().catch(() => {}), document.fonts?.load('700 90px Charm').catch(() => {}), document.fonts?.load('700 40px Figtree').catch(() => {})]);
  // c: { title, text, date }
  function draw(cv, c, name) {
    const x = cv.getContext('2d'); cv.width = W; cv.height = H;
    const font = (w, z, f = 'Figtree') => `${w} ${z}px ${f}, sans-serif`;
    const grad = (x0, y0, x1, y1, s) => { const g = x.createLinearGradient(x0, y0, x1, y1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; };
    const poly = (fill, ...p) => { x.fillStyle = fill; x.beginPath(); p.forEach(q => x.lineTo(...q)); x.closePath(); x.fill(); };
    const gold = (...a) => grad(...a, ['#c48a1c', '#ffcf3a', '#fbe7a0', '#ffc92e', '#c48a1c']);
    const dots = (px, py, nx, ny) => { x.fillStyle = '#b4b8c2'; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { x.beginPath(); x.arc(px + i * 27, py + j * 27, 6.5, 0, 7); x.fill(); } };
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.strokeStyle = NAVY; x.lineWidth = 5; x.strokeRect(26, 26, W - 52, H - 52);
    // The same two corners, then again upside down for the other half.
    for (let k = 0; k < 2; k++) {
      x.save(); if (k) { x.translate(W, H); x.rotate(Math.PI); }
      poly(gold(0, 0, 210, 260), [0, 0], [290, 0], [0, 390]); poly(grad(0, 0, 200, 250, ['#050a3c', '#1230c4']), [0, 0], [228, 0], [0, 306]); poly(gold(0, 0, 90, 120), [0, 0], [132, 0], [0, 178]);
      poly(grad(1500, 0, W, 560, ['#050a5c', '#1534d8', '#050a5c']), [1470, 0], [W, 0], [W, 560]);
      x.strokeStyle = gold(1280, 0, 1840, 300); x.lineWidth = 22; x.lineJoin = 'round'; x.beginPath(); x.moveTo(1296, -12); x.arcTo(1610, 320, 1850, 86, 52); x.lineTo(1826, 110); x.stroke(); poly(gold(1700, 0, W, 330), [1690, 0], [W, 0], [W, 328]);
      dots(345, 78, 5, 3); dots(66, 560, 3, 5); x.restore();
    }
    x.textAlign = 'center';
    const T = (t, y, w, z, col = INK, max = 1250, f, px = W / 2) => { do { x.font = font(w, z, f); z -= 2; } while (x.measureText(t).width > max && z > 20); x.fillStyle = col; x.fillText(t, px, y); };
    x.font = font(800, 62); const a = x.measureText('Learn').width, b = x.measureText('IT').width; x.textAlign = 'left'; x.fillStyle = INK; x.fillText('Learn', (W - a - b) / 2, 190); x.fillStyle = '#0a5cff'; x.fillText('IT', (W - a - b) / 2 + a, 190); x.textAlign = 'center';
    x.letterSpacing = '6px'; T('CERTIFICATE', 345, 800, 124, INK, 1100); x.letterSpacing = '3px'; T('OF COMPLETION', 418, 500, 52, INK); x.letterSpacing = '0px';
    T('This certificate is proudly presented to', 520, 500, 34, DIM);
    T(name || 'Your name', 640, 700, 104, name ? NAVY : '#9aa0ae', 1080, 'Charm'); x.fillStyle = INK; x.fillRect(W / 2 - 400, 684, 800, 4);
    T(c.title, 772, 700, 50, INK, 1180);
    // The short paragraph, broken into lines.
    x.font = font(500, 33); x.fillStyle = DIM; let line = '', y = 850; for (const w of (c.text + ' \n').split(' ')) { if (w === '\n' || x.measureText(line + w).width > 1000) { x.fillText(line.trim(), W / 2, y); y += 48; line = ''; } line += w + ' '; }
    T(c.date, 1140, 600, 36, INK, 400, 'Figtree', 700); if (sign.naturalWidth) x.drawImage(sign, 1300 - 165, 1010, 330, 330 * sign.naturalHeight / sign.naturalWidth);
    x.fillStyle = INK; x.fillRect(530, 1160, 340, 4); x.fillRect(1130, 1160, 340, 4);
    T('Date', 1206, 500, 30, DIM, 400, 'Figtree', 700); T('Temidayo Hassan', 1206, 700, 32, INK, 400, 'Figtree', 1300); T('Creator of LearnIT', 1246, 500, 28, DIM, 400, 'Figtree', 1300);
  }
  // iPhones and iPads save pictures through the share sheet ("Save Image"); other devices download the file.
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  function save(cv, file) {
    const u = cv.toDataURL('image/png'), bin = atob(u.split(',')[1]), blob = new Blob([Uint8Array.from(bin, c => c.charCodeAt(0))], { type: 'image/png' }), f = new File([blob], file, { type: 'image/png' });
    const link = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
    if (ios && navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).catch(e => { if (e.name !== 'AbortError') link(); }); else link();
  }
  // list: the certificates to choose from. name() reads the learner's name and name(text) keeps it.
  function mount(root, list, name) {
    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), groups = [...new Set(list.map(c => c.group))];
    const opt = g => list.map((c, i) => c.group === g ? `<option value="${i}">${esc(c.label)}</option>` : '').join('');
    root.innerHTML = `<div class="cname">${list.length > 1 ? `<select class="fld" id="cpick" aria-label="Certificate">${groups.map(g => `<optgroup label="${esc(g)}">${opt(g)}</optgroup>`).join('')}</select>` : ''}<input class="fld" id="cname" maxlength="40" autocomplete="name" aria-label="Name on the certificate" placeholder="Your full name" value="${esc(name())}"><button class="btn" id="cdl">Download certificate</button></div><p class="need" role="status" hidden>Type your name first, so it appears on the certificate.</p><canvas id="cert" width="${W}" height="${H}" role="img"></canvas>`;
    const q = s => root.querySelector(s), cv = q('#cert'), cur = () => list[q('#cpick')?.value || 0];
    const show = () => { const c = cur(), n = name().trim(); draw(cv, c, n); cv.setAttribute('aria-label', `Certificate of completion: ${c.title}${n ? ', ' + n : ''}`); };
    if (list.length > 1) q('#cpick').onchange = show;
    q('#cname').oninput = e => { name(e.target.value); q('.need').hidden = true; show(); };
    q('#cdl').onclick = async () => { if (!name().trim()) { q('.need').hidden = false; q('#cname').focus(); return; } show(); save(cv, `LearnIT-${cur().title.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`); };
    show(); ready.then(() => cv.isConnected && show());
  }
  return { mount };
})();
