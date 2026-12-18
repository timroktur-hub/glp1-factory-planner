/* Инженерный слой: план коробки с трассами + матрица «система × потребитель».
   Геометрия берётся из живого layout (GLP.getLayout), поэтому правки коробки видны здесь сразу. */
(function () {
  const svg = document.getElementById('eng-plan'), mx = document.getElementById('eng-matrix');
  if (!svg || !mx) return;
  const S = 30, P = 24, NS = 'http://www.w3.org/2000/svg';
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const UT = [
    { id: 'hvac', n: 'HVAC приток · HEPA', c: 'var(--hvac-supply)', src: 'приточные установки F9 + H13/H14' },
    { id: 'exh', n: 'HVAC вытяжка', c: 'var(--hvac-return)', src: 'вытяжка + скрубберы', dash: 1 },
    { id: 'wfi', n: 'WFI', c: 'var(--wfi)', src: 'установка WFI 250–300 л/ч' },
    { id: 'steam', n: 'Чистый пар', c: 'var(--steam)', src: 'парогенератор' },
    { id: 'n2', n: 'Азот N₂', c: '#8B5A3C', src: 'газификатор' },
    { id: 'pwr', n: 'Электричество + УПС', c: 'var(--ds-accent)', src: 'ЩЩ + УПС 2 ч' }
  ];
  const SEW = { n: 'Канализация', c: 'var(--ds-ink-3)', src: 'вывод · нейтрализация стоков' };
  const COLS = [
    { k: 'synth', n: 'Синтез АФС', v: { hvac: 'H14 · A/B', exh: 'локальная ДМФА/TFA + скруббер', wfi: 'синтез, ВЭЖХ', steam: 'SIP реактора', n2: 'Sonata+', pwr: 'критичное', sew: 'технолог. стоки' } },
    { k: 'fill', n: 'Розлив + упаковка', v: { hvac: 'H14 · A/B, H13 · C', exh: 'общая', wfi: 'компаундер, мойка', steam: 'автоклав, туннель', n2: 'компаундер', pwr: 'RABS, HVAC', sew: 'технолог. стоки' } },
    { k: 'lab', n: 'Лаборатория', v: { hvac: 'H13 · лаб. D', exh: 'вытяжные шкафы', wfi: 'пробоподготовка', steam: 'автоклав', pwr: 'холод-камеры', sew: 'технолог. стоки' } },
    { k: 'office', n: 'Офис', v: { hvac: 'D · общий', exh: 'общая', pwr: 'общее', sew: 'бытовая' } },
    { k: 'lvzh', n: 'Склады', v: { hvac: 'D · общий', exh: 'общая', pwr: 'общее' } },
    { k: 'wc', n: 'Санузлы', v: { exh: 'общая', pwr: 'общее', sew: 'бытовая' } }
  ];
  const North = { synth: 1, fill: 1, lvzh: 1 };
  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a || {}) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  function draw() {
    const L = window.GLP && GLP.getLayout && GLP.getLayout(); if (!L) return;
    const it = id => L.items.find(i => i.id === id), W = L.plant.w_m * S, H = L.plant.h_m * S;
    svg.setAttribute('viewBox', `0 0 ${W + 2 * P} ${H + 2 * P}`); svg.innerHTML = '';
    el('defs', {}, svg).innerHTML = UT.map(u => `<marker id="ep-${u.id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${u.c}"/></marker>`).join('');
    const g = el('g', { transform: `translate(${P},${P})` }, svg);
    el('rect', { width: W, height: H, rx: 10, fill: '#fff', stroke: 'var(--ds-border-strong)', 'stroke-width': 1.5 }, g);
    const R = i => ({ x: i.x * S, y: i.y * S, w: i.w * S, h: i.h * S });
    L.items.forEach(i => {
      const r = R(i), isG = !!i.block, isT = i.id === 'tech', cor = i.id === 'corridor-main';
      el('rect', { x: r.x, y: r.y, width: r.w, height: r.h, rx: 8, fill: cor ? 'var(--ds-bg-elevated)' : isT ? 'var(--ds-accent-soft)' : isG ? '#FAFAFC' : '#fff', stroke: isT ? 'var(--ds-accent)' : 'var(--ds-border-strong)', 'stroke-width': isT ? 1.4 : 1, 'stroke-dasharray': cor ? '4 3' : '' }, g);
      const t = el('text', { x: r.x + 12, y: r.y + (cor ? r.h / 2 + 5 : 26), style: `font:600 ${r.w < 150 ? 14 : 17}px var(--ds-font-ui)`, fill: 'var(--ds-ink-1)' }, g); t.textContent = cor ? 'Главный коридор · инженерные трассы' : i.name;
      if (r.w < 150 || cor) return;
    });
    // перечни на потребителях
    COLS.forEach(c => { const i = it(c.k); if (!i) return; const r = R(i), us = UT.filter(u => c.v[u.id]); const big = r.w >= 200 && r.h >= 180;
      us.forEach((u, k) => {
        if (big) { el('circle', { cx: r.x + 20, cy: r.y + 60 + k * 22, r: 5, fill: u.c }, g); const t = el('text', { x: r.x + 30, y: r.y + 65 + k * 22, style: 'font:400 14px var(--ds-font-content)', fill: 'var(--ds-ink-2)' }, g); t.textContent = u.n.split(' · ')[0] + ' · ' + c.v[u.id]; }
        else el('circle', { cx: r.x + 16 + k * 14, cy: r.y + r.h - 14, r: 4.5, fill: u.c }, g); });
    });
    const T = it('tech'); if (T) { const r = R(T); UT.forEach((u, k) => { el('circle', { cx: r.x + 20, cy: r.y + 60 + k * 22, r: 5, fill: u.c }, g); const t = el('text', { x: r.x + 30, y: r.y + 65 + k * 22, style: 'font:400 14px var(--ds-font-content)', fill: 'var(--ds-ink-2)' }, g); t.textContent = u.n.split(' · ')[0] + ' · ' + u.src; }); }
    // шины в коридоре
    const C = it('corridor-main'), T2 = it('tech'); if (!C || !T2) return;
    const cr = R(C), tr = R(T2), n = UT.length, gap = Math.min(7, (cr.h - 10) / (n - 1)), y0 = cr.y + cr.h / 2 - gap * (n - 1) / 2;
    UT.forEach((u, k) => {
      const by = y0 + k * gap, stroke = { stroke: u.c, 'stroke-width': 2.2, fill: 'none', 'stroke-dasharray': u.dash ? '5 3' : '' };
      const sx = tr.x + tr.w * 0.5 + (k - n / 2) * 16, xs = [sx], drops = [];
      COLS.forEach(c => { if (!c.v[u.id]) return; const i = it(c.k); if (!i) return; const r = R(i), x = r.x + r.w / 2 + (k - n / 2) * 16; xs.push(x); drops.push([x, North[c.k] ? r.y + r.h : r.y, North[c.k]]); });
      const x0 = Math.min(...xs), x1 = Math.max(...xs);
      el('path', { ...stroke, d: `M${sx} ${tr.y}V${by}` }, g);
      el('path', { ...stroke, d: `M${x0} ${by}H${x1}` }, g);
      drops.forEach(([x, y]) => el('path', { ...stroke, d: `M${x} ${by}V${y}`, 'marker-end': `url(#ep-${u.id})` }, g));
      el('circle', { cx: sx, cy: by, r: 2.6, fill: u.c }, g);
    });
  }
  function matrix() {
    const rows = UT.concat([SEW]).map(u => ({ u, vals: COLS.map(c => c.v[u.id] || '—') }));
    mx.innerHTML = '<table><thead><tr><th>Система</th><th>Источник</th>' + COLS.map(c => `<th>${esc(c.n)}</th>`).join('') + '</tr></thead><tbody>'
      + rows.map(r => `<tr><td><span class="eng-dot" style="background:${r.u.c}"></span><b>${esc(r.u.n)}</b></td><td class="eng-src">${esc('Техзона · ' + r.u.src)}</td>` + r.vals.map(v => `<td class="${v === '—' ? 'eng-no' : 'eng-yes'}">${esc(v)}</td>`).join('') + '</tr>').join('') + '</tbody></table>';
  }
  const lg = document.getElementById('eng-legend'); if (lg) lg.innerHTML = UT.map(u => `<span class="eng-lg"><i style="background:${u.c}"></i>${esc(u.n)}</span>`).join('');
  matrix(); draw();
  window.addEventListener('glp:layout', draw); window.addEventListener('glp:blocks', draw);
})();
